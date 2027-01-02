import React, { useEffect, useMemo, useState } from 'react'
import { fetchDataGaps, fetchRankings } from '../api/client'
import { COLORS, getQualityLevelName, isQualityKpi } from '../utils/colorScale'
import { getSourceTimeBounds } from '../utils/timeRange'

const DAY_MS = 24 * 60 * 60 * 1000
const VN_OFFSET_MS = 7 * 60 * 60 * 1000
const MAX_RANGE_DAYS = 31
const LIMIT_OPTIONS = [10, 20, 50]

function parseIsoToVnParts(isoStr) {
  if (!isoStr || typeof isoStr !== 'string') return null
  const ms = Date.parse(isoStr)
  if (Number.isNaN(ms)) return null
  const d = new Date(ms + VN_OFFSET_MS)
  const year = d.getUTCFullYear()
  const month = String(d.getUTCMonth() + 1).padStart(2, '0')
  const day = String(d.getUTCDate()).padStart(2, '0')
  const hh = String(d.getUTCHours()).padStart(2, '0')
  const mm = String(d.getUTCMinutes()).padStart(2, '0')
  return {
    dayStr: `${year}-${month}-${day}`,
    ddmm: `${day}/${month}`,
    hhmm: `${hh}:${mm}`,
  }
}

function formatGapPeriod(startIso, endIso) {
  const s = parseIsoToVnParts(startIso)
  const e = parseIsoToVnParts(endIso)
  if (!s && !e) return '—'
  if (s && !e) return `${s.hhmm} ngày ${s.ddmm}`
  if (!s && e) return `${e.hhmm} ngày ${e.ddmm}`
  if (s.dayStr === e.dayStr) {
    return `${s.hhmm}–${e.hhmm} ngày ${s.ddmm}`
  }
  return `${s.hhmm} ngày ${s.ddmm} – ${e.hhmm} ngày ${e.ddmm}`
}

function parseDayUtcMs(dayStr) {
  if (!dayStr || typeof dayStr !== 'string') return NaN
  const match = dayStr.match(/^(\d{4})-(\d{2})-(\d{2})$/)
  if (!match) return NaN
  const year = Number(match[1])
  const month = Number(match[2])
  const day = Number(match[3])
  const ms = Date.UTC(year, month - 1, day)
  const check = new Date(ms)
  if (
    check.getUTCFullYear() !== year ||
    check.getUTCMonth() !== month - 1 ||
    check.getUTCDate() !== day
  ) {
    return NaN
  }
  return ms
}

function formatDayUtc(ms) {
  const d = new Date(ms)
  const y = d.getUTCFullYear()
  const m = String(d.getUTCMonth() + 1).padStart(2, '0')
  const day = String(d.getUTCDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

function getDefaultDateRange(bounds) {
  if (!bounds) return { from: '', to: '' }
  const minMs = parseDayUtcMs(bounds.minDay)
  const maxMs = parseDayUtcMs(bounds.maxDay)
  if (Number.isNaN(minMs) || Number.isNaN(maxMs) || maxMs < minMs) {
    return { from: '', to: '' }
  }
  const spanDays = Math.floor((maxMs - minMs) / DAY_MS) + 1
  if (spanDays <= MAX_RANGE_DAYS) {
    return { from: bounds.minDay, to: bounds.maxDay }
  }
  return {
    from: bounds.minDay,
    to: formatDayUtc(minMs + (MAX_RANGE_DAYS - 1) * DAY_MS),
  }
}

function validateDateRange(fromDate, toDate, bounds) {
  if (!fromDate || !toDate) {
    return 'Vui lòng chọn đầy đủ Từ ngày và Đến ngày.'
  }
  const fromMs = parseDayUtcMs(fromDate)
  const toMs = parseDayUtcMs(toDate)
  if (Number.isNaN(fromMs) || Number.isNaN(toMs)) {
    return 'Định dạng ngày không hợp lệ.'
  }
  if (fromMs > toMs) {
    return 'Từ ngày không được sau Đến ngày.'
  }
  const spanDays = Math.floor((toMs - fromMs) / DAY_MS) + 1
  if (spanDays > MAX_RANGE_DAYS) {
    return `Khoảng ngày tối đa là ${MAX_RANGE_DAYS} ngày (tính cả hai đầu).`
  }
  if (bounds && (fromDate < bounds.minDay || toDate > bounds.maxDay)) {
    return `Khoảng ngày phải nằm trong phạm vi của nguồn (${bounds.minDay} đến ${bounds.maxDay}).`
  }
  return null
}

function getQualityBadgeColor(qualityLevel) {
  if (qualityLevel === 'good') return COLORS.good
  if (qualityLevel === 'medium') return COLORS.medium
  if (qualityLevel === 'poor') return COLORS.poor
  return COLORS.unclassified
}

export default function RankingsPanel({
  activeTab = 'rankings',
  onChangeTab,
  kpiMeta,
  selectedKpi,
  sourceMeta,
  selectedSource,
  mapLevel,
  focusedRegion,
  isModalOpen,
  onFocusRegion,
  onOpenDetail,
  onClose,
}) {
  const [rankingLevel, setRankingLevel] = useState(mapLevel || 'ward')
  const [limit, setLimit] = useState(10)
  const [retryCount, setRetryCount] = useState(0)
  const [fetchResult, setFetchResult] = useState({ key: null, data: null, error: null })
  const [gapsFetchResult, setGapsFetchResult] = useState({ key: null, data: null, error: null })

  const isGapsTab = activeTab === 'gaps'
  const sourceCode = selectedSource || ''
  const sourceBounds = useMemo(() => getSourceTimeBounds(sourceMeta), [sourceMeta])
  const defaultDateRange = useMemo(() => getDefaultDateRange(sourceBounds), [sourceBounds])
  const sourceKey = `${sourceCode}|${sourceBounds?.minDay || ''}|${sourceBounds?.maxDay || ''}`

  const [dateState, setDateState] = useState(() => ({
    sourceKey,
    from: defaultDateRange.from,
    to: defaultDateRange.to,
  }))

  let effectiveFrom = dateState.from
  let effectiveTo = dateState.to

  if (dateState.sourceKey !== sourceKey) {
    setDateState({
      sourceKey,
      from: defaultDateRange.from,
      to: defaultDateRange.to,
    })
    effectiveFrom = defaultDateRange.from
    effectiveTo = defaultDateRange.to
  }

  const qualityKpi = isQualityKpi(kpiMeta)
  const needsValidation = isGapsTab ? Boolean(sourceCode) : Boolean(qualityKpi && sourceCode)
  const validationError = needsValidation
    ? validateDateRange(effectiveFrom, effectiveTo, sourceBounds)
    : null

  const requestKey =
    !isGapsTab && qualityKpi && !validationError && sourceCode && effectiveFrom && effectiveTo
      ? `${selectedKpi}|${rankingLevel}|${effectiveFrom}|${effectiveTo}|${limit}|${sourceCode}|${retryCount}`
      : null

  const gapsRequestKey =
    isGapsTab && !validationError && sourceCode && effectiveFrom && effectiveTo
      ? `${rankingLevel}|${effectiveFrom}|${effectiveTo}|${limit}|${sourceCode}|${retryCount}`
      : null

  const loading = Boolean(requestKey) && fetchResult.key !== requestKey
  const apiError = fetchResult.key === requestKey ? fetchResult.error : null
  const rankingData = fetchResult.key === requestKey ? fetchResult.data : null

  const gapsLoading = Boolean(gapsRequestKey) && gapsFetchResult.key !== gapsRequestKey
  const gapsApiError = gapsFetchResult.key === gapsRequestKey ? gapsFetchResult.error : null
  const gapsData = gapsFetchResult.key === gapsRequestKey ? gapsFetchResult.data : null

  const displaySourceCode =
    sourceCode ||
    (isGapsTab ? gapsData?.source?.source_code : rankingData?.source?.source_code) ||
    'Nguồn mặc định'
  const dataNature =
    sourceMeta?.data_nature ||
    (isGapsTab ? gapsData?.source?.data_nature : rankingData?.source?.data_nature)
  const unit = kpiMeta?.unit || rankingData?.kpi?.unit || ''

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && !isModalOpen) {
        onClose()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [isModalOpen, onClose])

  useEffect(() => {
    if (!requestKey) return

    let isMounted = true

    fetchRankings({
      kpi: selectedKpi,
      level: rankingLevel,
      from: effectiveFrom,
      to: effectiveTo,
      limit,
      source: sourceCode,
    })
      .then((data) => {
        if (!isMounted) return
        setFetchResult({ key: requestKey, data, error: null })
      })
      .catch((err) => {
        if (!isMounted) return
        setFetchResult({ key: requestKey, data: null, error: err.message })
      })

    return () => {
      isMounted = false
    }
  }, [requestKey, selectedKpi, rankingLevel, effectiveFrom, effectiveTo, limit, sourceCode])

  useEffect(() => {
    if (!gapsRequestKey) return

    let isMounted = true
    const controller = new AbortController()

    fetchDataGaps({
      level: rankingLevel,
      from: effectiveFrom,
      to: effectiveTo,
      limit,
      source: sourceCode,
      signal: controller.signal,
    })
      .then((data) => {
        if (!isMounted) return
        setGapsFetchResult({ key: gapsRequestKey, data, error: null })
      })
      .catch((err) => {
        if (!isMounted || err.name === 'AbortError') return
        setGapsFetchResult({ key: gapsRequestKey, data: null, error: err.message })
      })

    return () => {
      isMounted = false
      controller.abort()
    }
  }, [gapsRequestKey, rankingLevel, effectiveFrom, effectiveTo, limit, sourceCode])

  const handleDateChange = (field, value) => {
    setDateState({
      sourceKey,
      from: field === 'from' ? value : effectiveFrom,
      to: field === 'to' ? value : effectiveTo,
    })
  }

  return (
    <aside
      className="rankings-drawer"
      aria-label={isGapsTab ? 'Danh sách đợt mất số liệu' : 'Bảng xếp hạng vùng chất lượng kém'}
    >
      <div className="rankings-header">
        <div className="rankings-header-top">
          <h2 className="rankings-title">
            {isGapsTab ? 'Đợt vùng mất số liệu' : 'Xếp hạng vùng chất lượng kém'}
          </h2>
          <button
            type="button"
            className="close-btn"
            onClick={onClose}
            aria-label={isGapsTab ? 'Đóng danh sách mất số liệu' : 'Đóng bảng xếp hạng'}
          >
            ✕
          </button>
        </div>

        <div className="drawer-tabs" role="tablist" aria-label="Chế độ danh sách">
          <button
            type="button"
            role="tab"
            id="drawer-tab-rankings"
            aria-selected={!isGapsTab}
            aria-controls="drawer-panel-content"
            className={`drawer-tab-btn ${!isGapsTab ? 'active' : ''}`}
            onClick={() => onChangeTab?.('rankings')}
          >
            Xếp hạng kém
          </button>
          <button
            type="button"
            role="tab"
            id="drawer-tab-gaps"
            aria-selected={isGapsTab}
            aria-controls="drawer-panel-content"
            className={`drawer-tab-btn ${isGapsTab ? 'active' : ''}`}
            onClick={() => onChangeTab?.('gaps')}
          >
            Mất số liệu
          </button>
        </div>

        <div className="rankings-meta">
          {isGapsTab ? (
            <>
              <div className="rankings-meta-line">
                Chuỗi giờ liên tiếp vùng có ít nhất 1 cell không gửi số liệu{' '}
                <strong>traffic</strong> (xếp theo tổng cell-giờ thiếu).
              </div>
              <div className="gaps-kpi-note">
                Không phụ thuộc KPI đang chọn — mở được cả khi xem traffic.
              </div>
            </>
          ) : (
            <>
              <div className="rankings-kpi-name">
                {kpiMeta?.kpi_name || selectedKpi}
                {unit ? ` (${unit})` : ''}
              </div>
              <div className="rankings-meta-line">
                <strong>Tổng hợp:</strong> Σ(KPI × traffic) / Σ traffic
              </div>
              {kpiMeta?.calculation_method && (
                <details key={selectedKpi} className="rankings-calc-details">
                  <summary className="rankings-calc-summary">Cách tính</summary>
                  <div className="rankings-calc-content">{kpiMeta.calculation_method}</div>
                </details>
              )}
            </>
          )}
          <div className="rankings-source-row">
            <span>
              <strong>Nguồn:</strong> {displaySourceCode}
            </span>
            {dataNature === 'simulated' && (
              <span className="rankings-simulated-badge">Dữ liệu mô phỏng</span>
            )}
          </div>
        </div>
      </div>

      <div className="rankings-controls">
        <div className="rankings-control-row">
          <div className="control-group">
            <label>Cấp:</label>
            <div className="segmented-control">
              <button
                type="button"
                className={`seg-btn ${rankingLevel === 'ward' ? 'active' : ''}`}
                onClick={() => setRankingLevel('ward')}
              >
                Phường / Xã
              </button>
              <button
                type="button"
                className={`seg-btn ${rankingLevel === 'province' ? 'active' : ''}`}
                onClick={() => setRankingLevel('province')}
              >
                Tỉnh / Thành
              </button>
            </div>
          </div>

          <div className="control-group">
            <label htmlFor="rankings-limit-select">Số dòng:</label>
            <select
              id="rankings-limit-select"
              className="select-input"
              value={limit}
              onChange={(e) => setLimit(Number(e.target.value))}
            >
              {LIMIT_OPTIONS.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="rankings-date-row">
          <div className="rankings-date-field">
            <label htmlFor="rankings-from-date">Từ ngày:</label>
            <input
              id="rankings-from-date"
              type="date"
              className="select-input"
              value={effectiveFrom}
              min={sourceBounds?.minDay}
              max={sourceBounds?.maxDay}
              onChange={(e) => handleDateChange('from', e.target.value)}
            />
          </div>
          <div className="rankings-date-field">
            <label htmlFor="rankings-to-date">Đến ngày:</label>
            <input
              id="rankings-to-date"
              type="date"
              className="select-input"
              value={effectiveTo}
              min={sourceBounds?.minDay}
              max={sourceBounds?.maxDay}
              onChange={(e) => handleDateChange('to', e.target.value)}
            />
          </div>
        </div>
      </div>

      <div
        id="drawer-panel-content"
        role="tabpanel"
        aria-labelledby={isGapsTab ? 'drawer-tab-gaps' : 'drawer-tab-rankings'}
        className="rankings-body"
      >
        {isGapsTab ? (
          validationError ? (
            <div className="rankings-state-box rankings-error-box" role="alert">
              {validationError}
            </div>
          ) : gapsLoading ? (
            <div className="rankings-state-box">Đang tải danh sách mất số liệu...</div>
          ) : gapsApiError ? (
            <div className="rankings-state-box rankings-error-box" role="alert">
              <div>{gapsApiError}</div>
              <button
                type="button"
                className="rankings-retry-btn"
                onClick={() => setRetryCount((c) => c + 1)}
              >
                Thử lại
              </button>
            </div>
          ) : !gapsData?.items?.length ? (
            <div className="rankings-state-box">
              Không có đợt mất số liệu nào trong khoảng ngày này
            </div>
          ) : (
            <ul className="rankings-list">
              {gapsData.items.map((item, idx) => {
                const isFocused =
                  focusedRegion?.regionCode === item.region_code &&
                  focusedRegion?.level === rankingLevel
                const startParts = parseIsoToVnParts(item.start)
                const startedBeforeFrom = Boolean(
                  startParts?.dayStr && effectiveFrom && startParts.dayStr < effectiveFrom
                )
                const isAllCellsMissing = item.min_cells_reported === 0
                const periodLabel = formatGapPeriod(item.start, item.end)

                return (
                  <li
                    key={`${item.region_code}|${item.start}`}
                    className={`ranking-row ${isFocused ? 'active' : ''}`}
                  >
                    <button
                      type="button"
                      className="ranking-row-main"
                      onClick={() => onFocusRegion(item.region_code, rankingLevel)}
                    >
                      <span className="ranking-rank">#{idx + 1}</span>
                      <span className="ranking-region-info">
                        <span className="ranking-region-name">
                          {item.region_name}{' '}
                          <span className="ranking-region-code">({item.region_code})</span>
                        </span>
                        <span className="gap-summary-line">
                          {item.hours} giờ, {periodLabel}, lúc thấp nhất còn{' '}
                          <strong>
                            {item.min_cells_reported}/{item.cells_total} cell
                          </strong>
                        </span>
                        <span className="gap-badges-line">
                          <span className="gap-cell-hours">
                            Thiếu {item.cell_hours_missing} cell-giờ
                          </span>
                          <span
                            className={`gap-badge ${
                              isAllCellsMissing ? 'gap-badge-full' : 'gap-badge-partial'
                            }`}
                          >
                            {isAllCellsMissing ? 'Thiếu toàn bộ cell' : 'Thiếu một phần cell'}
                          </span>
                          {item.ongoing && (
                            <span className="gap-badge gap-badge-ongoing">Kéo tới hết kỳ</span>
                          )}
                          {startedBeforeFrom && (
                            <span className="gap-badge gap-badge-earlier">
                              Bắt đầu trước &ldquo;Từ ngày&rdquo;
                            </span>
                          )}
                        </span>
                      </span>
                    </button>
                    <button
                      type="button"
                      className="ranking-detail-btn"
                      onClick={() =>
                        onOpenDetail({
                          properties: {
                            region_code: item.region_code,
                            region_name: item.region_name,
                            region_level: rankingLevel,
                            parent_code: rankingLevel === 'ward' ? '79' : null,
                          },
                        })
                      }
                    >
                      Xem chi tiết
                    </button>
                  </li>
                )
              })}
            </ul>
          )
        ) : !qualityKpi ? (
          <div className="rankings-state-box">Chỉ xếp hạng được 3 KPI chất lượng</div>
        ) : validationError ? (
          <div className="rankings-state-box rankings-error-box" role="alert">
            {validationError}
          </div>
        ) : loading ? (
          <div className="rankings-state-box">Đang tải bảng xếp hạng...</div>
        ) : apiError ? (
          <div className="rankings-state-box rankings-error-box" role="alert">
            <div>{apiError}</div>
            <button
              type="button"
              className="rankings-retry-btn"
              onClick={() => setRetryCount((c) => c + 1)}
            >
              Thử lại
            </button>
          </div>
        ) : !rankingData?.items?.length ? (
          <div className="rankings-state-box">
            Không có vùng nào có dữ liệu trong khoảng này
          </div>
        ) : (
          <ul className="rankings-list">
            {rankingData.items.map((item) => {
              const isFocused =
                focusedRegion?.regionCode === item.region_code &&
                focusedRegion?.level === rankingLevel
              const qualityLabel = getQualityLevelName(item, kpiMeta)
              const qualityColor = getQualityBadgeColor(item.quality_level)
              const valueStr =
                typeof item.value === 'number'
                  ? `${item.value.toFixed(2)}${unit ? ` ${unit}` : ''}`
                  : '—'

              return (
                <li
                  key={item.region_code}
                  className={`ranking-row ${isFocused ? 'active' : ''}`}
                >
                  <button
                    type="button"
                    className="ranking-row-main"
                    onClick={() => onFocusRegion(item.region_code, rankingLevel)}
                  >
                    <span className="ranking-rank">#{item.rank}</span>
                    <span className="ranking-region-info">
                      <span className="ranking-region-name">
                        {item.region_name}{' '}
                        <span className="ranking-region-code">({item.region_code})</span>
                      </span>
                      <span className="ranking-metrics-line">
                        <strong className="ranking-value">{valueStr}</strong>
                        {qualityLabel && (
                          <span
                            className="ranking-quality-badge"
                            style={{ backgroundColor: qualityColor }}
                          >
                            {qualityLabel}
                          </span>
                        )}
                        <span className="ranking-poor-hours">{item.poor_hours} giờ kém</span>
                      </span>
                      {item.status === 'partial' && (
                        <span
                          className="ranking-partial-note"
                          style={{ color: COLORS.partialBorder }}
                        >
                          Thiếu dữ liệu ({item.cell_hours_reported}/{item.cell_hours_expected} cell-giờ)
                        </span>
                      )}
                    </span>
                  </button>
                  <button
                    type="button"
                    className="ranking-detail-btn"
                    onClick={() =>
                      onOpenDetail({
                        properties: {
                          region_code: item.region_code,
                          region_name: item.region_name,
                          region_level: rankingLevel,
                          parent_code: rankingLevel === 'ward' ? '79' : null,
                        },
                      })
                    }
                  >
                    Xem chi tiết
                  </button>
                </li>
              )
            })}
          </ul>
        )}
      </div>

      <div className="rankings-footer">
        {isGapsTab ? (
          <>
            <strong>Mất số liệu chưa chắc là mất sóng</strong> (có thể do lỗi thu thập). Chỉ tính
            cell không gửi traffic; các số luôn tính cho cả đợt nên giờ bắt đầu có thể sớm hơn
            &ldquo;Từ ngày&rdquo;.
          </>
        ) : (
          'Vùng không có dữ liệu hoặc không có lưu lượng thì không được xếp hạng.'
        )}
      </div>
    </aside>
  )
}

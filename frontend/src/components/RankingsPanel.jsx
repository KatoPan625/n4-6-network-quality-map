import React, { useEffect, useMemo, useState } from 'react'
import { fetchRankings } from '../api/client'
import { COLORS, getQualityLevelName, isQualityKpi } from '../utils/colorScale'
import { getSourceTimeBounds } from '../utils/timeRange'

const DAY_MS = 24 * 60 * 60 * 1000
const MAX_RANGE_DAYS = 31
const LIMIT_OPTIONS = [10, 20, 50]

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
  const validationError =
    qualityKpi && sourceCode ? validateDateRange(effectiveFrom, effectiveTo, sourceBounds) : null

  const requestKey =
    qualityKpi && !validationError && sourceCode && effectiveFrom && effectiveTo
      ? `${selectedKpi}|${rankingLevel}|${effectiveFrom}|${effectiveTo}|${limit}|${sourceCode}|${retryCount}`
      : null

  const loading = Boolean(requestKey) && fetchResult.key !== requestKey
  const apiError = fetchResult.key === requestKey ? fetchResult.error : null
  const rankingData = fetchResult.key === requestKey ? fetchResult.data : null

  const displaySourceCode = sourceCode || rankingData?.source?.source_code || 'Nguồn mặc định'
  const dataNature = sourceMeta?.data_nature || rankingData?.source?.data_nature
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

  const handleDateChange = (field, value) => {
    setDateState({
      sourceKey,
      from: field === 'from' ? value : effectiveFrom,
      to: field === 'to' ? value : effectiveTo,
    })
  }

  return (
    <aside className="rankings-drawer" aria-label="Bảng xếp hạng vùng chất lượng kém">
      <div className="rankings-header">
        <div className="rankings-header-top">
          <h2 className="rankings-title">Xếp hạng vùng chất lượng kém</h2>
          <button
            type="button"
            className="close-btn"
            onClick={onClose}
            aria-label="Đóng bảng xếp hạng"
          >
            ✕
          </button>
        </div>

        <div className="rankings-meta">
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

      <div className="rankings-body">
        {!qualityKpi ? (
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
        Vùng không có dữ liệu hoặc không có lưu lượng thì không được xếp hạng.
      </div>
    </aside>
  )
}

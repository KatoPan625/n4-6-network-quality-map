import React, { useEffect, useMemo, useRef, useState } from 'react'
import { exportKpiCsv, fetchRegions } from '../api/client'
import { getSourceTimeBounds } from '../utils/timeRange'

const DAY_MS = 24 * 60 * 60 * 1000
const MAX_RANGE_DAYS = 31

function parseDayUtcMs(dayStr) {
  if (!dayStr || typeof dayStr !== 'string') return NaN
  const match = dayStr.match(/^(\d{4})-(\d{2})-(\d{2})$/)
  if (!match) return NaN
  const y = Number(match[1])
  const m = Number(match[2])
  const d = Number(match[3])
  const ms = Date.UTC(y, m - 1, d)
  const check = new Date(ms)
  if (check.getUTCFullYear() !== y || check.getUTCMonth() !== m - 1 || check.getUTCDate() !== d) {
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

export default function ExportPopover({
  kpis,
  initialKpi,
  initialLevel,
  initialPeriodType,
  sourceMeta,
  selectedSource,
  isModalOpen = false,
  onClose,
}) {
  const sourceCode = selectedSource || ''
  const sourceBounds = useMemo(() => getSourceTimeBounds(sourceMeta), [sourceMeta])
  const defaultRange = useMemo(() => getDefaultDateRange(sourceBounds), [sourceBounds])
  const sourceKey = `${sourceCode}|${sourceBounds?.minDay || ''}|${sourceBounds?.maxDay || ''}`

  const [kpi, setKpi] = useState(initialKpi || kpis[0]?.kpi_code || 'cssr')
  const [level, setLevel] = useState(initialLevel || 'province')
  const [periodType, setPeriodType] = useState(initialPeriodType || 'day')
  const [dateState, setDateState] = useState(() => ({
    sourceKey,
    from: defaultRange.from,
    to: defaultRange.to,
  }))

  let effectiveFrom = dateState.from
  let effectiveTo = dateState.to
  if (dateState.sourceKey !== sourceKey) {
    setDateState({
      sourceKey,
      from: defaultRange.from,
      to: defaultRange.to,
    })
    effectiveFrom = defaultRange.from
    effectiveTo = defaultRange.to
  }

  const [regionMode, setRegionMode] = useState('all') // 'all' | 'selected'
  const [selectedRegions, setSelectedRegions] = useState([])
  const [regionSearch, setRegionSearch] = useState('')
  const [regionOptionsState, setRegionOptionsState] = useState({ level: null, items: [], error: null })

  const [downloading, setDownloading] = useState(false)
  const [feedback, setFeedback] = useState({ sourceKey, error: null, success: null })
  const abortRef = useRef(null)
  const handleCloseRef = useRef(null)
  const isModalOpenRef = useRef(isModalOpen)

  const downloadError = feedback.sourceKey === sourceKey ? feedback.error : null
  const downloadSuccess = feedback.sourceKey === sourceKey ? feedback.success : null

  const clearFeedback = () => {
    setFeedback({ sourceKey, error: null, success: null })
  }

  const handleClose = () => {
    if (abortRef.current) {
      abortRef.current.abort()
      abortRef.current = null
    }
    onClose()
  }

  useEffect(() => {
    handleCloseRef.current = handleClose
    isModalOpenRef.current = isModalOpen
  })

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && !isModalOpenRef.current) {
        e.preventDefault()
        handleCloseRef.current?.()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => {
      window.removeEventListener('keydown', handleKeyDown)
      abortRef.current?.abort()
    }
  }, [])

  // Tải danh sách vùng theo cấp để chọn một hoặc nhiều mã vùng cụ thể
  useEffect(() => {
    if (regionMode !== 'selected') return
    let active = true

    fetchRegions(level, 0.001)
      .then((geo) => {
        if (!active) return
        const items = (geo?.features || [])
          .map((f) => ({
            code: f.properties?.region_code,
            name: f.properties?.region_name || f.properties?.region_code,
          }))
          .filter((item) => Boolean(item.code))
          .sort((a, b) => a.code.localeCompare(b.code))
        setRegionOptionsState({ level, items, error: null })
      })
      .catch((err) => {
        if (!active) return
        setRegionOptionsState({ level, items: [], error: `Không tải được danh sách vùng: ${err.message}` })
      })

    return () => {
      active = false
    }
  }, [level, regionMode])

  const filteredRegions = useMemo(() => {
    if (regionOptionsState.level !== level) return []
    const q = regionSearch.trim().toLowerCase()
    if (!q) return regionOptionsState.items
    return regionOptionsState.items.filter(
      (r) => r.code.toLowerCase().includes(q) || r.name.toLowerCase().includes(q)
    )
  }, [regionOptionsState, level, regionSearch])

  const rangeError = validateDateRange(effectiveFrom, effectiveTo, sourceBounds)
  const regionSelectionError =
    regionMode === 'selected' && selectedRegions.length === 0
      ? 'Vui lòng chọn ít nhất 1 vùng hoặc chuyển sang "Tất cả vùng".'
      : null
  const formError = rangeError || regionSelectionError

  const handleChangeLevel = (newLevel) => {
    if (newLevel === level) return
    setLevel(newLevel)
    setSelectedRegions([])
    setRegionSearch('')
    clearFeedback()
  }

  const handleToggleRegion = (code) => {
    setSelectedRegions((prev) =>
      prev.includes(code) ? prev.filter((c) => c !== code) : [...prev, code]
    )
    clearFeedback()
  }

  const handleDownload = async (e) => {
    e.preventDefault()
    if (formError || downloading) return

    setDownloading(true)
    clearFeedback()

    const controller = new AbortController()
    abortRef.current = controller

    try {
      const { blob, filename } = await exportKpiCsv({
        kpi,
        level,
        periodType,
        from: effectiveFrom,
        to: effectiveTo,
        regions: regionMode === 'selected' ? selectedRegions : [],
        source: selectedSource,
        signal: controller.signal,
      })

      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = filename
      document.body.appendChild(link)
      link.click()
      link.remove()
      setTimeout(() => URL.revokeObjectURL(url), 1000)

      setFeedback({ sourceKey, error: null, success: `Đã tải tệp ${filename}` })
    } catch (err) {
      if (err?.name === 'AbortError') return
      setFeedback({
        sourceKey,
        error: `Xuất CSV thất bại: ${err.message || 'Lỗi không xác định'}`,
        success: null,
      })
    } finally {
      if (abortRef.current === controller) {
        abortRef.current = null
      }
      setDownloading(false)
    }
  }

  return (
    <div className="export-popover" role="dialog" aria-label="Xuất báo cáo CSV">
      <div className="export-header">
        <h3 className="export-title">Xuất báo cáo CSV</h3>
        <button
          type="button"
          className="close-btn"
          onClick={handleClose}
          title={downloading ? 'Hủy tải và đóng' : 'Đóng hộp thoại xuất CSV'}
          aria-label="Đóng hộp thoại xuất CSV"
        >
          ✕
        </button>
      </div>

      <form className="export-form" onSubmit={handleDownload}>
        <div className="export-field">
          <label htmlFor="export-kpi">Chỉ số KPI:</label>
          <select
            id="export-kpi"
            className="select-input"
            value={kpi}
            onChange={(e) => {
              setKpi(e.target.value)
              clearFeedback()
            }}
            disabled={downloading}
          >
            {kpis.map((k) => (
              <option key={k.kpi_code} value={k.kpi_code}>
                {k.kpi_name} ({k.unit})
              </option>
            ))}
          </select>
        </div>

        <div className="export-row">
          <div className="export-field">
            <label>Cấp hành chính:</label>
            <div className="segmented-control">
              <button
                type="button"
                className={`seg-btn ${level === 'province' ? 'active' : ''}`}
                onClick={() => handleChangeLevel('province')}
                disabled={downloading}
              >
                Tỉnh (34)
              </button>
              <button
                type="button"
                className={`seg-btn ${level === 'ward' ? 'active' : ''}`}
                onClick={() => handleChangeLevel('ward')}
                disabled={downloading}
              >
                Phường (TP.HCM)
              </button>
            </div>
          </div>

          <div className="export-field">
            <label>Chu kỳ:</label>
            <div className="segmented-control">
              <button
                type="button"
                className={`seg-btn ${periodType === 'hour' ? 'active' : ''}`}
                onClick={() => setPeriodType('hour')}
                disabled={downloading}
              >
                Giờ
              </button>
              <button
                type="button"
                className={`seg-btn ${periodType === 'day' ? 'active' : ''}`}
                onClick={() => setPeriodType('day')}
                disabled={downloading}
              >
                Ngày
              </button>
            </div>
          </div>
        </div>

        <div className="export-row">
          <div className="export-field">
            <label htmlFor="export-from">Từ ngày:</label>
            <input
              id="export-from"
              type="date"
              className="select-input"
              value={effectiveFrom}
              min={sourceBounds?.minDay}
              max={sourceBounds?.maxDay}
              onChange={(e) => {
                setDateState({ sourceKey, from: e.target.value, to: effectiveTo })
                clearFeedback()
              }}
              disabled={downloading}
            />
          </div>
          <div className="export-field">
            <label htmlFor="export-to">Đến ngày:</label>
            <input
              id="export-to"
              type="date"
              className="select-input"
              value={effectiveTo}
              min={sourceBounds?.minDay}
              max={sourceBounds?.maxDay}
              onChange={(e) => {
                setDateState({ sourceKey, from: effectiveFrom, to: e.target.value })
                clearFeedback()
              }}
              disabled={downloading}
            />
          </div>
        </div>

        <div className="export-hint">
          Nguồn: <strong>{selectedSource || 'Mặc định'}</strong>
          {sourceBounds ? ` (${sourceBounds.minDay} đến ${sourceBounds.maxDay})` : ''} · Tối đa{' '}
          {MAX_RANGE_DAYS} ngày. Tệp CSV UTF-8 có BOM, ô thiếu để trống.
        </div>

        <div className="export-field">
          <label>Phạm vi khu vực:</label>
          <div className="segmented-control">
            <button
              type="button"
              className={`seg-btn ${regionMode === 'all' ? 'active' : ''}`}
              onClick={() => {
                setRegionMode('all')
                clearFeedback()
              }}
              disabled={downloading}
            >
              Tất cả vùng
            </button>
            <button
              type="button"
              className={`seg-btn ${regionMode === 'selected' ? 'active' : ''}`}
              onClick={() => {
                setRegionMode('selected')
                clearFeedback()
              }}
              disabled={downloading}
            >
              Chọn vùng ({selectedRegions.length})
            </button>
          </div>
        </div>

        {regionMode === 'selected' && (
          <div className="export-regions-box">
            <input
              type="text"
              className="select-input"
              placeholder="Tìm theo mã hoặc tên vùng..."
              value={regionSearch}
              onChange={(e) => setRegionSearch(e.target.value)}
              disabled={downloading}
            />
            {regionOptionsState.error ? (
              <div className="export-msg export-msg-error">{regionOptionsState.error}</div>
            ) : (
              <div className="export-regions-list">
                {filteredRegions.length === 0 ? (
                  <div className="export-regions-empty">
                    {regionOptionsState.level !== level ? 'Đang tải danh sách vùng...' : 'Không tìm thấy vùng phù hợp.'}
                  </div>
                ) : (
                  filteredRegions.map((r) => (
                    <label key={r.code} className="export-region-option">
                      <input
                        type="checkbox"
                        checked={selectedRegions.includes(r.code)}
                        onChange={() => handleToggleRegion(r.code)}
                        disabled={downloading}
                      />
                      <span>
                        {r.name} <span className="modal-code">({r.code})</span>
                      </span>
                    </label>
                  ))
                )}
              </div>
            )}
          </div>
        )}

        {formError && (
          <div className="export-msg export-msg-error" role="alert">
            {formError}
          </div>
        )}
        {downloadError && (
          <div className="export-msg export-msg-error" role="alert">
            {downloadError}
          </div>
        )}
        {downloadSuccess && (
          <div className="export-msg export-msg-success" role="status">
            {downloadSuccess}
          </div>
        )}

        <div className="export-actions">
          <button
            type="button"
            className="btn-secondary"
            onClick={handleClose}
            title={downloading ? 'Hủy tải và đóng' : 'Đóng hộp thoại xuất CSV'}
          >
            {downloading ? 'Hủy tải' : 'Hủy'}
          </button>
          <button
            type="submit"
            className="btn-primary"
            disabled={Boolean(formError) || downloading}
          >
            {downloading ? 'Đang tải CSV...' : 'Tải .csv'}
          </button>
        </div>
      </form>
    </div>
  )
}

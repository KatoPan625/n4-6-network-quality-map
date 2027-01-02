import React from 'react'
import { isAtWithinBounds, stepAtValue } from '../utils/timeRange'

export default function FilterBar({
  kpis,
  selectedKpi,
  onSelectKpi,
  level,
  onChangeLevel,
  periodType,
  onChangePeriodType,
  at,
  onChangeAt,
  timeBounds,
  sources,
  selectedSource,
  onChangeSource,
  loading,
  isRankingsOpen,
  canOpenRankings,
  onToggleRankings,
  isDataGapsOpen,
  onToggleDataGaps,
  isExportOpen,
  onToggleExport,
  isCompareOpen,
  onOpenCompare,
}) {
  const prevAt = at ? stepAtValue(at, periodType, -1) : ''
  const nextAt = at ? stepAtValue(at, periodType, 1) : ''

  const canStepBack = Boolean(at && timeBounds && isAtWithinBounds(prevAt, timeBounds, periodType))
  const canStepForward = Boolean(at && timeBounds && isAtWithinBounds(nextAt, timeBounds, periodType))

  const minInput = timeBounds ? (periodType === 'day' ? timeBounds.minDay : timeBounds.minHour) : undefined
  const maxInput = timeBounds ? (periodType === 'day' ? timeBounds.maxDay : timeBounds.maxHour) : undefined

  // Điều hướng thời gian tới/lùi 1 bước có kiểm tra biên [period_from, period_to)
  const handleStepTime = (delta) => {
    if (delta < 0 && !canStepBack) return
    if (delta > 0 && !canStepForward) return
    const targetAt = delta < 0 ? prevAt : nextAt
    if (targetAt) {
      onChangeAt(targetAt)
    }
  }

  return (
    <header className="filter-bar">
      <div className="filter-brand">
        <h1 className="brand-title">N4.6 Mạng 4G</h1>
        <span className="brand-subtitle">UTH – VNPT NET</span>
      </div>

      <div className="filter-controls">
        {/* Chọn Cấp hành chính */}
        <div className="filter-item">
          <label className="filter-label">Cấp xem:</label>
          <div className="pill-group">
            <button
              className={`pill-btn ${level === 'province' ? 'active' : ''}`}
              onClick={() => onChangeLevel('province')}
            >
              Tỉnh / Thành (34)
            </button>
            <button
              className={`pill-btn ${level === 'ward' ? 'active' : ''}`}
              onClick={() => onChangeLevel('ward')}
            >
              Phường / Xã (TP.HCM)
            </button>
          </div>
        </div>

        {/* Chọn KPI */}
        <div className="filter-item">
          <label className="filter-label">Chỉ số KPI:</label>
          <select
            className="filter-select kpi-select"
            value={selectedKpi}
            onChange={(e) => onSelectKpi(e.target.value)}
          >
            {kpis.map((k) => (
              <option key={k.kpi_code} value={k.kpi_code}>
                {k.kpi_name} ({k.unit})
              </option>
            ))}
          </select>
        </div>

        {/* Chọn Chu kỳ: Giờ / Ngày */}
        <div className="filter-item">
          <label className="filter-label">Chu kỳ:</label>
          <div className="pill-group">
            <button
              className={`pill-btn ${periodType === 'hour' ? 'active' : ''}`}
              onClick={() => onChangePeriodType('hour')}
            >
              Giờ
            </button>
            <button
              className={`pill-btn ${periodType === 'day' ? 'active' : ''}`}
              onClick={() => onChangePeriodType('day')}
            >
              Ngày
            </button>
          </div>
        </div>

        {/* Chọn Mốc thời gian */}
        <div className="filter-item time-item">
          <label className="filter-label">Thời điểm:</label>
          <div className="time-stepper">
            <button
              className="stepper-btn"
              onClick={() => handleStepTime(-1)}
              disabled={!canStepBack}
              title={canStepBack ? 'Lùi 1 mốc' : 'Đã đến mốc đầu tiên của nguồn'}
            >
              ◀
            </button>
            <input
              type={periodType === 'day' ? 'date' : 'datetime-local'}
              className="filter-input-date"
              value={at ? (periodType === 'day' ? at.substring(0, 10) : at.substring(0, 16)) : ''}
              min={minInput}
              max={maxInput}
              step={periodType === 'hour' ? 3600 : undefined}
              onChange={(e) => {
                const val = e.target.value
                if (!val) return
                const year = Number(val.slice(0, 4))
                if (Number.isNaN(year) || year < 1900) return

                if (periodType === 'day') {
                  onChangeAt(val)
                } else {
                  // Đảm bảo định dạng YYYY-MM-DDTHH:00
                  const cleanHour = val.length === 16 ? `${val.substring(0, 13)}:00` : val
                  onChangeAt(cleanHour)
                }
              }}
            />
            <button
              className="stepper-btn"
              onClick={() => handleStepTime(1)}
              disabled={!canStepForward}
              title={canStepForward ? 'Tiến 1 mốc' : 'Đã đến mốc cuối cùng của nguồn'}
            >
              ▶
            </button>
          </div>
        </div>

        {/* Chọn Nguồn dữ liệu */}
        <div className="filter-item">
          <label className="filter-label">Nguồn:</label>
          <select
            className="filter-select"
            value={selectedSource}
            onChange={(e) => onChangeSource(e.target.value)}
          >
            {sources.map((s) => (
              <option key={s.source_code} value={s.source_code}>
                {s.source_code} {s.is_default ? '(Mặc định)' : ''}
              </option>
            ))}
          </select>
        </div>

        {/* Mở bảng xếp hạng vùng kém */}
        <div className="filter-item">
          <button
            type="button"
            className={`toolbar-action-btn ${isRankingsOpen ? 'active' : ''}`}
            onClick={onToggleRankings}
            disabled={!canOpenRankings}
            aria-expanded={Boolean(isRankingsOpen)}
            title={
              canOpenRankings
                ? isRankingsOpen
                  ? 'Đóng bảng xếp hạng vùng kém'
                  : 'Mở bảng xếp hạng vùng chất lượng kém'
                : 'Chỉ xếp hạng được 3 KPI chất lượng (không áp dụng cho KPI định lượng)'
            }
          >
            Xếp hạng kém
          </button>
        </div>

        {/* Mở tab Mất số liệu (không phụ thuộc KPI, mở được cả khi chọn traffic) */}
        <div className="filter-item">
          <button
            type="button"
            className={`toolbar-action-btn ${isDataGapsOpen ? 'active' : ''}`}
            onClick={onToggleDataGaps}
            aria-expanded={Boolean(isDataGapsOpen)}
            title={
              isDataGapsOpen
                ? 'Đóng danh sách đợt mất số liệu'
                : 'Mở danh sách các đợt vùng mất số liệu (không phụ thuộc KPI)'
            }
          >
            Mất số liệu
          </button>
        </div>

        {/* Mở màn so sánh hai mốc thời gian */}
        <div className="filter-item">
          <button
            type="button"
            className={`toolbar-action-btn ${isCompareOpen ? 'active' : ''}`}
            onClick={onOpenCompare}
            aria-expanded={Boolean(isCompareOpen)}
            title="So sánh giá trị KPI giữa hai mốc thời gian (A vs B)"
          >
            So sánh
          </button>
        </div>

        {/* Mở hộp thoại xuất báo cáo CSV */}
        <div className="filter-item">
          <button
            type="button"
            className={`toolbar-action-btn ${isExportOpen ? 'active' : ''}`}
            onClick={onToggleExport}
            aria-expanded={Boolean(isExportOpen)}
            title="Xuất báo cáo CSV theo khu vực, KPI và khoảng ngày"
          >
            Xuất CSV
          </button>
        </div>
      </div>

      <div className="filter-status">
        {loading && <span className="spinner-badge">Đang cập nhật...</span>}
      </div>
    </header>
  )
}

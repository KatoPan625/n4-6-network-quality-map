import React, { useEffect, useState } from 'react'
import {
  COLORS,
  formatUpdatedAt,
  getAggregationRuleLabel,
  getDataNatureLabel,
  isQualityKpi,
} from '../utils/colorScale'

/**
 * Component Chú giải (Legend) đáp ứng đủ 4 thông tin nghiệm thu cho mỗi KPI:
 * 1. Đơn vị đo KPI
 * 2. Thời gian cập nhật dữ liệu (updated_at)
 * 3. Chú giải màu sắc, ngưỡng đề xuất nhóm (team_proposed) & trạng thái thiếu dữ liệu
 * 4. Cách tính / quy tắc tổng hợp đọc động từ GET /api/v1/kpis
 */
const DESKTOP_MEDIA_QUERY = '(min-width: 768px)'

export default function Legend({ kpiMeta, periodAt, updatedAt, sourceMeta }) {
  const showQualityScale = isQualityKpi(kpiMeta)
  const formattedUpdate = formatUpdatedAt(updatedAt)
  const formattedPeriod = periodAt ? periodAt.replace('T', ' ') : 'N/A'
  const isSimulated = !sourceMeta || sourceMeta.data_nature === 'simulated'

  // Ở khổ điện thoại (< 768px) mặc định thu gọn để không che bản đồ; desktop giữ mở như cũ
  const [isOpen, setIsOpen] = useState(() =>
    typeof window !== 'undefined' ? window.matchMedia(DESKTOP_MEDIA_QUERY).matches : true
  )

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return
    const mediaQuery = window.matchMedia(DESKTOP_MEDIA_QUERY)
    const handleChange = (e) => {
      setIsOpen(e.matches)
    }
    mediaQuery.addEventListener('change', handleChange)
    return () => mediaQuery.removeEventListener('change', handleChange)
  }, [])

  if (!isOpen) {
    return (
      <button
        type="button"
        className="legend-toggle-btn"
        onClick={() => setIsOpen(true)}
        aria-expanded={false}
        aria-label="Mở chú giải bản đồ"
      >
        Chú giải{kpiMeta?.unit ? ` (${kpiMeta.unit})` : ''}
      </button>
    )
  }

  return (
    <div className="map-legend-card">
      <div className="legend-header">
        <div className="legend-title-row">
          <h4 className="legend-title">{kpiMeta?.kpi_name || 'Chỉ số KPI'}</h4>
          <button
            type="button"
            className="legend-collapse-btn"
            onClick={() => setIsOpen(false)}
            aria-label="Thu gọn chú giải"
            title="Thu gọn chú giải"
          >
            Thu gọn
          </button>
        </div>
        <div className="legend-meta">
          <span className="meta-item">
            <strong>Đơn vị:</strong>{' '}
            <span className="badge badge-unit">{kpiMeta?.unit || 'N/A'}</span>
          </span>
          <span className="meta-item">
            <strong>Thời điểm (at):</strong> {formattedPeriod}
          </span>
          <span className="meta-item">
            <strong>Cập nhật:</strong> {formattedUpdate}
          </span>
        </div>

        <details key={kpiMeta?.kpi_code || 'kpi'} className="legend-calc-details">
          <summary className="legend-calc-summary">Cách tính &amp; quy tắc tổng hợp</summary>
          <div className="legend-calc-content">
            <div>
              <strong>Tổng hợp vùng:</strong> {getAggregationRuleLabel(kpiMeta)}
            </div>
            {kpiMeta?.calculation_method && (
              <div className="legend-calc-row">
                <strong>Công thức:</strong> {kpiMeta.calculation_method}
              </div>
            )}
            {kpiMeta?.reference_name && (
              <div className="legend-calc-row">
                <strong>Tham chiếu:</strong> {kpiMeta.reference_name}
              </div>
            )}
          </div>
        </details>
      </div>

      {/* Nhãn loại dữ liệu đọc động từ source.data_nature */}
      {isSimulated && (
        <div className="simulated-badge-box">
          <span className="simulated-indicator">⚠️</span>
          <div>
            <strong className="simulated-text">Dữ liệu mô phỏng</strong>
            <div className="simulated-subtext">
              {sourceMeta
                ? `${sourceMeta.source_code} — ${getDataNatureLabel(sourceMeta)}`
                : 'Đang tải nguồn dữ liệu...'}
            </div>
          </div>
        </div>
      )}

      {/* Thang màu và quy ước hiển thị */}
      <div className="legend-items">
        {showQualityScale ? (
          <>
            <div className="legend-subtitle">
              Mức chất lượng (ngưỡng đề xuất của nhóm - team_proposed):
            </div>
            <div className="legend-row">
              <span className="color-box" style={{ backgroundColor: COLORS.good }}></span>
              <span>Tốt (good)</span>
            </div>
            <div className="legend-row">
              <span className="color-box" style={{ backgroundColor: COLORS.medium }}></span>
              <span>Trung bình (medium)</span>
            </div>
            <div className="legend-row">
              <span className="color-box" style={{ backgroundColor: COLORS.poor }}></span>
              <span>Kém (poor)</span>
            </div>
            <div className="legend-row">
              <span className="color-box" style={{ backgroundColor: COLORS.unclassified }}></span>
              <span>Chưa có ngưỡng đánh giá</span>
            </div>
          </>
        ) : (
          <>
            <div className="legend-subtitle">Quy ước hiển thị:</div>
            <div className="legend-row">
              <span className="color-box" style={{ backgroundColor: COLORS.nonQuality }}></span>
              <span>Chỉ số định lượng (đơn sắc trung tính, không phân loại chất lượng)</span>
            </div>
          </>
        )}

        {/* Trạng thái dữ liệu */}
        <div className="legend-divider"></div>
        <div className="legend-row">
          <span
            className="color-box dashed-border"
            style={{ backgroundColor: '#fed7aa', borderColor: COLORS.partialBorder }}
          ></span>
          <span>Dữ liệu một phần (thiếu cell / cell-giờ)</span>
        </div>
        <div className="legend-row">
          <span className="color-box" style={{ backgroundColor: COLORS.noTraffic }}></span>
          <span>Không có lưu lượng (traffic = 0)</span>
        </div>
        <div className="legend-row">
          <span className="color-box" style={{ backgroundColor: COLORS.missing }}></span>
          <span>Không có dữ liệu (missing)</span>
        </div>
      </div>
    </div>
  )
}

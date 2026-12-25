import React, { useEffect, useMemo, useRef, useState } from 'react'
import Chart from 'chart.js/auto'
import { fetchRegionKpis } from '../api/client'
import {
  COLORS,
  formatKpiDisplay,
  formatUpdatedAt,
  getAggregationRuleLabel,
  getDataNatureLabel,
  getLatestUpdatedAt,
  getQualityLevelName,
  getStatusBadge,
  isQualityKpi,
} from '../utils/colorScale'

function formatAtDisplay(atStr, periodType) {
  if (!atStr) return 'N/A'
  if (periodType === 'day') return atStr.slice(0, 10)
  if (atStr.length >= 16) return `${atStr.slice(0, 10)} ${atStr.slice(11, 16)}`
  return atStr
}

function getQualityBadgeColor(qualityLevel) {
  if (qualityLevel === 'good') return COLORS.good
  if (qualityLevel === 'medium') return COLORS.medium
  if (qualityLevel === 'poor') return COLORS.poor
  return COLORS.unclassified
}

export default function RegionModal({
  region,
  kpiList,
  currentKpi,
  currentPeriodType,
  currentAt,
  currentAtItem,
  currentSource,
  sourceMeta,
  onCompareRegion,
  onClose,
}) {
  const [selectedKpi, setSelectedKpi] = useState(currentKpi)
  const [periodType, setPeriodType] = useState(currentPeriodType || 'hour')
  const [fetchResult, setFetchResult] = useState({ key: null, data: null, error: null })

  const modalRef = useRef(null)
  const canvasRef = useRef(null)
  const chartInstanceRef = useRef(null)
  const onCloseRef = useRef(onClose)

  useEffect(() => {
    onCloseRef.current = onClose
  }, [onClose])

  // Đưa focus vào màn chi tiết khi mở và cho phép đóng bằng phím Esc
  useEffect(() => {
    const prevFocused = document.activeElement
    modalRef.current?.focus()

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        onCloseRef.current?.()
      }
    }
    window.addEventListener('keydown', handleKeyDown)

    return () => {
      window.removeEventListener('keydown', handleKeyDown)
      if (prevFocused && typeof prevFocused.focus === 'function' && prevFocused.isConnected) {
        prevFocused.focus()
      }
    }
  }, [])

  const regionCode = region?.properties?.region_code
  const regionName = region?.properties?.region_name
  const sourceCode = currentSource || ''
  const requestKey = regionCode ? `${regionCode}|${selectedKpi}|${periodType}|${sourceCode}` : null

  const loading = Boolean(requestKey) && fetchResult.key !== requestKey
  const error = fetchResult.key === requestKey ? fetchResult.error : null
  const chartData = fetchResult.key === requestKey ? fetchResult.data : null

  const activeSource = chartData?.source || sourceMeta
  const displaySourceCode = sourceCode || activeSource?.source_code || 'Nguồn mặc định'

  const currentKpiObj = useMemo(
    () => kpiList.find((k) => k.kpi_code === selectedKpi),
    [kpiList, selectedKpi]
  )

  const kpiSeriesObj = useMemo(() => {
    if (!chartData?.kpis?.length) return null
    return chartData.kpis.find((k) => k.kpi_code === selectedKpi) || chartData.kpis[0]
  }, [chartData, selectedKpi])

  const series = useMemo(() => kpiSeriesObj?.series || [], [kpiSeriesObj])
  const allNullSeries =
    !loading &&
    !error &&
    series.length > 0 &&
    series.every((s) => s.value === null || s.value === undefined)
  const noTrafficOnly =
    allNullSeries && series.every((s) => s.reason === 'no_positive_traffic')

  // Xác định điểm tại mốc đang chọn (ưu tiên tìm trong series theo cùng chu kỳ & KPI)
  const normalizedTargetAt = useMemo(() => {
    if (!currentAt) return ''
    return periodType === 'day' ? currentAt.slice(0, 10) : currentAt.slice(0, 13)
  }, [currentAt, periodType])

  const activePoint = useMemo(() => {
    if (loading || error) return null
    if (series.length > 0 && normalizedTargetAt) {
      const matched = series.find((s) => {
        if (!s?.at) return false
        return periodType === 'day'
          ? s.at.slice(0, 10) === normalizedTargetAt
          : s.at.slice(0, 13) === normalizedTargetAt
      })
      if (matched) return matched
    }
    if (selectedKpi === currentKpi && periodType === currentPeriodType && currentAtItem) {
      return currentAtItem
    }
    return null
  }, [loading, error, series, normalizedTargetAt, periodType, selectedKpi, currentKpi, currentPeriodType, currentAtItem])

  const latestUpdatedAt = useMemo(() => {
    if (loading || error) return null
    return activePoint?.updated_at || getLatestUpdatedAt(series)
  }, [loading, error, activePoint, series])

  const activeKpiMeta = useMemo(() => {
    if (currentKpiObj) return currentKpiObj
    if (kpiSeriesObj) return { ...kpiSeriesObj }
    return null
  }, [currentKpiObj, kpiSeriesObj])

  // Tải dữ liệu chuỗi thời gian khi đổi region, KPI hoặc periodType
  useEffect(() => {
    if (!regionCode || !requestKey) return

    let isMounted = true

    fetchRegionKpis({
      regionCode,
      kpi: selectedKpi,
      periodType,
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
  }, [regionCode, selectedKpi, periodType, sourceCode, requestKey])

  // Vẽ biểu đồ Chart.js khi chartData thay đổi
  useEffect(() => {
    if (!canvasRef.current || !chartData || loading || !kpiSeriesObj || allNullSeries || series.length === 0) {
      if (chartInstanceRef.current) {
        chartInstanceRef.current.destroy()
        chartInstanceRef.current = null
      }
      return
    }

    if (chartInstanceRef.current) {
      chartInstanceRef.current.destroy()
    }

    const labels = series.map((s) => {
      // Cắt trực tiếp chuỗi ISO (YYYY-MM-DDTHH:mm...) để tránh lệch múi giờ trình duyệt
      if (periodType === 'hour' && typeof s.at === 'string' && s.at.length >= 16) {
        const day = s.at.slice(8, 10)
        const month = s.at.slice(5, 7)
        const time = s.at.slice(11, 16)
        return `${day}/${month} ${time}`
      }
      return s.at
    })

    const values = series.map((s) => (s.value !== null && s.value !== undefined ? s.value : null))
    const shouldBeginAtZero =
      !isQualityKpi(currentKpiObj) || currentKpiObj?.higher_is_better === false

    const ctx = canvasRef.current.getContext('2d')
    chartInstanceRef.current = new Chart(ctx, {
      type: 'line',
      data: {
        labels,
        datasets: [
          {
            label: `${kpiSeriesObj.kpi_name} (${kpiSeriesObj.unit})`,
            data: values,
            borderColor: '#2563eb',
            backgroundColor: 'rgba(37, 99, 235, 0.1)',
            fill: true,
            tension: 0.25,
            pointRadius: series.length > 100 ? 0 : series.length > 30 ? 2 : 4,
            pointHoverRadius: 6,
            spanGaps: false, // Ngắt quãng nếu value là null (missing / no_positive_traffic)
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        interaction: {
          mode: 'index',
          intersect: false,
        },
        plugins: {
          legend: {
            display: true,
            position: 'top',
          },
          tooltip: {
            callbacks: {
              label: (context) => {
                const val = context.parsed.y
                const rawItem = series[context.dataIndex]
                if (rawItem?.reason === 'no_positive_traffic') {
                  return 'Giá trị: Không có lưu lượng (traffic = 0)'
                }
                if (val === null || val === undefined || rawItem?.status === 'missing') {
                  return 'Giá trị: Không có dữ liệu'
                }
                let text = `Giá trị: ${val.toFixed(2)} ${kpiSeriesObj.unit}`
                if (rawItem?.status === 'partial') {
                  if (periodType === 'day') {
                    text += ` (Một phần: ${rawItem.cell_hours_reported ?? '?'}/${rawItem.cell_hours_expected ?? '?'} cell-giờ)`
                  } else {
                    text += ` (Một phần: ${rawItem.cells_reported ?? '?'}/${rawItem.cells_total ?? '?'} cell)`
                  }
                }
                return text
              },
            },
          },
        },
        scales: {
          x: {
            grid: { display: false },
            ticks: {
              maxRotation: 45,
              autoSkip: true,
              maxTicksLimit: 12,
            },
          },
          y: {
            beginAtZero: shouldBeginAtZero,
            grid: { color: 'rgba(0, 0, 0, 0.06)' },
            title: {
              display: true,
              text: kpiSeriesObj.unit,
            },
          },
        },
      },
    })

    return () => {
      if (chartInstanceRef.current) {
        chartInstanceRef.current.destroy()
        chartInstanceRef.current = null
      }
    }
  }, [chartData, kpiSeriesObj, series, periodType, loading, currentKpiObj, allNullSeries])

  const activeBadge = loading || error ? null : getStatusBadge(activePoint, periodType)
  const activeQualityLabel =
    !loading &&
    !error &&
    activePoint &&
    activePoint.value !== null &&
    activePoint.value !== undefined &&
    isQualityKpi(activeKpiMeta)
      ? getQualityLevelName(activePoint, activeKpiMeta)
      : null

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        ref={modalRef}
        className="modal-content"
        role="dialog"
        aria-modal="true"
        aria-labelledby="region-modal-title"
        tabIndex={-1}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-header">
          <div>
            <h3 id="region-modal-title" className="modal-title">
              {regionName} <span className="modal-code">({regionCode})</span>
            </h3>
            <div className="modal-subtitle">
              Cấp: {region?.properties?.region_level === 'province' ? 'Tỉnh / Thành phố' : 'Phường / Xã'}
              {region?.properties?.parent_code && ` (Trực thuộc: ${region.properties.parent_code})`}
            </div>
          </div>
          <button className="close-btn" onClick={onClose} aria-label="Đóng cửa sổ chi tiết">
            ✕
          </button>
        </div>

        {/* Tóm tắt 4 thông tin nghiệm thu tại mốc đang chọn */}
        <div className="modal-summary-strip">
          <div className="summary-item">
            <span className="summary-label">Mốc đang chọn:</span>
            <strong className="summary-value">{formatAtDisplay(currentAt, periodType)}</strong>
          </div>
          <div className="summary-item">
            <span className="summary-label">Giá trị:</span>
            <strong className="summary-value">
              {loading ? 'Đang tải...' : error ? '—' : formatKpiDisplay(activePoint, activeKpiMeta)}
            </strong>
            {activeQualityLabel && (
              <span
                className="ranking-quality-badge"
                style={{ backgroundColor: getQualityBadgeColor(activePoint?.quality_level) }}
              >
                {activeQualityLabel}
              </span>
            )}
          </div>
          <div className="summary-item">
            <span className="summary-label">Trạng thái:</span>
            {loading ? (
              <span className="summary-status" style={{ color: '#64748b' }}>
                Đang tải...
              </span>
            ) : error ? (
              <span className="summary-status" style={{ color: '#64748b' }}>
                —
              </span>
            ) : (
              <span className="summary-status" style={{ color: activeBadge.color }}>
                ● {activeBadge.label}
              </span>
            )}
          </div>
          <div className="summary-item">
            <span className="summary-label">Cập nhật:</span>
            <span className="summary-value">
              {loading ? 'Đang tải...' : error ? '—' : formatUpdatedAt(latestUpdatedAt)}
            </span>
          </div>
        </div>

        {/* Bộ lọc trong modal */}
        <div className="modal-controls">
          <div className="control-group">
            <label htmlFor="modal-kpi-select">Chọn KPI:</label>
            <select
              id="modal-kpi-select"
              value={selectedKpi}
              onChange={(e) => setSelectedKpi(e.target.value)}
              className="select-input"
            >
              {kpiList.map((k) => (
                <option key={k.kpi_code} value={k.kpi_code}>
                  {k.kpi_name} ({k.unit})
                </option>
              ))}
            </select>
          </div>

          <div className="control-group">
            <label>Chu kỳ:</label>
            <div className="segmented-control">
              <button
                type="button"
                className={`seg-btn ${periodType === 'hour' ? 'active' : ''}`}
                onClick={() => setPeriodType('hour')}
              >
                Theo Giờ
              </button>
              <button
                type="button"
                className={`seg-btn ${periodType === 'day' ? 'active' : ''}`}
                onClick={() => setPeriodType('day')}
              >
                Theo Ngày
              </button>
            </div>
          </div>

          <div className="control-group modal-unit-pill">
            <span>Đơn vị:</span>
            <span className="badge badge-unit">{activeKpiMeta?.unit || 'N/A'}</span>
            {onCompareRegion && (
              <button
                type="button"
                className="btn-compare-inline"
                onClick={() =>
                  onCompareRegion({
                    regionCode,
                    level: region?.properties?.region_level || 'province',
                    kpi: selectedKpi,
                    periodType,
                  })
                }
              >
                So sánh mốc khác
              </button>
            )}
          </div>
        </div>

        {/* Cách tính & chú giải ngưỡng đọc động từ API /api/v1/kpis */}
        <details key={selectedKpi} className="modal-calc-details">
          <summary className="modal-calc-summary">
            Cách tính, quy tắc tổng hợp &amp; chú giải ngưỡng
          </summary>
          <div className="modal-calc-content">
            <div>
              <strong>Tổng hợp vùng:</strong> {getAggregationRuleLabel(activeKpiMeta)}
            </div>
            {activeKpiMeta?.calculation_method && (
              <div>
                <strong>Công thức:</strong> {activeKpiMeta.calculation_method}
              </div>
            )}
            {activeKpiMeta?.reference_name && (
              <div>
                <strong>Tham chiếu:</strong> {activeKpiMeta.reference_name}
              </div>
            )}
            <div>
              <strong>Chú giải:</strong>{' '}
              {isQualityKpi(activeKpiMeta)
                ? 'Phân loại Tốt / Trung bình / Kém theo ngưỡng đề xuất của nhóm (team_proposed). '
                : 'Chỉ số định lượng, không phân loại Tốt / Trung bình / Kém. '}
              Đường biểu đồ tự ngắt quãng tại điểm không có dữ liệu hoặc lưu lượng bằng 0 (không quy đổi về 0).
            </div>
          </div>
        </details>

        {/* Khu vực vẽ đồ thị */}
        <div className="modal-body">
          {loading && <div className="chart-loading">Đang tải chuỗi dữ liệu thời gian...</div>}
          {error && <div className="chart-error">Lỗi: {error}</div>}
          {!loading && !error && series.length === 0 && (
            <div className="chart-empty">
              Không có dữ liệu chuỗi thời gian cho vùng này trong khoảng của nguồn.
            </div>
          )}
          {!loading && !error && allNullSeries && (
            <div className="chart-empty">
              <strong>
                {noTrafficOnly
                  ? 'Không có lưu lượng (traffic = 0) trong toàn bộ khoảng thời gian'
                  : 'Không có dữ liệu trong toàn bộ khoảng thời gian'}
              </strong>
              <span>
                {noTrafficOnly
                  ? 'Không thể tính trung bình có trọng số khi lưu lượng bằng 0 (không quy đổi thành 0).'
                  : 'Mọi mốc thời gian đều thiếu giá trị (giữ nguyên trống, không quy đổi thành 0).'}
              </span>
            </div>
          )}
          <div
            className="chart-container"
            style={{
              display: loading || error || series.length === 0 || allNullSeries ? 'none' : 'block',
            }}
          >
            <canvas ref={canvasRef}></canvas>
          </div>
        </div>

        <div className="modal-footer">
          <div className="modal-info">
            * Nguồn dữ liệu: <strong>{displaySourceCode}</strong> — {getDataNatureLabel(activeSource)}
          </div>
          <button type="button" className="btn-secondary" onClick={onClose}>
            Đóng
          </button>
        </div>
      </div>
    </div>
  )
}

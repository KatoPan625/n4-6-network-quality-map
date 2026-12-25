import React, { useEffect, useMemo, useRef, useState } from 'react'
import Chart from 'chart.js/auto'
import { fetchCompare, fetchRegions } from '../api/client'
import {
  COLORS,
  getAggregationRuleLabel,
  getDataNatureLabel,
  isQualityKpi,
} from '../utils/colorScale'
import {
  clampAtToBounds,
  getSourceTimeBounds,
  stepAtValue,
} from '../utils/timeRange'

function normalizeAt(atStr, periodType) {
  if (!atStr) return ''
  return periodType === 'day'
    ? atStr.slice(0, 10)
    : atStr.length >= 13
      ? `${atStr.slice(0, 13)}:00`
      : `${atStr.slice(0, 10)}T20:00`
}

function getInitialPair(initialAt, bounds, periodType) {
  const rawA = initialAt || (periodType === 'day' ? bounds?.minDay : bounds?.minHour) || ''
  const a = bounds ? clampAtToBounds(normalizeAt(rawA, periodType), bounds, periodType) : normalizeAt(rawA, periodType)
  if (!bounds) return { a, b: a }

  const candidateB =
    periodType === 'day'
      ? bounds.maxDay !== a
        ? bounds.maxDay
        : a
      : stepAtValue(a, 'hour', 24)
  const b = clampAtToBounds(candidateB || a, bounds, periodType)
  return { a, b }
}

function getQualityBadge(qualityLevel) {
  if (qualityLevel === 'good') return { label: 'Tốt', color: COLORS.good }
  if (qualityLevel === 'medium') return { label: 'Trung bình', color: COLORS.medium }
  if (qualityLevel === 'poor') return { label: 'Kém', color: COLORS.poor }
  return null
}

function getDeltaStyle(delta, kpiMeta) {
  if (delta === null || delta === undefined || Number(delta.toFixed(2)) === 0) {
    return { color: '#475569', trend: '' }
  }
  const rounded = Number(delta.toFixed(2))
  const hib = kpiMeta?.higher_is_better
  if (hib === true) {
    return rounded > 0
      ? { color: '#047857', trend: 'Cải thiện' }
      : { color: '#b91c1c', trend: 'Suy giảm' }
  }
  if (hib === false) {
    return rounded < 0
      ? { color: '#047857', trend: 'Cải thiện' }
      : { color: '#b91c1c', trend: 'Suy giảm' }
  }
  return { color: '#334155', trend: '' }
}

function renderPointCell(value, status, reason, qualityLevel, kpiMeta) {
  if (reason === 'no_positive_traffic') {
    return (
      <span className="compare-missing-pill" style={{ background: '#e2e8f0', color: '#334155' }}>
        Không có lưu lượng (traffic = 0)
      </span>
    )
  }
  if (status === 'missing' || value === null || value === undefined) {
    return (
      <span className="compare-missing-pill" style={{ background: '#f1f5f9', color: '#64748b' }}>
        Không có dữ liệu
      </span>
    )
  }

  const unit = kpiMeta?.unit ? ` ${kpiMeta.unit}` : ''
  const badge = isQualityKpi(kpiMeta) ? getQualityBadge(qualityLevel) : null

  return (
    <span className="compare-val-cell">
      <strong>
        {value.toFixed(2)}
        {unit}
      </strong>
      {badge && (
        <span className="ranking-quality-badge" style={{ backgroundColor: badge.color }}>
          {badge.label}
        </span>
      )}
      {status === 'partial' && (
        <span className="compare-partial-tag">partial</span>
      )}
    </span>
  )
}

export default function CompareView({
  kpis,
  initialKpi,
  initialLevel,
  initialPeriodType,
  initialAt,
  initialRegionCode = '',
  sourceMeta,
  selectedSource,
  onClose,
}) {
  const bounds = useMemo(() => getSourceTimeBounds(sourceMeta), [sourceMeta])
  const startPeriodType = initialPeriodType || 'day'
  const initPair = useMemo(
    () => getInitialPair(initialAt, bounds, startPeriodType),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  )

  const [kpi, setKpi] = useState(initialKpi || kpis[0]?.kpi_code || 'cssr')
  const [level, setLevel] = useState(initialLevel || 'province')
  const [periodType, setPeriodType] = useState(startPeriodType)
  const [atA, setAtA] = useState(initPair.a)
  const [atB, setAtB] = useState(initPair.b)
  const [regionCode, setRegionCode] = useState(initialRegionCode || '')
  const [regionOptionsState, setRegionOptionsState] = useState({ level: null, items: [] })
  const [retryCount, setRetryCount] = useState(0)
  const [fetchResult, setFetchResult] = useState({ key: null, data: null, error: null })

  const modalRef = useRef(null)
  const canvasRef = useRef(null)
  const chartRef = useRef(null)
  const onCloseRef = useRef(onClose)

  useEffect(() => {
    onCloseRef.current = onClose
  }, [onClose])

  // Đưa focus vào màn so sánh khi mở và đóng bằng phím Esc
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

  const currentKpiMeta = useMemo(
    () => kpis.find((k) => k.kpi_code === kpi),
    [kpis, kpi]
  )

  // Tải danh sách vùng theo cấp đang chọn cho dropdown lọc khu vực
  useEffect(() => {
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
        setRegionOptionsState({ level, items })
      })
      .catch(() => {
        if (!active) return
        setRegionOptionsState({ level, items: [] })
      })
    return () => {
      active = false
    }
  }, [level])

  const cleanA = normalizeAt(atA, periodType)
  const cleanB = normalizeAt(atB, periodType)
  const requestKey =
    kpi && cleanA && cleanB
      ? `${kpi}|${cleanA}|${cleanB}|${level}|${periodType}|${regionCode}|${selectedSource}|${retryCount}`
      : null

  const loading = Boolean(requestKey) && fetchResult.key !== requestKey
  const error = fetchResult.key === requestKey ? fetchResult.error : null
  const compareData = fetchResult.key === requestKey ? fetchResult.data : null
  const items = useMemo(() => compareData?.items || [], [compareData])

  useEffect(() => {
    if (!requestKey) return
    let active = true

    fetchCompare({
      kpi,
      a: cleanA,
      b: cleanB,
      level,
      periodType,
      region: regionCode || null,
      source: selectedSource,
    })
      .then((data) => {
        if (!active) return
        setFetchResult({ key: requestKey, data, error: null })
      })
      .catch((err) => {
        if (!active) return
        setFetchResult({ key: requestKey, data: null, error: err.message })
      })

    return () => {
      active = false
    }
  }, [requestKey, kpi, cleanA, cleanB, level, periodType, regionCode, selectedSource])

  // Dữ liệu biểu đồ cột nhóm (tối đa 15 vùng biến động mạnh nhất để dễ đọc)
  const chartItems = useMemo(() => {
    if (items.length <= 15) return items
    return [...items]
      .sort((x, y) => {
        const ax = x.delta === null || x.delta === undefined ? -1 : Math.abs(x.delta)
        const ay = y.delta === null || y.delta === undefined ? -1 : Math.abs(y.delta)
        return ay - ax
      })
      .slice(0, 15)
  }, [items])

  useEffect(() => {
    if (!canvasRef.current || loading || error || chartItems.length === 0) {
      if (chartRef.current) {
        chartRef.current.destroy()
        chartRef.current = null
      }
      return
    }
    if (chartRef.current) {
      chartRef.current.destroy()
    }

    const unit = currentKpiMeta?.unit || ''
    const shouldBeginAtZero =
      !isQualityKpi(currentKpiMeta) || currentKpiMeta?.higher_is_better === false

    const ctx = canvasRef.current.getContext('2d')
    chartRef.current = new Chart(ctx, {
      type: 'bar',
      data: {
        labels: chartItems.map((it) => `${it.region_name} (${it.region_code})`),
        datasets: [
          {
            label: `Mốc A (${cleanA})`,
            data: chartItems.map((it) => (it.value_a !== null && it.value_a !== undefined ? it.value_a : null)),
            backgroundColor: '#2563eb',
            borderRadius: 4,
          },
          {
            label: `Mốc B (${cleanB})`,
            data: chartItems.map((it) => (it.value_b !== null && it.value_b !== undefined ? it.value_b : null)),
            backgroundColor: '#10b981',
            borderRadius: 4,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        interaction: { mode: 'index', intersect: false },
        plugins: {
          legend: { position: 'top' },
          tooltip: {
            callbacks: {
              label: (context) => {
                const it = chartItems[context.dataIndex]
                const isA = context.datasetIndex === 0
                const val = isA ? it.value_a : it.value_b
                const status = isA ? it.status_a : it.status_b
                const reason = isA ? it.reason_a : it.reason_b
                const prefix = isA ? 'Mốc A' : 'Mốc B'
                if (reason === 'no_positive_traffic') {
                  return `${prefix}: Không có lưu lượng (traffic = 0)`
                }
                if (val === null || val === undefined || status === 'missing') {
                  return `${prefix}: Không có dữ liệu`
                }
                const partialTag = status === 'partial' ? ' (partial)' : ''
                return `${prefix}: ${val.toFixed(2)} ${unit}${partialTag}`
              },
              afterBody: (contexts) => {
                const idx = contexts[0]?.dataIndex
                if (idx === undefined) return ''
                const it = chartItems[idx]
                if (it.delta === null || it.delta === undefined) {
                  return 'Chênh lệch (B − A): —'
                }
                const sign = it.delta > 0 ? '+' : ''
                return `Chênh lệch (B − A): ${sign}${it.delta.toFixed(2)} ${unit}`
              },
            },
          },
        },
        scales: {
          x: {
            ticks: { maxRotation: 30, minRotation: 0, autoSkip: false },
            grid: { display: false },
          },
          y: {
            beginAtZero: shouldBeginAtZero,
            title: { display: true, text: unit },
            grid: { color: 'rgba(15, 23, 42, 0.08)' },
          },
        },
      },
    })

    return () => {
      if (chartRef.current) {
        chartRef.current.destroy()
        chartRef.current = null
      }
    }
  }, [chartItems, loading, error, currentKpiMeta, cleanA, cleanB])

  const handleChangePeriodType = (nextType) => {
    if (nextType === periodType) return
    setPeriodType(nextType)
    const nextA = normalizeAt(atA, nextType)
    const nextB = normalizeAt(atB, nextType)
    setAtA(bounds ? clampAtToBounds(nextA, bounds, nextType) : nextA)
    setAtB(bounds ? clampAtToBounds(nextB, bounds, nextType) : nextB)
  }

  const handleChangeLevel = (nextLevel) => {
    if (nextLevel === level) return
    setLevel(nextLevel)
    setRegionCode('')
  }

  const minInput = bounds ? (periodType === 'day' ? bounds.minDay : bounds.minHour) : undefined
  const maxInput = bounds ? (periodType === 'day' ? bounds.maxDay : bounds.maxHour) : undefined
  const regionOptions = regionOptionsState.level === level ? regionOptionsState.items : []
  const unit = currentKpiMeta?.unit || ''
  const chartBeginsAtZero =
    !isQualityKpi(currentKpiMeta) || currentKpiMeta?.higher_is_better === false

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        ref={modalRef}
        className="modal-content compare-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="compare-modal-title"
        tabIndex={-1}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-header">
          <div>
            <h3 id="compare-modal-title" className="modal-title">So sánh KPI giữa hai mốc thời gian</h3>
            <div className="modal-subtitle">
              Tổng hợp vùng: {getAggregationRuleLabel(currentKpiMeta)} · Nguồn:{' '}
              <strong>{selectedSource || 'Mặc định'}</strong>
            </div>
          </div>
          <button type="button" className="close-btn" onClick={onClose} aria-label="Đóng màn so sánh">
            ✕
          </button>
        </div>

        <div className="compare-controls">
          <div className="control-group">
            <label htmlFor="compare-kpi">KPI:</label>
            <select
              id="compare-kpi"
              className="select-input"
              value={kpi}
              onChange={(e) => setKpi(e.target.value)}
            >
              {kpis.map((k) => (
                <option key={k.kpi_code} value={k.kpi_code}>
                  {k.kpi_name} ({k.unit})
                </option>
              ))}
            </select>
          </div>

          <div className="control-group">
            <label>Cấp:</label>
            <div className="segmented-control">
              <button
                type="button"
                className={`seg-btn ${level === 'province' ? 'active' : ''}`}
                onClick={() => handleChangeLevel('province')}
              >
                Tỉnh (34)
              </button>
              <button
                type="button"
                className={`seg-btn ${level === 'ward' ? 'active' : ''}`}
                onClick={() => handleChangeLevel('ward')}
              >
                Phường (TP.HCM)
              </button>
            </div>
          </div>

          <div className="control-group">
            <label>Chu kỳ:</label>
            <div className="segmented-control">
              <button
                type="button"
                className={`seg-btn ${periodType === 'hour' ? 'active' : ''}`}
                onClick={() => handleChangePeriodType('hour')}
              >
                Giờ
              </button>
              <button
                type="button"
                className={`seg-btn ${periodType === 'day' ? 'active' : ''}`}
                onClick={() => handleChangePeriodType('day')}
              >
                Ngày
              </button>
            </div>
          </div>

          <div className="control-group">
            <label htmlFor="compare-at-a">Mốc A:</label>
            <input
              id="compare-at-a"
              type={periodType === 'day' ? 'date' : 'datetime-local'}
              className="select-input"
              value={periodType === 'day' ? cleanA.slice(0, 10) : cleanA.slice(0, 16)}
              min={minInput}
              max={maxInput}
              step={periodType === 'hour' ? 3600 : undefined}
              onChange={(e) => {
                const val = e.target.value
                if (!val) return
                const year = Number(val.slice(0, 4))
                if (Number.isNaN(year) || year < 1900) return
                const next = normalizeAt(val, periodType)
                setAtA(bounds ? clampAtToBounds(next, bounds, periodType) : next)
              }}
            />
          </div>

          <div className="control-group">
            <label htmlFor="compare-at-b">Mốc B:</label>
            <input
              id="compare-at-b"
              type={periodType === 'day' ? 'date' : 'datetime-local'}
              className="select-input"
              value={periodType === 'day' ? cleanB.slice(0, 10) : cleanB.slice(0, 16)}
              min={minInput}
              max={maxInput}
              step={periodType === 'hour' ? 3600 : undefined}
              onChange={(e) => {
                const val = e.target.value
                if (!val) return
                const year = Number(val.slice(0, 4))
                if (Number.isNaN(year) || year < 1900) return
                const next = normalizeAt(val, periodType)
                setAtB(bounds ? clampAtToBounds(next, bounds, periodType) : next)
              }}
            />
          </div>

          <div className="control-group">
            <label htmlFor="compare-region">Khu vực:</label>
            <select
              id="compare-region"
              className="select-input"
              value={regionCode}
              onChange={(e) => setRegionCode(e.target.value)}
            >
              <option value="">Tất cả vùng</option>
              {regionOptions.map((r) => (
                <option key={r.code} value={r.code}>
                  {r.name} ({r.code})
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="compare-body">
          {loading ? (
            <div className="chart-loading">Đang tải dữ liệu so sánh...</div>
          ) : error ? (
            <div className="compare-error-box" role="alert">
              <div>Lỗi: {error}</div>
              <button
                type="button"
                className="rankings-retry-btn"
                onClick={() => setRetryCount((c) => c + 1)}
              >
                Thử lại
              </button>
            </div>
          ) : items.length === 0 ? (
            <div className="chart-empty">Không có dữ liệu đối chiếu cho bộ lọc đã chọn.</div>
          ) : (
            <>
              <div className="compare-chart-wrap">
                <div className="compare-section-title">
                  Biểu đồ cột nhóm (Chart.js)
                  {items.length > 15 ? ' — Top 15 vùng có mức biến động |B − A| lớn nhất' : ''}
                </div>
                <div className="compare-chart-container">
                  <canvas ref={canvasRef} />
                </div>
                {!chartBeginsAtZero && (
                  <div className="compare-chart-note">
                    Lưu ý: trục Y không bắt đầu từ 0 để dễ quan sát các mức chênh lệch nhỏ; đối chiếu giá trị thực ở bảng bên dưới.
                  </div>
                )}
              </div>

              <div className="compare-table-wrap">
                <table className="compare-table">
                  <thead>
                    <tr>
                      <th>Mã</th>
                      <th>Tên vùng</th>
                      <th>Mốc A ({cleanA})</th>
                      <th>Mốc B ({cleanB})</th>
                      <th>Chênh lệch (B − A)</th>
                    </tr>
                  </thead>
                  <tbody>
                    {items.map((it) => {
                      const deltaInfo = getDeltaStyle(it.delta, currentKpiMeta)
                      const hasDelta = it.delta !== null && it.delta !== undefined
                      const roundedDelta = hasDelta ? Number(it.delta.toFixed(2)) : null
                      const isRoundedZero = hasDelta && roundedDelta === 0
                      const pct =
                        hasDelta && !isRoundedZero && it.value_a !== null && it.value_a !== 0
                          ? (it.delta / Math.abs(it.value_a)) * 100
                          : null

                      return (
                        <tr key={it.region_code}>
                          <td className="mono-cell">{it.region_code}</td>
                          <td>{it.region_name}</td>
                          <td>
                            {renderPointCell(
                              it.value_a,
                              it.status_a,
                              it.reason_a,
                              it.quality_level_a,
                              currentKpiMeta
                            )}
                          </td>
                          <td>
                            {renderPointCell(
                              it.value_b,
                              it.status_b,
                              it.reason_b,
                              it.quality_level_b,
                              currentKpiMeta
                            )}
                          </td>
                          <td style={{ color: deltaInfo.color, fontWeight: hasDelta && !isRoundedZero ? 700 : 400 }}>
                            {hasDelta ? (
                              isRoundedZero ? (
                                `0.00 ${unit}`
                              ) : (
                                <>
                                  {roundedDelta > 0 ? '+' : ''}
                                  {roundedDelta.toFixed(2)} {unit}
                                  {pct !== null && (
                                    <span className="compare-pct">
                                      {' '}
                                      ({pct > 0 ? '+' : ''}
                                      {pct.toFixed(1)}%)
                                    </span>
                                  )}
                                  {deltaInfo.trend && (
                                    <span className="compare-trend"> · {deltaInfo.trend}</span>
                                  )}
                                </>
                              )
                            ) : (
                              '—'
                            )}
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>

        <div className="modal-footer">
          <div className="modal-info">
            * Nguồn: <strong>{selectedSource || 'Mặc định'}</strong> —{' '}
            {getDataNatureLabel(compareData?.source || sourceMeta)} ·{' '}
            {currentKpiMeta?.higher_is_better === true
              ? 'Chênh lệch xanh = tăng (cải thiện), đỏ = giảm (suy giảm).'
              : currentKpiMeta?.higher_is_better === false
                ? 'Chênh lệch xanh = giảm (cải thiện), đỏ = tăng (suy giảm).'
                : 'KPI định lượng: màu chênh lệch trung tính (không đánh giá tốt/xấu).'}
          </div>
          <button type="button" className="btn-secondary" onClick={onClose}>
            Đóng
          </button>
        </div>
      </div>
    </div>
  )
}

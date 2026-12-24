/**
 * Xử lý màu sắc và định dạng KPI theo Hợp đồng API N4.6
 * Áp dụng trực tiếp quality_level (good, medium, poor) từ API
 * Không dùng ngưỡng hardcode ở Frontend
 */

export const COLORS = {
  good: '#10b981',       // Xanh lá - Tốt
  medium: '#f59e0b',     // Vàng cam - Trung bình
  poor: '#ef4444',       // Đỏ - Kém
  missing: '#9ca3af',    // Xám - Không có dữ liệu
  noTraffic: '#64748b',  // Xám xanh - Không có lưu lượng (traffic = 0)
  nonQuality: '#38bdf8', // Xanh dương trung tính cho KPI không phân loại chất lượng
  unclassified: '#94a3b8', // Xám trung tính khi quality_level là null
  defaultBorder: '#334155',
  partialBorder: '#d97706',
  highlight: '#2563eb',
}

/**
 * Kiểm tra KPI có phải KPI chất lượng (dùng cờ is_quality_kpi từ /api/v1/kpis)
 */
export function isQualityKpi(kpiMeta) {
  if (!kpiMeta) return false
  if (typeof kpiMeta.is_quality_kpi === 'boolean') {
    return kpiMeta.is_quality_kpi
  }
  return kpiMeta.higher_is_better !== null && kpiMeta.higher_is_better !== undefined
}

/**
 * Lấy màu tô fillColor dựa trên item KPI và cấu hình KPI
 * Hoàn toàn dựa trên quality_level từ API trả về, không dùng ngưỡng fallback
 */
export function getKpiFillColor(item, kpiMeta) {
  if (!item) return COLORS.missing

  // 1. Kiểm tra trường hợp không có lưu lượng (reason = 'no_positive_traffic')
  if (item.reason === 'no_positive_traffic') {
    return COLORS.noTraffic
  }

  // 2. Kiểm tra missing hoặc value null -> Tô màu xám theo trạng thái
  if (item.status === 'missing' || item.value === null || item.value === undefined) {
    return COLORS.missing
  }

  // 3. Nếu không phải KPI chất lượng (is_quality_kpi === false): tô màu đơn sắc trung tính
  if (!isQualityKpi(kpiMeta)) {
    return COLORS.nonQuality
  }

  // 4. Với các KPI chất lượng: Sử dụng trực tiếp quality_level từ API
  if (item.quality_level === 'good') return COLORS.good
  if (item.quality_level === 'medium') return COLORS.medium
  if (item.quality_level === 'poor') return COLORS.poor

  // 5. Nếu quality_level là null (chưa có ngưỡng): Tô màu trung tính
  return COLORS.unclassified
}

/**
 * Lấy style đường viền Leaflet (đặc biệt cho status: 'partial')
 */
export function getKpiStrokeStyle(item) {
  if (!item) {
    return {
      color: COLORS.defaultBorder,
      weight: 1,
      dashArray: null,
    }
  }

  // Thiếu một phần cell -> vẽ viền nét đứt màu cam đậm để dễ nhận biết
  if (item.status === 'partial') {
    return {
      color: COLORS.partialBorder,
      weight: 2.5,
      dashArray: '5, 5',
    }
  }

  return {
    color: COLORS.defaultBorder,
    weight: 1.2,
    dashArray: null,
  }
}

/**
 * Định dạng hiển thị giá trị KPI thân thiện
 */
export function formatKpiDisplay(item, kpiMeta) {
  if (!item) return 'Không có dữ liệu'

  if (item.reason === 'no_positive_traffic') {
    return 'Không có lưu lượng (traffic = 0)'
  }

  if (item.status === 'missing' || item.value === null || item.value === undefined) {
    return 'Không có dữ liệu'
  }

  const unit = kpiMeta?.unit ? ` ${kpiMeta.unit}` : ''
  const valStr = typeof item.value === 'number' ? item.value.toFixed(2) : item.value
  return `${valStr}${unit}`
}

/**
 * Nhãn trạng thái hiển thị (dùng cell-giờ khi xem theo ngày, cell khi xem theo giờ)
 */
export function getStatusBadge(item, periodType = 'hour') {
  if (!item) return { label: 'Không có dữ liệu', color: '#6b7280' }

  if (item.reason === 'no_positive_traffic') {
    return { label: 'Không có lưu lượng', color: COLORS.noTraffic }
  }

  if (item.status === 'missing' || item.value === null || item.value === undefined) {
    return { label: 'Không có dữ liệu', color: COLORS.missing }
  }

  if (item.status === 'partial') {
    const isDay =
      periodType === 'day' &&
      (item.cell_hours_reported !== undefined || item.cell_hours_expected !== undefined)
    if (isDay) {
      const reported = item.cell_hours_reported ?? '?'
      const total = item.cell_hours_expected ?? '?'
      return {
        label: `Dữ liệu một phần (${reported}/${total} cell-giờ)`,
        color: COLORS.partialBorder,
      }
    }
    const reported = item.cells_reported ?? item.cell_hours_reported ?? '?'
    const total = item.cells_total ?? item.cell_hours_expected ?? '?'
    return {
      label: `Dữ liệu một phần (${reported}/${total} cell)`,
      color: COLORS.partialBorder,
    }
  }

  return { label: 'Đầy đủ (OK)', color: COLORS.good }
}

/**
 * Chuỗi mô tả nguồn dữ liệu theo trường data_nature từ API
 */
export function getDataNatureLabel(sourceMeta) {
  const nature = sourceMeta?.data_nature
  if (nature === 'simulated') {
    return 'Dữ liệu mô phỏng, không đại diện cho nhà mạng nào'
  }
  if (nature === 'real' || nature === 'measured') {
    return 'Dữ liệu đo thực tế'
  }
  return nature ? `Nguồn: ${nature}` : 'Chưa rõ loại dữ liệu'
}

/**
 * Mô tả quy tắc tổng hợp đọc động từ trường aggregation_rule của /api/v1/kpis
 */
export function getAggregationRuleLabel(kpiMeta) {
  const rule = kpiMeta?.aggregation_rule
  if (!rule) return 'Chưa có thông tin quy tắc tổng hợp'
  if (rule === 'traffic_weighted') {
    return 'Trung bình có trọng số theo lưu lượng (Σ(KPI × traffic) / Σ traffic)'
  }
  if (rule === 'sum') {
    return 'Cộng tổng giá trị các cell trong vùng (SUM)'
  }
  return rule
}

/**
 * Định dạng mốc updated_at theo giờ Việt Nam (Asia/Ho_Chi_Minh)
 */
export function formatUpdatedAt(updatedAt) {
  if (!updatedAt) return 'Chưa có mốc cập nhật'
  const ms = Date.parse(updatedAt)
  if (Number.isNaN(ms)) return String(updatedAt)
  return new Date(ms).toLocaleString('vi-VN', {
    timeZone: 'Asia/Ho_Chi_Minh',
    dateStyle: 'medium',
    timeStyle: 'medium',
  })
}

/**
 * Lấy mốc updated_at lớn nhất (mới nhất) khác null từ mảng items/series
 */
export function getLatestUpdatedAt(items) {
  if (!Array.isArray(items) || items.length === 0) return null
  let latest = null
  let latestMs = -Infinity
  for (const item of items) {
    if (!item?.updated_at) continue
    const ms = Date.parse(item.updated_at)
    if (!Number.isNaN(ms)) {
      if (ms > latestMs) {
        latestMs = ms
        latest = item.updated_at
      }
    } else if (latest === null || item.updated_at > latest) {
      latest = item.updated_at
    }
  }
  return latest
}

/**
 * Tên mức chất lượng hiển thị (chỉ đọc trực tiếp từ API)
 */
export function getQualityLevelName(item, kpiMeta) {
  if (item?.value === null || item?.value === undefined) return 'N/A'

  // KPI không phải chất lượng (is_quality_kpi === false) thì không phân loại chất lượng
  if (!isQualityKpi(kpiMeta)) return null

  if (item.quality_level === 'good') return 'Tốt'
  if (item.quality_level === 'medium') return 'Trung bình'
  if (item.quality_level === 'poor') return 'Kém'

  return 'Chưa có ngưỡng đánh giá'
}

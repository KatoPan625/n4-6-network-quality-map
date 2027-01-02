/**
 * API Client kết nối tới Backend FastAPI của N4.6
 * Hỗ trợ CORS / Proxy tại localhost:5173 -> localhost:8000
 */

const BASE_URL = '' // Proxy của Vite tự chuyển /api sang http://localhost:8000

export async function fetchKpis() {
  const res = await fetch(`${BASE_URL}/api/v1/kpis`)
  if (!res.ok) throw new Error(`Lỗi tải danh mục KPI: ${res.statusText}`)
  return res.json()
}

export async function fetchSources() {
  const res = await fetch(`${BASE_URL}/api/v1/sources`)
  if (!res.ok) throw new Error(`Lỗi tải danh sách nguồn dữ liệu: ${res.statusText}`)
  return res.json()
}

// Caching trong bộ nhớ để không tải lại ranh giới mỗi lần đổi bộ lọc
const regionsCache = new Map()

export async function fetchRegions(level = 'province', simplify = 0.001) {
  const cacheKey = `${level}_${simplify}`
  if (regionsCache.has(cacheKey)) {
    return regionsCache.get(cacheKey)
  }

  const res = await fetch(`${BASE_URL}/api/v1/regions?level=${level}&simplify=${simplify}`)
  if (!res.ok) throw new Error(`Lỗi tải ranh giới ${level}: ${res.statusText}`)
  const data = await res.json()
  regionsCache.set(cacheKey, data)
  return data
}

export async function fetchKpiValues({
  kpi,
  at,
  level = 'province',
  periodType = 'hour',
  source,
}) {
  const params = new URLSearchParams({
    kpi,
    at,
    level,
    period_type: periodType,
  })
  if (source) params.set('source', source)

  const res = await fetch(`${BASE_URL}/api/v1/kpi-values?${params.toString()}`)
  if (!res.ok) {
    const errorBody = await res.text()
    throw new Error(`Lỗi tải số liệu KPI (${res.status}): ${errorBody}`)
  }
  return res.json()
}

export async function fetchRegionKpis({
  regionCode,
  kpi = null,
  periodType = 'hour',
  source,
  from = null,
  to = null,
}) {
  const params = new URLSearchParams({
    period_type: periodType,
  })
  if (source) params.set('source', source)
  if (kpi) params.append('kpi', kpi)
  if (from) params.append('from', from)
  if (to) params.append('to', to)

  const res = await fetch(`${BASE_URL}/api/v1/regions/${regionCode}/kpis?${params.toString()}`)
  if (!res.ok) {
    const errorBody = await res.text()
    throw new Error(`Lỗi tải chuỗi thời gian vùng ${regionCode} (${res.status}): ${errorBody}`)
  }
  return res.json()
}

export async function fetchRankings({
  kpi,
  level = 'ward',
  from = null,
  to = null,
  limit = 10,
  source,
}) {
  const params = new URLSearchParams({
    kpi,
    level,
    limit: String(limit),
  })
  if (from) params.set('from', from)
  if (to) params.set('to', to)
  if (source) params.set('source', source)

  const res = await fetch(`${BASE_URL}/api/v1/rankings?${params.toString()}`)
  if (!res.ok) {
    const rawText = await res.text()
    let detail = ''
    try {
      const errorData = JSON.parse(rawText)
      if (typeof errorData?.detail === 'string') {
        detail = errorData.detail
      } else if (Array.isArray(errorData?.detail)) {
        detail = errorData.detail.map((item) => item?.msg).filter(Boolean).join('; ')
      } else if (errorData?.detail != null) {
        detail = String(errorData.detail)
      }
    } catch {
      detail = rawText
    }
    throw new Error(detail || `Lỗi tải bảng xếp hạng (${res.status})`)
  }
  return res.json()
}

function parseErrorDetail(rawText, status, fallbackLabel) {
  let detail = ''
  try {
    const errorData = JSON.parse(rawText)
    if (typeof errorData?.detail === 'string') {
      detail = errorData.detail
    } else if (Array.isArray(errorData?.detail)) {
      detail = errorData.detail.map((item) => item?.msg).filter(Boolean).join('; ')
    } else if (errorData?.detail != null) {
      detail = String(errorData.detail)
    }
  } catch {
    detail = rawText
  }
  return detail || `${fallbackLabel} (${status})`
}

function parseFilenameFromContentDisposition(headerValue, fallbackName) {
  if (!headerValue) return fallbackName
  const utf8Match = headerValue.match(/filename\*=UTF-8''([^;]+)/i)
  if (utf8Match?.[1]) {
    try {
      return decodeURIComponent(utf8Match[1].trim().replace(/^"|"$/g, ''))
    } catch {
      return utf8Match[1].trim().replace(/^"|"$/g, '')
    }
  }
  const simpleMatch = headerValue.match(/filename="?([^";]+)"?/i)
  if (simpleMatch?.[1]) {
    return simpleMatch[1].trim()
  }
  return fallbackName
}

/**
 * Tải CSV qua fetch -> res.blob() để giữ nguyên UTF-8 BOM từ server
 * và kiểm tra res.ok trước khi lưu file.
 */
export async function exportKpiCsv({
  kpi,
  level = 'province',
  periodType = 'day',
  from,
  to,
  regions = [],
  source,
  signal,
}) {
  const params = new URLSearchParams({
    kpi,
    level,
    period_type: periodType,
    from,
    to,
  })
  if (source) params.set('source', source)
  for (const code of regions) {
    params.append('region', code)
  }

  const res = await fetch(`${BASE_URL}/api/v1/exports?${params.toString()}`, { signal })
  if (!res.ok) {
    const rawText = await res.text()
    throw new Error(parseErrorDetail(rawText, res.status, 'Lỗi xuất báo cáo CSV'))
  }

  const blob = await res.blob()
  const fallbackName = `n46_${kpi}_${level}_${periodType}_${from}_${to}.csv`
  const filename = parseFilenameFromContentDisposition(
    res.headers.get('Content-Disposition'),
    fallbackName
  )

  return { blob, filename }
}

/**
 * So sánh 1 KPI giữa hai mốc thời gian (a và b) qua GET /api/v1/compare
 */
export async function fetchCompare({
  kpi,
  a,
  b,
  level = 'province',
  periodType = 'day',
  region = null,
  source,
}) {
  const params = new URLSearchParams({
    kpi,
    a,
    b,
    level,
    period_type: periodType,
  })
  if (source) params.set('source', source)
  if (region) params.append('region', region)

  const res = await fetch(`${BASE_URL}/api/v1/compare?${params.toString()}`)
  if (!res.ok) {
    const rawText = await res.text()
    throw new Error(parseErrorDetail(rawText, res.status, 'Lỗi tải dữ liệu so sánh'))
  }
  return res.json()
}

/**
 * Danh sách các đợt vùng mất số liệu qua GET /api/v1/data-gaps (Issue #82)
 * Không có tham số kpi; dùng được cả khi đang chọn KPI traffic.
 */
export async function fetchDataGaps({
  level = 'ward',
  from = null,
  to = null,
  limit = 10,
  region = null,
  source,
  signal,
}) {
  const params = new URLSearchParams({
    level,
    limit: String(limit),
  })
  if (from) params.set('from', from)
  if (to) params.set('to', to)
  if (source) params.set('source', source)
  if (Array.isArray(region)) {
    for (const code of region) {
      if (code) params.append('region', code)
    }
  } else if (region) {
    params.append('region', region)
  }

  const res = await fetch(`${BASE_URL}/api/v1/data-gaps?${params.toString()}`, { signal })
  if (!res.ok) {
    const rawText = await res.text()
    throw new Error(parseErrorDetail(rawText, res.status, 'Lỗi tải danh sách mất số liệu'))
  }
  return res.json()
}

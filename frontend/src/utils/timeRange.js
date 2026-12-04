/**
 * Xử lý khoảng thời gian hợp lệ [period_from, period_to) theo nguồn dữ liệu (giờ Việt Nam +07:00)
 * Không phụ thuộc múi giờ trình duyệt.
 */

const VN_OFFSET_MS = 7 * 60 * 60 * 1000
const HOUR_MS = 60 * 60 * 1000

function formatVnUtcDate(shiftedMs) {
  const d = new Date(shiftedMs)
  const y = d.getUTCFullYear()
  const m = String(d.getUTCMonth() + 1).padStart(2, '0')
  const day = String(d.getUTCDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

function formatVnUtcHour(shiftedMs) {
  const d = new Date(shiftedMs)
  const datePart = formatVnUtcDate(shiftedMs)
  const hh = String(d.getUTCHours()).padStart(2, '0')
  return `${datePart}T${hh}:00`
}

/**
 * Chuyển chuỗi ISO (có múi giờ như +07:00 hoặc Z) sang epoch ms đã dịch sang giờ VN (+07:00)
 */
function parseToVnShiftedMs(isoStr) {
  if (!isoStr || typeof isoStr !== 'string') return NaN
  const ms = Date.parse(isoStr)
  if (Number.isNaN(ms)) return NaN
  return ms + VN_OFFSET_MS
}

/**
 * Chuyển chuỗi at nội bộ ('YYYY-MM-DD' hoặc 'YYYY-MM-DDTHH:00') sang UTC ms theo lịch VN
 */
function parseLocalAtMs(atStr, periodType) {
  if (!atStr || typeof atStr !== 'string') return NaN
  const match = atStr.match(/^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2}))?/)
  if (!match) return NaN
  const year = Number(match[1])
  const month = Number(match[2])
  const day = Number(match[3])
  const hour = periodType === 'day' ? 0 : Number(match[4] ?? 0)
  return Date.UTC(year, month - 1, day, hour, 0, 0)
}

/**
 * Tính các mốc biên hợp lệ từ period_from (gồm) và period_to (không gồm) của nguồn
 * @returns {{ minHour: string, maxHour: string, minDay: string, maxDay: string } | null}
 */
export function getSourceTimeBounds(sourceMeta) {
  if (!sourceMeta?.period_from || !sourceMeta?.period_to) return null

  const fromShifted = parseToVnShiftedMs(sourceMeta.period_from)
  const toShifted = parseToVnShiftedMs(sourceMeta.period_to)
  if (Number.isNaN(fromShifted) || Number.isNaN(toShifted) || toShifted <= fromShifted) {
    return null
  }

  // Giờ đầu tiên hợp lệ >= period_from, làm tròn lên đầu giờ nếu có phút/giây
  const minHourMs = Math.ceil(fromShifted / HOUR_MS) * HOUR_MS
  // Giờ cuối cùng hợp lệ < period_to (period_to không gồm -> trừ 1 ms rồi làm tròn xuống đầu giờ)
  const maxHourMs = Math.floor((toShifted - 1) / HOUR_MS) * HOUR_MS

  if (maxHourMs < minHourMs) return null

  return {
    minHour: formatVnUtcHour(minHourMs),
    maxHour: formatVnUtcHour(maxHourMs),
    minDay: formatVnUtcDate(fromShifted),
    maxDay: formatVnUtcDate(toShifted - 1),
  }
}

/**
 * Kiểm tra mốc `at` hiện tại có nằm trong khoảng [min, max] của nguồn hay không
 */
export function isAtWithinBounds(atStr, bounds, periodType) {
  if (!atStr || !bounds) return false
  if (periodType === 'day') {
    const dayStr = atStr.slice(0, 10)
    return dayStr >= bounds.minDay && dayStr <= bounds.maxDay
  }
  const hourStr = atStr.length >= 13 ? `${atStr.slice(0, 13)}:00` : atStr
  return hourStr >= bounds.minHour && hourStr <= bounds.maxHour
}

/**
 * Ép mốc `at` nằm trong [min, max] của nguồn
 */
export function clampAtToBounds(atStr, bounds, periodType) {
  if (!bounds) return atStr
  if (periodType === 'day') {
    const dayStr = atStr.slice(0, 10)
    if (dayStr < bounds.minDay) return bounds.minDay
    if (dayStr > bounds.maxDay) return bounds.maxDay
    return dayStr
  }
  const hourStr = atStr.length >= 13 ? `${atStr.slice(0, 13)}:00` : `${atStr.slice(0, 10)}T20:00`
  if (hourStr < bounds.minHour) return bounds.minHour
  if (hourStr > bounds.maxHour) return bounds.maxHour
  return hourStr
}

/**
 * Lấy mốc thời gian ban đầu của nguồn:
 * - Theo giờ: 20:00 của ngày đầu tiên (kẹp trong [minHour, maxHour] nếu cần)
 * - Theo ngày: ngày đầu tiên (minDay)
 */
export function getDefaultAtForSource(sourceMeta, periodType = 'hour') {
  const bounds = getSourceTimeBounds(sourceMeta)
  if (!bounds) return ''
  if (periodType === 'day') {
    return bounds.minDay
  }
  const firstDayEvening = `${bounds.minDay}T20:00`
  return clampAtToBounds(firstDayEvening, bounds, 'hour')
}

/**
 * Tính mốc thời gian tiếp theo khi tiến/lùi 1 bước (delta = +1 hoặc -1)
 */
export function stepAtValue(atStr, periodType, delta) {
  const ms = parseLocalAtMs(atStr, periodType)
  if (Number.isNaN(ms)) return ''

  if (periodType === 'day') {
    const d = new Date(ms)
    const nextMs = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() + delta)
    return formatVnUtcDate(nextMs)
  }

  return formatVnUtcHour(ms + delta * HOUR_MS)
}

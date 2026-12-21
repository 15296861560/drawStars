/**
 * 时间格式化，默认 yyyy-MM-dd HH:mm:ss
 * @param {Date|string|number|null|undefined} date
 * @param {string} [format]
 */
function formatDate(date, format) {
  if (date === null || date === undefined || date === '') {
    return ''
  }
  let newDate
  if (date instanceof Date) {
    newDate = date
  } else if (
    typeof date === 'number' ||
    (typeof date === 'string' && /^\d{10,13}$/.test(date.trim()))
  ) {
    // 10 位按秒，13 位按毫秒（兼容数字字符串时间戳）
    const ts = typeof date === 'number' ? date : Number(date.trim())
    newDate = new Date(ts < 1e12 ? ts * 1000 : ts)
  } else {
    newDate = new Date(date)
  }
  if (Number.isNaN(newDate.getTime())) {
    return String(date)
  }
  const map = {
    y: newDate.getFullYear(),
    M: newDate.getMonth() + 1,
    d: newDate.getDate(),
    H: newDate.getHours(),
    m: newDate.getMinutes(),
    s: newDate.getSeconds()
  }
  for (const i in map) {
    if (Object.prototype.hasOwnProperty.call(map, i)) {
      if (map[i] < 10) {
        map[i] = '0' + map[i]
      }
    }
  }
  format = format || 'yyyy-MM-dd HH:mm:ss'
  const reg = /y+|M+|d+|H+|m+|s+/g
  const regY = /y/
  return format.replace(reg, function (val) {
    let old = val
    if (regY.test(val)) {
      const y = '' + map.y
      const l = 4 - val.length
      old = y.substr(l)
    } else {
      const key = val.substr(0, 1)
      old = map[key]
    }
    return old
  })
}
/** ISO 8601 日期时间字符串（如 2026-11-19T09:49:40.474Z） */
export const ISO_DATETIME_RE =
  /^\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:?\d{2})?$/

/** 全局匹配文本中的 ISO 日期时间子串 */
export const ISO_DATETIME_RE_GLOBAL =
  /\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:?\d{2})?/g

/**
 * 统一展示为 yyyy-MM-dd HH:mm:ss
 * @param {Date|string|number|null|undefined} date
 * @param {string} [fallback]
 */
export function formatDateTime(date, fallback) {
  if (date === null || date === undefined || date === '') {
    return fallback === undefined ? '' : fallback
  }
  return formatDate(date, 'yyyy-MM-dd HH:mm:ss')
}

/**
 * 表格单元格自动时间格式化：
 * - Date 或 ISO 字符串统一转为 yyyy-MM-dd HH:mm:ss（本地时区）
 * - 其余值原样返回，交给调用方按默认方式展示
 */
export function formatTableCellTime(value) {
  if (value === null || value === undefined) return ''
  if (value instanceof Date) return formatDate(value, 'yyyy-MM-dd HH:mm:ss')
  if (typeof value === 'string') {
    const s = value.trim()
    if (ISO_DATETIME_RE.test(s)) return formatDate(s, 'yyyy-MM-dd HH:mm:ss')
    return value
  }
  return value
}

/** 表格单元格默认 formatter：非字符串值按 Element 默认规则转字符串 */
export function formatTableDisplay(value) {
  if (value === null || value === undefined) return ''
  const formatted = formatTableCellTime(value)
  if (formatted === null || formatted === undefined) return ''
  return typeof formatted === 'string' ? formatted : String(formatted)
}

export default formatDate

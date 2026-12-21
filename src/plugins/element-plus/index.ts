/**
 * 加载 element-plus / icon
 * */
import ElementPlus, { ElTableColumn } from 'element-plus'
import 'element-plus/dist/index.css'
import * as ElementPlusIconsVue from '@element-plus/icons-vue'
import zhCn from 'element-plus/dist/locale/zh-cn.mjs'
import * as _Vue from 'vue'
import { cloneVNode, defineComponent, Fragment, h, Text } from 'vue'
import formatDate, {
  formatTableDisplay,
  ISO_DATETIME_RE_GLOBAL
} from '@/utils/commom/formatDate.js'

/** 将文本中的 ISO 日期时间（2026-11-19T09:49:40.474Z）统一转成 yyyy-MM-dd HH:mm:ss */
function normalizeIsoText(text: string): string {
  if (!text || !/\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}:\d{2}/.test(text)) return text
  return text.replace(ISO_DATETIME_RE_GLOBAL, match => {
    const formatted = formatDate(match, 'yyyy-MM-dd HH:mm:ss')
    return formatted === match ? match : formatted
  })
}

/** 递归处理表格单元格插槽 VNode 中的直接文本，避免模板直出 ISO 时间 */
function normalizeSlotNodes(nodes: any[]): any[] {
  let changed = false
  const next = nodes.map(node => {
    if (typeof node === 'string') {
      const formatted = normalizeIsoText(node)
      if (formatted !== node) {
        changed = true
        return formatted
      }
      return node
    }
    if (!node || typeof node !== 'object') return node
    if (node.type === Text && typeof node.children === 'string') {
      const formatted = normalizeIsoText(node.children)
      if (formatted !== node.children) {
        changed = true
        return formatted
      }
      return node
    }
    if (typeof node.type === 'string' && typeof node.children === 'string') {
      const formatted = normalizeIsoText(node.children)
      if (formatted !== node.children) {
        changed = true
        const cloned = cloneVNode(node)
        cloned.children = formatted
        return cloned
      }
      return node
    }
    if (
      (typeof node.type === 'string' || node.type === Fragment) &&
      Array.isArray(node.children)
    ) {
      const normalizedChildren = normalizeSlotNodes(node.children)
      if (normalizedChildren !== node.children) {
        changed = true
        const cloned = cloneVNode(node)
        cloned.children = normalizedChildren
        return cloned
      }
    }
    // 组件节点（如 el-tag / el-tooltip 内的时间文本）：包装其插槽返回值后继续递归
    if (
      (typeof node.type === 'object' || typeof node.type === 'function') &&
      node.type !== Fragment &&
      node.type !== Text &&
      node.children &&
      typeof node.children === 'object' &&
      !Array.isArray(node.children)
    ) {
      const slotMap = node.children as Record<string, any>
      let slotChanged = false
      const wrappedSlots: Record<string, any> = {}
      for (const key of Object.keys(slotMap)) {
        const slotFn = slotMap[key]
        if (typeof slotFn === 'function') {
          wrappedSlots[key] = (...args: any[]) => {
            const res = slotFn(...args)
            return Array.isArray(res) ? normalizeSlotNodes(res) : res
          }
          slotChanged = true
        } else {
          wrappedSlots[key] = slotFn
        }
      }
      if (slotChanged) {
        changed = true
        const cloned = cloneVNode(node)
        cloned.children = wrappedSlots
        return cloned
      }
    }
    return node
  })
  return changed ? next : nodes
}

const TIME_COLUMN_RE = /(?:At|Time|Date|_at|_time|^date$|^time$)$/

/** 表格列默认单元格渲染：时间字段的数字时间戳也统一转为 yyyy-MM-dd HH:mm:ss */
function formatColumnCell(_row: any, column: any, cellValue: any) {
  if (typeof cellValue === 'number') {
    const prop = String(column?.property || '')
    const label = String(column?.label || '')
    const isTimeColumn = TIME_COLUMN_RE.test(prop) || /时间|日期/.test(label)
    const isEpoch =
      (cellValue >= 1e9 && cellValue < 1e11) ||
      (cellValue >= 1e12 && cellValue < 1e14)
    if (isTimeColumn && isEpoch) {
      return formatDate(cellValue) || ''
    }
  }
  return formatTableDisplay(cellValue)
}

/**
 * 表格列默认时间格式化：
 * - 未声明 formatter 的普通列，单元格值为 ISO 字符串 / Date 时自动格式化为 yyyy-MM-dd HH:mm:ss
 * - 自定义默认插槽中的直出 ISO 文本同样统一格式化
 * - 其它值保持 Element Plus 默认渲染行为
 */
const AutoTimeTableColumn = defineComponent({
  name: 'ElTableColumn',
  inheritAttrs: false,
  setup(_, { attrs, slots }) {
    return () => {
      const columnType = attrs.type || 'default'
      const isDefaultType = columnType === 'default'
      const columnAttrs: Record<string, any> = { ...attrs }
      if (isDefaultType && typeof columnAttrs.formatter !== 'function') {
        columnAttrs.formatter = (row: any, column: any, cellValue: any) =>
          formatColumnCell(row, column, cellValue)
      }
      const outSlots: Record<string, any> = { ...slots }
      if (isDefaultType && typeof slots.default === 'function') {
        const originalDefault = slots.default
        outSlots.default = (scope: any) => {
          const result = originalDefault(scope)
          return Array.isArray(result) ? normalizeSlotNodes(result) : result
        }
      }
      return h(ElTableColumn, columnAttrs, outSlots)
    }
  }
})

export default (app: _Vue.App<Element>) => {
  app.use(ElementPlus, {
    locale: zhCn
  })
  // 覆盖全局列组件，让所有表格的时间字段默认按 yyyy-MM-dd HH:mm:ss 渲染
  app.component('ElTableColumn', AutoTimeTableColumn)
  for (const [key, component] of Object.entries(ElementPlusIconsVue)) {
    app.component(key, component)
  }
}

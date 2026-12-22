<template>
  <el-select
    :model-value="innerValue"
    multiple
    filterable
    remote
    reserve-keyword
    clearable
    collapse-tags
    collapse-tags-tooltip
    :debounce="300"
    :remote-method="handleSearch"
    :loading="loading"
    :no-data-text="emptyText"
    :disabled="disabled"
    :placeholder="placeholder || '搜索并选择用户（姓名/手机/邮箱/ID）'"
    class="user-select"
    @update:model-value="onChange"
    @visible-change="onVisibleChange"
    @end-reached="onEndReached"
  >
    <el-option
      v-for="item in optionList"
      :key="item.id"
      :label="item.label"
      :value="item.id"
    />
  </el-select>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import noticeApi from '@/assets/js/api/noticeController/noticeApi.js'

type UserOption = { id: number; label: string }

const props = withDefaults(
  defineProps<{
    field?: Array<number | string> | string | number | null
    disabled?: boolean
    placeholder?: string
  }>(),
  { field: () => [] }
)

const emit = defineEmits<{
  (e: 'update:field', value: number[]): void
}>()

const PAGE_SIZE = 20

const loading = ref(false)
const loadingMore = ref(false)
const searchedOptions = ref<UserOption[]>([])
const cacheVersion = ref(0)
const userCache = new Map<number, UserOption>()

// 搜索分页状态：keyword 为当前生效关键词，searchToken 丢弃过期响应
const keyword = ref('')
const page = ref(1)
const hasMore = ref(false)
let searchToken = 0

const emptyText = computed(() => {
  const kw = keyword.value
  if (kw && !/^\d+$/.test(kw) && kw.length < 2) {
    return '请输入至少 2 个字符搜索'
  }
  return '暂无匹配用户'
})

function normalizeUser(raw: Record<string, any>): UserOption | null {
  const id = Number(raw?.id ?? raw?.userId)
  if (!Number.isInteger(id) || id <= 0) return null
  const name = String(
    raw?.name || raw?.accountAlias || raw?.phone || raw?.email || ''
  ).trim()
  const phone = String(raw?.phone || '').trim()
  const alias = String(raw?.accountAlias || '').trim()
  const extras: string[] = []
  if (phone && phone !== name) extras.push(phone)
  if (alias && alias !== name && alias !== phone) extras.push(alias)
  const display = name || `用户#${id}`
  const label = extras.length
    ? `${display} / ${extras.join(' / ')} (ID:${id})`
    : `${display} (ID:${id})`
  return { id, label }
}

const innerValue = computed<number[]>(() => {
  const raw = props.field
  const arr = Array.isArray(raw)
    ? raw
    : raw === '' || raw == null
      ? []
      : String(raw).split(',')
  return Array.from(
    new Set(
      arr.map(v => Number(v)).filter(n => Number.isInteger(n) && n > 0)
    )
  )
})

const optionList = computed<UserOption[]>(() => {
  // 依赖 cacheVersion：异步补齐已选用户标签后触发重算
  void cacheVersion.value
  const map = new Map<number, UserOption>()
  searchedOptions.value.forEach(item => map.set(item.id, item))
  innerValue.value.forEach(id => {
    if (!map.has(id)) {
      map.set(id, userCache.get(id) || { id, label: `用户ID:${id}` })
    }
  })
  return Array.from(map.values())
})

/** 解析用户搜索回包（兼容旧版纯数组形状），并写入标签缓存 */
function normalizeList(res: any): UserOption[] {
  const payload = res?.status ? res.data : null
  const list = Array.isArray(payload) ? payload : payload?.list || []
  const items = (list as Record<string, any>[])
    .map(normalizeUser)
    .filter(Boolean) as UserOption[]
  items.forEach(u => userCache.set(u.id, u))
  return items
}

function payloadHasMore(res: any): boolean {
  const payload = res?.status ? res.data : null
  return (
    !!payload && !Array.isArray(payload) && Boolean((payload as any).hasMore)
  )
}

function handleSearch(rawKeyword: string) {
  void doSearch(rawKeyword)
}

async function doSearch(rawKeyword?: string) {
  const kw = String(rawKeyword || '').trim()
  keyword.value = kw
  // 每次新搜索自增令牌，旧请求晚到直接丢弃，避免覆盖新结果
  searchToken++
  const token = searchToken
  page.value = 1
  hasMore.value = false
  loadingMore.value = false
  // 非纯数字至少 2 个字符才触发模糊搜索，避免单字符 LIKE 全表扫描
  if (kw && !/^\d+$/.test(kw) && kw.length < 2) {
    searchedOptions.value = []
    loading.value = false
    return
  }
  loading.value = true
  try {
    const res = await noticeApi.searchUsers(kw, '', 1, PAGE_SIZE)
    if (token !== searchToken) return
    searchedOptions.value = normalizeList(res)
    hasMore.value = payloadHasMore(res)
    cacheVersion.value++
  } catch {
    if (token === searchToken) {
      searchedOptions.value = []
      hasMore.value = false
    }
  } finally {
    if (token === searchToken) loading.value = false
  }
}

async function loadMore() {
  if (!hasMore.value || loading.value || loadingMore.value) return
  const token = searchToken
  const nextPage = page.value + 1
  loadingMore.value = true
  try {
    const res = await noticeApi.searchUsers(
      keyword.value,
      '',
      nextPage,
      PAGE_SIZE
    )
    if (token !== searchToken) return
    const existIds = new Set(searchedOptions.value.map(u => u.id))
    const merged = searchedOptions.value.slice()
    normalizeList(res).forEach(u => {
      if (!existIds.has(u.id)) {
        existIds.add(u.id)
        merged.push(u)
      }
    })
    searchedOptions.value = merged
    page.value = nextPage
    hasMore.value = payloadHasMore(res)
    cacheVersion.value++
  } catch {
    /* 加载更多失败保留当前页，继续滚动可重试 */
  } finally {
    if (token === searchToken) loadingMore.value = false
  }
}

function onEndReached(direction: string) {
  if (direction === 'bottom') void loadMore()
}

async function hydrateSelected(ids: number[]) {
  const missing = ids.filter(id => !userCache.has(id))
  if (!missing.length) return
  try {
    const res = await noticeApi.searchUsers('', missing.join(','), 1, 50)
    normalizeList(res)
    cacheVersion.value++
  } catch {
    /* 补齐失败保留「用户ID」兜底标签 */
  }
}

function onChange(val: number[]) {
  emit(
    'update:field',
    Array.isArray(val)
      ? val.map(Number).filter(n => Number.isInteger(n) && n > 0)
      : []
  )
}

function onVisibleChange(visible: boolean) {
  if (visible && !searchedOptions.value.length && !loading.value) {
    void doSearch('')
  }
}

watch(
  innerValue,
  ids => {
    void hydrateSelected(ids)
  },
  { immediate: true }
)

onMounted(() => {
  void hydrateSelected(innerValue.value)
})
</script>

<style scoped>
.user-select {
  width: 100%;
}
</style>

<template>
  <el-autocomplete
    v-model="keyword"
    class="menu-search"
    :fetch-suggestions="fetchSuggestions"
    :trigger-on-focus="false"
    :debounce="100"
    :fit-input-width="false"
    :highlight-first-item="true"
    value-key="path"
    :placeholder="t('navigation.menuSearchPlaceholder')"
    :title="t('navigation.menuSearchPlaceholder')"
    popper-class="menu-search-popper"
    clearable
    @select="handleSelect"
  >
    <template #prefix>
      <el-icon><Search /></el-icon>
    </template>
    <template #default="{ item }">
      <div class="menu-search-item">
        <menu-icon
          v-if="item.icon"
          :name="item.icon"
          class="menu-search-item-icon"
        />
        <el-icon v-else class="menu-search-item-icon">
          <menu-fallback-icon />
        </el-icon>
        <div class="menu-search-item-body">
          <div class="menu-search-item-name">
            <template
              v-for="(seg, index) in highlightSegments(item.name)"
              :key="index"
            >
              <span v-if="seg.hit" class="menu-search-hit">{{ seg.text }}</span>
              <template v-else>{{ seg.text }}</template>
            </template>
          </div>
          <div v-if="item.trail.length" class="menu-search-item-trail">
            {{ item.trail.join(' / ') }}
          </div>
        </div>
      </div>
    </template>
  </el-autocomplete>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { Search, Menu as MenuFallbackIcon } from '@element-plus/icons-vue'
import MenuIcon from './MenuIcon.vue'
import { permissionStore } from '@/stores/permission'
import { getHomePathList } from '@/utils/home-path-list'
import type { MenuNode } from '@/stores/permission'

interface MenuSearchItem {
  key: string
  name: string
  path: string
  icon?: string | null
  /** 父级菜单名称路径，用于展示层级与辅助检索 */
  trail: string[]
}

const router = useRouter()
const { t } = useI18n()
const perm = permissionStore()
const keyword = ref('')

const entries = computed<MenuSearchItem[]>(() => {
  const list: MenuSearchItem[] = []
  const seen = new Set<string>()
  const add = (item: MenuSearchItem) => {
    if (!item.path || seen.has(item.path)) return
    seen.add(item.path)
    list.push(item)
  }

  // 首页固定存在且始终可访问
  add({
    key: '/home/homepage',
    name: t('aside.homePage'),
    path: '/home/homepage',
    icon: 'HomeFilled',
    trail: []
  })

  const walk = (nodes: MenuNode[], parents: string[]) => {
    const before = list.length
    nodes.forEach(node => {
      if (!node || node.type === 3) return
      const trail = [...parents, node.name]
      const children = (node.children || []).filter(
        child => child && child.type !== 3
      )
      const childCount = children.length ? walk(children, trail) : 0
      if (node.path && node.path !== '#' && childCount === 0) {
        add({
          key: node.path,
          name: node.name,
          path: node.path,
          icon: node.icon,
          trail: parents
        })
      }
    })
    return list.length - before
  }

  const rbacMenus = (perm.menus || []).filter(
    menu => menu.path !== '/home/homepage'
  )
  if (rbacMenus.length) {
    walk(rbacMenus, [])
  }

  // 无后端菜单数据（如跳过登录模式）时，回退到本地静态菜单
  if (list.length <= 1) {
    const moduleEntries = getHomePathList().map(item => ({
      key: item.path,
      name: t(item.name),
      path: item.path,
      trail: [t('aside.module')]
    }))
    moduleEntries.forEach(add)

    const staticGroups: Array<{
      title: string
      items: Array<{ path: string; nameKey: string }>
    }> = [
      {
        title: t('aside.logManage'),
        items: [
          { path: '/home/logs/operation', nameKey: 'aside.operationLog' },
          { path: '/home/logs/business', nameKey: 'aside.businessLog' },
          { path: '/home/logs/api', nameKey: 'aside.apiLog' },
          { path: '/home/logs/performance', nameKey: 'aside.performanceLog' },
          { path: '/home/logs/traffic', nameKey: 'aside.trafficStats' }
        ]
      },
      {
        title: t('aside.surveyManage'),
        items: [
          { path: '/home/survey', nameKey: 'aside.surveyList' },
          { path: '/home/survey/create', nameKey: 'aside.surveyCreate' },
          { path: '/home/survey/template', nameKey: 'aside.surveyTemplate' },
          {
            path: '/home/survey/question-bank',
            nameKey: 'aside.surveyQuestionBank'
          }
        ]
      }
    ]
    staticGroups.forEach(group => {
      group.items.forEach(item =>
        add({
          key: item.path,
          name: t(item.nameKey),
          path: item.path,
          trail: [group.title]
        })
      )
    })
  }

  return list
})

const escapeRegExp = (text: string) =>
  text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

const getTokens = (query: string) =>
  Array.from(
    new Set(
      query
        .trim()
        .toLowerCase()
        .split(/\s+/)
        .filter(Boolean)
    )
  )

const isSubsequence = (query: string, text: string) => {
  let i = 0
  for (let j = 0; j < text.length && i < query.length; j++) {
    if (text[j] === query[i]) i++
  }
  return i === query.length
}

const scoreEntry = (item: MenuSearchItem, tokens: string[], query: string) => {
  const name = item.name.toLowerCase()
  const trail = item.trail.join(' ').toLowerCase()
  const path = item.path.toLowerCase()
  let score = 0

  for (const token of tokens) {
    if (name === token) score += 120
    else if (name.startsWith(token)) score += 80
    else if (name.includes(token)) score += 50
    else if (trail.includes(token)) score += 25
    else if (path.includes(token)) score += 15
    else if (isSubsequence(token, name)) score += 8
    else return -1
  }

  if (name === query) score += 100
  else if (name.startsWith(query)) score += 40
  return score
}

const fetchSuggestions = (
  queryString: string,
  callback: (items: MenuSearchItem[]) => void
) => {
  const query = (queryString || '').trim().toLowerCase()
  if (!query) {
    callback([])
    return
  }
  const tokens = getTokens(query)
  const results = entries.value
    .map(item => ({ item, score: scoreEntry(item, tokens, query) }))
    .filter(entry => entry.score >= 0)
    .sort(
      (a, b) =>
        b.score - a.score || a.item.name.length - b.item.name.length
    )
    .slice(0, 20)
    .map(entry => entry.item)
  callback(results)
}

const highlightSegments = (text: string) => {
  const tokens = getTokens(keyword.value)
  if (!tokens.length) return [{ text, hit: false }]
  const sortedTokens = tokens.sort((a, b) => b.length - a.length)
  const pattern = new RegExp(`(${sortedTokens.map(escapeRegExp).join('|')})`, 'ig')
  return text
    .split(pattern)
    .filter(Boolean)
    .map(part => ({
      text: part,
      hit: sortedTokens.includes(part.toLowerCase())
    }))
}

const handleSelect = (item: MenuSearchItem) => {
  keyword.value = ''
  if (!item || !item.path) return
  if (/^https?:\/\//i.test(item.path)) {
    window.open(item.path, '_blank')
    return
  }
  if (router.currentRoute.value.path !== item.path) {
    router.push({ path: item.path }).catch(() => {})
  }
}
</script>

<style lang="less">
.menu-search-popper {
  min-width: 280px;

  .el-autocomplete-suggestion__list {
    max-height: 340px;
  }
}

.menu-search-item {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 2px 0;
}

.menu-search-item-icon {
  flex-shrink: 0;
  color: var(--el-text-color-secondary);
}

.menu-search-item-body {
  min-width: 0;
  line-height: 1.4;
}

.menu-search-item-name {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.menu-search-hit {
  color: var(--el-color-primary);
  font-weight: 600;
}

.menu-search-item-trail {
  overflow: hidden;
  margin-top: 2px;
  color: var(--el-text-color-secondary);
  font-size: 12px;
  text-overflow: ellipsis;
  white-space: nowrap;
}
</style>

<template>
  <div class="manage-page">
    <!-- 星夜页头（PageHero 通用组件） -->
    <page-hero title="意见反馈" desc="小程序 / 小游戏 / PC 端用户提交的反馈处理">
      <template #side>
        <span class="page-hero__pill">
          <el-icon :size="14"><ChatDotRound /></el-icon>
          共 {{ pageInfo.total }} 条
        </span>
      </template>
    </page-hero>

    <filter-bar @search="query" @reset="reset">
      <search-item
        v-for="item in searchItems"
        :key="item.field"
        v-model:field="searchInfo[item.field]"
        :label="item.label"
        :type="item.type"
        :placeholder="item.placeholder"
        :options="item.options"
        clearable
      />
    </filter-bar>

    <base-table
      ref="tableRef"
      :options="tableOptions"
      :page="pageInfo"
      max-height="700"
    >
    </base-table>
  </div>
</template>
<script setup>
import { onMounted, ref, reactive, defineAsyncComponent, computed } from 'vue'
import feedbackApi from '@/assets/js/api/feedbackController/feedbackApi.js'
import { showTips } from '@/utils/message/showTips.js'
import { ElMessageBox } from 'element-plus'
import { ChatDotRound } from '@element-plus/icons-vue'
import i18n from '@/lang/index.js'
import formatDate from '@/utils/commom/formatDate.js'

const $t = i18n.global.t

const BaseTable = defineAsyncComponent(
  () => import('@/components/base/form/BaseTable.vue')
)
const SearchItem = defineAsyncComponent(
  () => import('@/components/base/SearchItem/index.vue')
)
const FilterBar = defineAsyncComponent(
  () => import('@/components/base/FilterBar/index.vue')
)
const PageHero = defineAsyncComponent(
  () => import('@/components/base/PageHero/index.vue')
)

const STATUS_MAP = {
  open: { label: '待处理', type: 'warning' },
  processing: { label: '处理中', type: 'primary' },
  closed: { label: '已关闭', type: 'info' }
}
/** 状态流转：待处理 → 处理中 → 已关闭（closed 不可回退） */
const NEXT_STATUS = { open: 'processing', processing: 'closed' }

const searchInfo = reactive({
  keyword: '',
  status: ''
})

const statusOptions = computed(() =>
  Object.entries(STATUS_MAP).map(([value, v]) => ({
    value,
    label: v.label
  }))
)

const searchItems = computed(() => [
  {
    field: 'keyword',
    label: '内容关键词',
    placeholder: '按反馈内容搜索',
    type: 'input'
  },
  {
    field: 'status',
    label: '状态',
    placeholder: '请选择状态',
    type: 'select',
    options: statusOptions.value
  }
])

const tableData = ref([])

const reset = () => {
  Object.keys(searchInfo).forEach(key => {
    searchInfo[key] = ''
  })
  query()
}

async function query() {
  const params = {
    curPage: pageInfo.curPage,
    pageSize: pageInfo.pageSize,
    keyword: searchInfo.keyword,
    status: searchInfo.status || 'all'
  }

  const result = await feedbackApi.queryFeedbackList(params)
  if (result.status) {
    const { list, total } = result.data || {}
    tableData.value = (list || []).map(item => {
      item.createTimeText = formatDate(item.createTime)
      return item
    })
    pageInfo.total = total || 0
  } else {
    showTips('error', result.msg)
  }
}

/** 状态流转操作 */
const handleAdvance = async (row, nextStatus) => {
  try {
    await ElMessageBox.confirm(
      `确认将反馈 #${row.id} 标记为「${STATUS_MAP[nextStatus].label}」？`,
      '状态流转',
      { type: 'warning' }
    )
    const result = await feedbackApi.updateFeedbackStatus(
      row.id,
      nextStatus
    )
    if (result.status) {
      showTips('success', '状态已更新')
      query()
    } else {
      showTips('error', result.msg)
    }
  } catch (e) {
    /* 用户取消 */
  }
}

const tableOperate = row => {
  const next = NEXT_STATUS[row.status]
  return next
    ? [
        {
          key: 'advance',
          label: `标记为「${STATUS_MAP[next].label}」`,
          type: 'primary',
          click: () => handleAdvance(row, next)
        }
      ]
    : []
}

const tableOptions = reactive({
  tableData,
  tableFields: [
    {
      label: '反馈内容',
      prop: 'content',
      minWidth: '280',
      showOverflowTooltip: true,
      formatter: row =>
        row.content.length > 60
          ? row.content.slice(0, 60) + '…'
          : row.content
    },
    { label: '联系方式', prop: 'contact', width: '150' },
    {
      label: '状态',
      prop: 'status',
      width: '100',
      formatter: row => {
        const s = STATUS_MAP[row.status] || {}
        return `<el-tag size="small" type="${s.type || 'info'}">${s.label ||
          row.status}</el-tag>`
      }
    },
    { label: '提交时间', prop: 'createTimeText', width: '180' }
  ],
  tableName: '意见反馈列表',
  showIndex: false,
  showSelection: false,
  tableOperate,
  tableOperateWidth: '160'
})

const pageInfo = reactive({
  curPage: 1,
  pageSize: 10,
  total: 0,
  curPageChange: query
})

onMounted(() => {
  query()
})
</script>
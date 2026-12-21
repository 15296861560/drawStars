<template>
  <div class="manage-page asmt-responses-page">
    <page-hero
      title="答卷明细"
      desc="按测评查看每一份答卷：逐题作答内容、答卷者、来源渠道、有效性与计分结果，支持直达心智测评报告"
    >
      <template #side>
        <span class="page-hero__pill">
          <el-icon :size="14"><DocumentChecked /></el-icon>
          共 {{ total }} 份
        </span>
      </template>
    </page-hero>

    <!-- 筛选条 -->
    <el-card shadow="never" class="mb16">
      <div class="filter-bar">
        <el-select
          v-model="selectedKey"
          placeholder="选择测评（按上架记录）"
          class="asmt-select"
          :disabled="!assessments.length"
          @change="reload"
        >
          <el-option
            v-for="a in assessments"
            :key="String(a.id)"
            :value="String(a.surveyId)"
            :label="`${typeOfInfo(a)?.icon || ''} ${a.title}（问卷 #${a.surveyId}）`"
          >
            <div class="type-option">
              <span>{{ typeOfInfo(a)?.icon }} {{ a.title }}</span>
              <span class="type-meta">
                问卷 #{{ a.surveyId }} · {{ statusText(a.status) }}
              </span>
            </div>
          </el-option>
        </el-select>
        <el-radio-group v-model="validFilter" @change="reload">
          <el-radio-button value="all">全部</el-radio-button>
          <el-radio-button value="true">有效</el-radio-button>
          <el-radio-button value="false">无效</el-radio-button>
        </el-radio-group>
        <el-input
          v-model="sourceKw"
          class="filter-kw"
          placeholder="来源渠道，如 mg"
          clearable
          @clear="reload"
          @keyup.enter="reload"
        >
          <template #prefix><el-icon><Search /></el-icon></template>
        </el-input>
        <el-date-picker
          v-model="dateRange"
          type="datetimerange"
          range-separator="至"
          start-placeholder="提交起始"
          end-placeholder="提交截止"
          class="range-picker"
          @change="reload"
        />
        <el-button type="primary" :icon="Search" @click="reload">查询</el-button>
        <span class="filter-tip">列出该测评下所有已提交答卷</span>
      </div>
    </el-card>

    <!-- 答卷列表 -->
    <el-card shadow="never" :body-style="{ padding: 0 }">
      <el-empty
        v-if="!assessments.length"
        description="暂无上架的测评，请先在「测评上架管理」创建"
      />
      <template v-else>
        <el-table
          v-loading="loading"
          :data="rows"
          empty-text="该测评暂无答卷，去渠道入口分享答题链接吧"
        >
          <el-table-column label="答卷编号" width="110">
            <template #default="{ row }">
              <span class="mono">#{{ row.responseId }}</span>
            </template>
          </el-table-column>
          <el-table-column label="答卷者" min-width="160">
            <template #default="{ row }">
              <el-tag v-if="row.isAnonymous" type="info" effect="plain" size="small">
                匿名答卷
              </el-tag>
              <template v-else>
                <div class="user-name">{{ row.userName || `用户 ${row.userId}` }}</div>
                <div v-if="row.userPhone" class="user-sub">{{ row.userPhone }}</div>
              </template>
            </template>
          </el-table-column>
          <el-table-column label="来源渠道" width="110">
            <template #default="{ row }">
              <span>{{ sourceOf(row.source) }}</span>
            </template>
          </el-table-column>
          <el-table-column label="用时" width="90" align="center">
            <template #default="{ row }">
              <span>{{ row.duration ? `${row.duration}s` : '—' }}</span>
            </template>
          </el-table-column>
          <el-table-column label="计分结果" min-width="140">
            <template #default="{ row }">
              <template v-if="row.totalScore != null">
                <span class="score-text">{{ row.totalScore }}<span class="score-max">/{{ row.maxScore }}</span></span>
                <el-tag
                  v-if="row.gradeLabel"
                  size="small"
                  :type="gradeTagType(row.gradeLabel)"
                  class="ml6"
                >
                  {{ row.gradeLabel }}
                </el-tag>
              </template>
              <span v-else class="muted">未计分</span>
            </template>
          </el-table-column>
          <el-table-column label="有效性" width="90">
            <template #default="{ row }">
              <el-tooltip
                v-if="!row.isValid"
                :content="row.invalidReason || '无效答卷'"
                placement="top"
              >
                <el-tag type="danger" size="small">无效</el-tag>
              </el-tooltip>
              <el-tag v-else type="success" size="small">有效</el-tag>
            </template>
          </el-table-column>
          <el-table-column label="提交时间" min-width="160">
            <template #default="{ row }">
              <span>{{ fmtTime(row.submittedAt) }}</span>
            </template>
          </el-table-column>
          <el-table-column label="操作" width="170" fixed="right">
            <template #default="{ row }">
              <el-button link type="primary" @click="openDetail(row)">答卷详情</el-button>
              <el-button link type="success" @click="openReport(row)">
                查看报告
              </el-button>
            </template>
          </el-table-column>
        </el-table>
        <div class="pager">
          <el-pagination
            layout="total, prev, pager, next"
            :total="total"
            :page-size="pageSize"
            :current-page="page"
            @current-change="onPage"
          />
        </div>
      </template>
    </el-card>

    <!-- 答卷详情弹窗 -->
    <el-dialog
      v-model="detailVisible"
      title="答卷详情"
      width="760px"
      :close-on-click-modal="false"
    >
      <div v-loading="detailLoading" class="dialog-body">
        <template v-if="detail">
          <el-descriptions :column="3" border size="small" class="mb16">
            <el-descriptions-item label="答卷编号">
              #{{ detail.responseId }}
            </el-descriptions-item>
            <el-descriptions-item label="答卷者">
              <template v-if="detail.isAnonymous">匿名答卷</template>
              <template v-else>{{ detail.userName || `用户 ${detail.userId}` }}</template>
            </el-descriptions-item>
            <el-descriptions-item label="联系方式">
              {{ detail.userPhone || '—' }}
            </el-descriptions-item>
            <el-descriptions-item label="来源渠道">
              {{ sourceOf(detail.source) }}
            </el-descriptions-item>
            <el-descriptions-item label="用时">
              {{ detail.duration ? `${detail.duration}s` : '—' }}（第 {{ detail.attemptNumber }} 次提交）
            </el-descriptions-item>
            <el-descriptions-item label="提交时间">
              {{ fmtTime(detail.submittedAt) }}
            </el-descriptions-item>
            <el-descriptions-item label="有效性">
              <el-tag :type="detail.isValid ? 'success' : 'danger'" size="small">
                {{ detail.isValid ? '有效' : '无效' }}
              </el-tag>
              <span v-if="detail.invalidReason" class="ml6 muted">{{ detail.invalidReason }}</span>
            </el-descriptions-item>
            <el-descriptions-item label="计分" :span="2">
              <template v-if="detail.scoring">
                {{ detail.scoring.totalScore }}/{{ detail.scoring.maxScore }}
                <el-tag
                  v-if="detail.scoring.gradeLabel"
                  size="small"
                  :type="gradeTagType(detail.scoring.gradeLabel)"
                  class="ml6"
                >
                  {{ detail.scoring.gradeLabel }}
                </el-tag>
                <el-tag
                  v-if="detail.scoring.isPassed != null"
                  size="small"
                  :type="detail.scoring.isPassed ? 'success' : 'warning'"
                  class="ml6"
                >
                  {{ detail.scoring.isPassed ? '及格' : '未及格' }}
                </el-tag>
              </template>
              <span v-else class="muted">未计分</span>
            </el-descriptions-item>
          </el-descriptions>

          <div class="qa-list">
            <div
              v-for="(q, i) in detail.questions"
              :key="q.questionId"
              class="qa-item"
            >
              <div class="qa-q">
                <span class="qa-idx">{{ i + 1 }}.</span>
                <span>{{ q.title }}</span>
                <span v-if="q.required" class="req">*</span>
                <el-tag size="small" type="info" effect="plain" class="ml6">
                  {{ typeText(q.type) }}
                </el-tag>
                <span v-if="q.needsManual" class="manual-flag">含待人工题</span>
              </div>
              <div class="qa-a" :class="{ unanswered: !q.answerText }">
                {{ q.answerText || '未作答' }}
              </div>
              <div v-if="q.score != null" class="qa-score">
                得分 {{ q.score }}/{{ q.maxScore }}
              </div>
            </div>
          </div>
        </template>
      </div>
      <template #footer>
        <el-button @click="detailVisible = false">关闭</el-button>
        <el-button v-if="detail" type="primary" @click="openReportFromDetail">
          查看测评报告
        </el-button>
      </template>
    </el-dialog>

    <!-- 测评报告弹窗 -->
    <el-dialog v-model="reportVisible" title="测评报告" width="680px">
      <div v-loading="reportLoading" class="dialog-body report-body">
        <template v-if="report">
          <div class="report-head">
            <div class="report-sub">{{ report.infoTitle }}</div>
            <div class="report-title">{{ report.resultTitle }}</div>
            <div class="report-tags">
              <el-tag v-if="report.gradeLabel" :type="gradeTagType(report.gradeLabel)">
                {{ report.gradeLabel }}
              </el-tag>
              <el-tag v-if="judgeModelText(report)" type="info" effect="plain">
                {{ judgeModelText(report) }}
              </el-tag>
              <span v-if="report.totalScore != null" class="score-text">
                {{ report.totalScore }}<span class="score-max">/{{ report.maxScore }}</span>
              </span>
            </div>
          </div>

          <div v-if="report.dimensions?.length" class="dim-section">
            <div
              v-for="d in report.dimensions"
              :key="d.key || d.name"
              class="dim-item"
            >
              <div class="dim-name">
                <span>{{ d.name }}</span>
                <span class="dim-score">{{ d.score }}/{{ d.max }}</span>
              </div>
              <el-progress
                :percentage="dimPercent(d)"
                :stroke-width="10"
                :show-text="false"
              />
              <div v-if="d.description" class="dim-desc">{{ d.description }}</div>
              <div v-else class="dim-percent">{{ dimPercent(d) }}%</div>
            </div>
          </div>

          <div v-if="report.topDimension" class="top-dim">
            最突出维度：{{ report.topDimension.name }}（{{ report.topDimension.score }}/{{ report.topDimension.max }}）
          </div>

          <div v-if="report.summaryText" class="report-block">
            <div class="block-title">解读</div>
            <p class="pre-line">{{ report.summaryText }}</p>
          </div>
          <div v-if="report.brightSide?.length" class="report-grid">
            <div class="grid-card bright">
              <div class="block-title">明亮面 · 星光点</div>
              <ul>
                <li v-for="(s, i) in report.brightSide" :key="i">{{ s }}</li>
              </ul>
            </div>
            <div v-if="report.blindSide?.length" class="grid-card blind">
              <div class="block-title">盲区 · 暗礁点</div>
              <ul>
                <li v-for="(s, i) in report.blindSide" :key="i">{{ s }}</li>
              </ul>
            </div>
          </div>
          <div v-if="report.adviceText" class="report-block">
            <div class="block-title">校准建议</div>
            <p class="pre-line">{{ report.adviceText }}</p>
          </div>
        </template>
      </div>
      <template #footer>
        <el-button @click="reportVisible = false">关闭</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { defineAsyncComponent, onMounted, ref } from 'vue'
import { useRoute } from 'vue-router'
import { ElMessage } from 'element-plus'
import { DocumentChecked, Search } from '@element-plus/icons-vue'
import { getAssessmentReport, listInfos } from '@/api/assessment'
import {
  getResponseDetail,
  listSurveyResponses,
  type ResponseDetail,
  type ResponseListItem
} from '@/api/survey'
import type { AssessmentInfo, AssessmentReport, ReportDimension } from '@/types/assessment'
import { ASSESSMENT_TYPE_REGISTRY } from '@/config/assessment-registry'
import formatDate from '@/utils/commom/formatDate.js'

const PageHero = defineAsyncComponent(
  () => import('@/components/base/PageHero/index.vue')
)

const route = useRoute()

// ===== 测评选择 =====
const assessments = ref<AssessmentInfo[]>([])
const selectedKey = ref('')

function typeOfInfo(a: AssessmentInfo) {
  return ASSESSMENT_TYPE_REGISTRY[a.typeKey]
}
function statusText(status: number) {
  return (
    ({ 0: '草稿', 1: '已上架', 2: '已下架' } as Record<number, string>)[status] ||
    '未知'
  )
}

async function loadAssessments() {
  try {
    const res = await listInfos({ pageSize: 200 })
    assessments.value = res.list || []
  } catch (e: any) {
    ElMessage.error(e?.message || '测评列表加载失败')
    return
  }
  const qs = String(route.query.surveyId || '')
  const hit = qs
    ? assessments.value.find(a => String(a.surveyId) === qs)
    : undefined
  const target =
    hit || assessments.value.find(a => a.status === 1) || assessments.value[0]
  if (target) {
    selectedKey.value = String(target.surveyId)
    await loadResponses()
  }
}

// ===== 答卷列表 =====
const loading = ref(false)
const rows = ref<ResponseListItem[]>([])
const total = ref(0)
const page = ref(1)
const pageSize = 10
const validFilter = ref<'all' | 'true' | 'false'>('all')
const sourceKw = ref('')
const dateRange = ref<[Date, Date] | null>(null)

async function loadResponses() {
  if (!selectedKey.value) return
  loading.value = true
  try {
    const res = await listSurveyResponses(selectedKey.value, {
      page: page.value,
      pageSize,
      valid: validFilter.value === 'all' ? undefined : validFilter.value,
      source: sourceKw.value || undefined,
      startTime: dateRange.value?.[0]
        ? new Date(dateRange.value[0]).toISOString()
        : undefined,
      endTime: dateRange.value?.[1]
        ? new Date(dateRange.value[1]).toISOString()
        : undefined
    })
    rows.value = res.list || []
    total.value = res.total || 0
  } catch (e: any) {
    ElMessage.error(e?.message || '答卷列表加载失败')
  } finally {
    loading.value = false
  }
}

function reload() {
  page.value = 1
  loadResponses()
}

function onPage(p: number) {
  page.value = p
  loadResponses()
}

// ===== 展示辅助 =====
const SOURCE_MAP: Record<string, string> = {
  mg: '小游戏',
  h5: 'H5 页面',
  mp: '公众号',
  wechat: '公众号'
}
function sourceOf(s: string | null) {
  return s ? (SOURCE_MAP[s] || s) : '直链'
}

const TYPE_MAP: Record<string, string> = {
  single: '单选',
  radio: '单选',
  multi: '多选',
  multiple: '多选',
  checkbox: '多选',
  text: '填空',
  textarea: '文本',
  scale: '量表',
  score: '打分',
  fill: '填空'
}
function typeText(t: string) {
  return TYPE_MAP[t] || t
}

function fmtTime(s: string | null) {
  if (!s) return '—'
  return formatDate(s) || '—'
}

function gradeTagType(label: string | undefined) {
  if (!label) return 'info'
  if (/^(S|A|优秀|卓越)/i.test(label)) return 'success'
  if (/^(B|良好|合格)/.test(label) || label.includes('合格')) return 'primary'
  if (/^(C|D|待提升|不合格)/.test(label) || label.includes('不合格')) return 'warning'
  return 'info'
}

// ===== 答卷详情 =====
const detailVisible = ref(false)
const detailLoading = ref(false)
const detail = ref<ResponseDetail | null>(null)

async function openDetail(row: ResponseListItem) {
  detailVisible.value = true
  detailLoading.value = true
  detail.value = null
  try {
    detail.value = await getResponseDetail(selectedKey.value, row.responseId)
  } catch (e: any) {
    ElMessage.error(e?.message || '答卷详情加载失败')
    detailVisible.value = false
  } finally {
    detailLoading.value = false
  }
}

// ===== 测评报告 =====
const reportVisible = ref(false)
const reportLoading = ref(false)
const report = ref<AssessmentReport | null>(null)

function dimPercent(d: ReportDimension) {
  const p = Number(d.percent)
  if (Number.isFinite(p) && p > 0) return Math.min(100, Math.round(p))
  const score = Number(d.score)
  const max = Number(d.max)
  if (max > 0 && Number.isFinite(score)) {
    return Math.min(100, Math.max(0, Math.round((score / max) * 100)))
  }
  return 0
}

function judgeModelText(r: AssessmentReport) {
  const jm = r.judgeModel as unknown
  if (jm && typeof jm === 'object') {
    const o = jm as Record<string, unknown>
    return String(o.label || o.key || '') || ''
  }
  return jm != null ? String(jm) : ''
}

async function openReport(row: ResponseListItem) {
  reportVisible.value = true
  reportLoading.value = true
  report.value = null
  try {
    report.value = await getAssessmentReport(String(row.responseId))
    if (!report.value) {
      ElMessage.warning('该答卷暂无测评报告')
      reportVisible.value = false
    }
  } catch (e: any) {
    ElMessage.error(e?.message || '测评报告加载失败')
    reportVisible.value = false
  } finally {
    reportLoading.value = false
  }
}

function openReportFromDetail() {
  if (!detail.value) return
  openReport({ responseId: detail.value.responseId } as ResponseListItem)
}

onMounted(loadAssessments)
</script>

<style scoped lang="less">
.asmt-responses-page {
  .filter-bar {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 12px;

    .asmt-select {
      width: 300px;
    }

    .filter-kw {
      width: 170px;
    }

    .range-picker {
      width: 340px;
    }

    .filter-tip {
      margin-left: auto;
      font-size: 12px;
      color: var(--el-text-color-placeholder);
    }
  }

  .pager {
    display: flex;
    justify-content: flex-end;
    padding: 12px 16px;
  }

  .mono {
    font-family: 'JetBrains Mono', Consolas, monospace;
    color: var(--el-text-color-secondary);
  }

  .user-name {
    font-weight: 500;
  }

  .user-sub {
    font-size: 12px;
    color: var(--el-text-color-placeholder);
  }

  .score-text {
    font-weight: 600;
    font-size: 15px;

    .score-max {
      font-weight: 400;
      font-size: 12px;
      color: var(--el-text-color-placeholder);
    }
  }

  .muted {
    color: var(--el-text-color-placeholder);
  }

  .dialog-body {
    min-height: 120px;
  }

  .qa-list {
    display: flex;
    flex-direction: column;
    gap: 10px;

    .qa-item {
      border: 1px solid var(--el-border-color-lighter);
      border-radius: 8px;
      padding: 10px 14px;
      background: var(--el-fill-color-extra-light);
    }

    .qa-q {
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      gap: 4px;
      font-weight: 500;
      margin-bottom: 6px;

      .req {
        color: var(--el-color-danger);
      }

      .manual-flag {
        font-size: 12px;
        color: var(--el-color-warning);
        margin-left: 6px;
      }
    }

    .qa-a {
      color: var(--el-text-color-primary);
      white-space: pre-wrap;
      word-break: break-all;

      &.unanswered {
        color: var(--el-text-color-placeholder);
      }
    }

    .qa-score {
      margin-top: 6px;
      font-size: 12px;
      color: var(--el-color-success);
    }
  }

  .report-body {
    .report-head {
      text-align: center;
      padding: 8px 0 16px;

      .report-sub {
        font-size: 12px;
        color: var(--el-text-color-secondary);
        margin-bottom: 6px;
      }

      .report-title {
        font-size: 22px;
        font-weight: 700;
        margin-bottom: 10px;
      }

      .report-tags {
        display: flex;
        justify-content: center;
        align-items: center;
        gap: 8px;
      }
    }

    .dim-section {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
      gap: 12px;

      .dim-item {
        border: 1px solid var(--el-border-color-lighter);
        border-radius: 8px;
        padding: 10px 12px;

        .dim-name {
          display: flex;
          justify-content: space-between;
          font-weight: 500;
          margin-bottom: 6px;

          .dim-score {
            color: var(--el-text-color-secondary);
            font-weight: 400;
          }
        }

        .dim-desc,
        .dim-percent {
          margin-top: 6px;
          font-size: 12px;
          color: var(--el-text-color-secondary);
        }
      }
    }

    .top-dim {
      margin-top: 12px;
      text-align: center;
      font-size: 13px;
      color: var(--el-color-success);
    }

    .report-block {
      .block-title {
        font-size: 13px;
        font-weight: 600;
        color: var(--el-text-color-secondary);
        margin: 14px 0 6px;
      }

      .pre-line {
        white-space: pre-line;
        line-height: 1.7;
        margin: 0;
      }
    }

    .report-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 12px;

      .grid-card {
        border-radius: 8px;
        padding: 12px;

        ul {
          margin: 6px 0 0;
          padding-left: 18px;

          li {
            margin-bottom: 6px;
            line-height: 1.6;
            font-size: 13px;
          }
        }

        &.bright {
          background: var(--el-color-success-light-9);
        }

        &.blind {
          background: var(--el-color-warning-light-9);
        }
      }
    }
  }
}

.ml6 {
  margin-left: 6px;
}

.mb16 {
  margin-bottom: 16px;
}
</style>

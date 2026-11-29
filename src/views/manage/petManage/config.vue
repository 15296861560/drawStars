<template>
  <div class="manage-page">
    <page-hero :title="pageTitle" :desc="pageDesc">
      <template #side>
        <span class="page-hero__pill">{{ isSkin ? skins.length + ' 款皮肤' : '配置分组：' + group }}</span>
        <el-button v-if="isSkin" type="primary" @click="load">刷新</el-button>
        <el-button v-else type="primary" :loading="saving" @click="save">保存配置</el-button>
      </template>
    </page-hero>

    <el-card v-loading="loading" shadow="never" class="pet-card">
      <template v-if="!isSkin">
        <el-alert
          type="info"
          :closable="false"
          show-icon
          title="数值与概率保存后立即对小程序生效；结构化配置可直接编辑，其余数组字段按 JSON 填写。"
          style="margin-bottom: 12px"
        />
        <el-alert
          v-if="group === 'base'"
          type="warning"
          :closable="false"
          show-icon
          title="等级公式（只读）：升下一级所需成长 = 100 +（当前等级 - 1）× 50；等级上限不可在后台修改。"
          style="margin-bottom: 18px"
        />
        <el-form label-width="200px" label-position="left">
          <el-form-item v-for="key in fieldKeys" :key="key" :label="labelOf(key)">
            <el-switch v-if="typeof config[key] === 'boolean'" v-model="config[key]" />
            <el-input-number
              v-else-if="typeof config[key] === 'number'"
              v-model="config[key]"
              :min="0"
              :max="numberMax(key)"
              :step="numberStep(key)"
              :disabled="group === 'base' && key === 'maxLevel'"
            />
            <el-input
              v-else-if="typeof config[key] === 'string'"
              v-model="config[key]"
              style="max-width: 420px"
            />
            <div v-else-if="isObjectArrayField(key)" class="config-array">
              <div
                v-if="isPrizeField(key)"
                class="probability-tip"
                :class="{ 'is-error': !probabilityValid(key) }"
              >
                概率合计：{{ probabilityTotal(key) }}%（必须为 100%）
              </div>
              <el-table :data="config[key]" border size="small">
                <el-table-column
                  v-for="column in arrayColumns(key)"
                  :key="column.field"
                  :prop="column.field"
                  :label="column.label"
                  :min-width="column.width || 110"
                >
                  <template #default="{ row }">
                    <el-input-number
                      v-if="column.numeric"
                      v-model="row[column.field]"
                      :min="0"
                      :max="column.field === 'prob' ? 100 : column.field === 'itemProb' ? 1 : undefined"
                      :step="column.field === 'prob' || column.field === 'itemProb' ? 0.1 : 1"
                      controls-position="right"
                      style="width: 100%"
                    />
                    <el-select v-else-if="column.field === 'type'" v-model="row[column.field]" style="width: 100%">
                      <el-option label="金币" value="coin" />
                      <el-option label="道具" value="item" />
                      <el-option label="成长" value="growth" />
                    </el-select>
                    <el-input
                      v-else
                      v-model="row[column.field]"
                      :disabled="key === 'durations' && column.field === 'key'"
                    />
                  </template>
                </el-table-column>
              </el-table>
            </div>
            <div v-else-if="isObjectMapField(key)" class="map-fields">
              <div v-for="itemKey in Object.keys(config[key] || {})" :key="itemKey" class="map-field">
                <span>{{ itemLabel(itemKey) }}</span>
                <el-input-number v-model="config[key][itemKey]" :min="0" :step="1" />
              </div>
            </div>
            <el-input
              v-else
              v-model="drafts[key]"
              type="textarea"
              :rows="5"
              style="max-width: 680px"
            />
          </el-form-item>
        </el-form>
      </template>

      <template v-else>
        <el-table :data="skins" border stripe>
          <el-table-column prop="skinKey" label="标识" width="160" />
          <el-table-column prop="name" label="名称" width="140" />
          <el-table-column prop="species" label="适用" width="90" />
          <el-table-column prop="unlockType" label="解锁类型" width="140" />
          <el-table-column prop="unlockValue" label="解锁值" width="100" />
          <el-table-column prop="copywriting" label="文案" min-width="220" />
          <el-table-column label="状态" width="90">
            <template #default="{ row }">
              <el-tag :type="row.status ? 'success' : 'info'">{{ row.status ? '上架' : '下架' }}</el-tag>
            </template>
          </el-table-column>
          <el-table-column label="操作" width="100" fixed="right">
            <template #default="{ row }">
              <el-button link type="primary" @click="openSkin(row)">编辑</el-button>
            </template>
          </el-table-column>
        </el-table>
      </template>
    </el-card>

    <el-dialog v-model="skinVisible" title="编辑皮肤" width="520px" destroy-on-close append-to-body>
      <el-form v-if="skinForm" label-width="90px">
        <el-form-item label="标识">
          <el-input v-model="skinForm.skinKey" disabled />
        </el-form-item>
        <el-form-item label="名称">
          <el-input v-model="skinForm.name" maxlength="32" />
        </el-form-item>
        <el-form-item label="解锁值">
          <el-input-number v-model="skinForm.unlockValue" :min="0" />
        </el-form-item>
        <el-form-item label="文案">
          <el-input v-model="skinForm.copywriting" type="textarea" :rows="3" maxlength="255" show-word-limit />
        </el-form-item>
        <el-form-item label="状态">
          <el-switch v-model="skinForm.statusBool" active-text="上架" inactive-text="下架" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="skinVisible = false">取消</el-button>
        <el-button type="primary" :loading="skinSaving" @click="saveSkin">保存</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import {
  getPetConfig,
  getPetSkins,
  updatePetConfig,
  updatePetSkin
} from '@/api/pet'
import type { PetSkinRow } from '@/types/pet'

const route = useRoute()
const group = computed(() => String((route.meta as any).group || 'base'))
const isSkin = computed(() => group.value === 'skin')
const pageTitle = computed(() => {
  const title = (route.meta as any).title
  return Array.isArray(title) ? title[title.length - 1] : '萌宠配置'
})
const pageDesc = computed(() => {
  const map: Record<string, string> = {
    base: '成长、体力、投喂与改名等基础规则',
    travel: '出游目的地、时长档位与自动入账天数',
    economy: '金币产出、暴击、护盾、抽奖与星光兑换',
    gomoku: '押注档位、每日局数、步时与结算比例',
    skin: '八款皮肤的名称、解锁阈值、文案与上下架',
    switch: '各功能模块的总开关'
  }
  return map[group.value] || '星旅萌宠运营配置'
})

const loading = ref(false)
const saving = ref(false)
const config = ref<Record<string, any>>({})
const drafts = reactive<Record<string, string>>({})
const fieldKeys = computed(() => Object.keys(config.value))

type ArrayColumn = { field: string; label: string; numeric?: boolean; width?: number }
const ARRAY_SCHEMAS: Record<string, ArrayColumn[]> = {
  destinations: [
    { field: 'key', label: '标识', width: 120 },
    { field: 'name', label: '名称', width: 130 },
    { field: 'emoji', label: '图标', width: 80 },
    { field: 'desc', label: '描述', width: 220 }
  ],
  durations: [
    { field: 'key', label: '标识', width: 100 },
    { field: 'name', label: '名称', width: 120 },
    { field: 'minutes', label: '分钟', numeric: true, width: 110 },
    { field: 'stamina', label: '体力消耗', numeric: true, width: 120 },
    { field: 'coinBase', label: '金币基数', numeric: true, width: 120 },
    { field: 'growth', label: '成长值', numeric: true, width: 110 },
    { field: 'itemProb', label: '掉落率（0-1）', numeric: true, width: 140 }
  ],
  lotteryPrizes: [
    { field: 'key', label: '标识', width: 130 },
    { field: 'name', label: '奖励名称', width: 140 },
    { field: 'type', label: '类型', width: 110 },
    { field: 'value', label: '数值', numeric: true, width: 100 },
    { field: 'prob', label: '概率（%）', numeric: true, width: 120 },
    { field: 'pityValue', label: '保底价值', numeric: true, width: 120 },
    { field: 'itemKey', label: '道具标识', width: 120 }
  ],
  airdropPrizes: [
    { field: 'key', label: '标识', width: 130 },
    { field: 'name', label: '奖励名称', width: 140 },
    { field: 'type', label: '类型', width: 110 },
    { field: 'value', label: '数值', numeric: true, width: 100 },
    { field: 'prob', label: '概率（%）', numeric: true, width: 120 },
    { field: 'itemKey', label: '道具标识', width: 120 }
  ]
}
const ITEM_LABELS: Record<string, string> = { cat_food: '小鱼干', can: '肉罐头', fish: '风干鱼' }

function isObjectArrayField(key: string) {
  return Object.prototype.hasOwnProperty.call(ARRAY_SCHEMAS, key)
}

function isObjectMapField(key: string) {
  return key === 'feedPrices'
}

function isPrizeField(key: string) {
  return key === 'lotteryPrizes' || key === 'airdropPrizes'
}

function arrayColumns(key: string) {
  return ARRAY_SCHEMAS[key] || []
}

function numberMax(key: string) {
  return key === 'critChance' || key === 'winRate' ? 1 : undefined
}

function numberStep(key: string) {
  return key === 'critChance' || key === 'winRate' ? 0.05 : 1
}

function itemLabel(key: string) {
  return ITEM_LABELS[key] || key
}

function probabilityTotal(key: string) {
  const list = config.value[key]
  if (!Array.isArray(list)) return 0
  const total = list.reduce((sum, item) => sum + (Number(item.prob) || 0), 0)
  return Number(total.toFixed(6))
}

function probabilityValid(key: string) {
  const list = config.value[key]
  return Array.isArray(list) && list.length > 0 && list.every((item) => {
    const prob = Number(item.prob)
    return Number.isFinite(prob) && prob > 0 && prob <= 100
  }) && Math.abs(probabilityTotal(key) - 100) <= 0.000001
}

const LABELS: Record<string, string> = {
  feedDailyLimit: '每日投喂次数',
  strokeGrowth: '抚摸成长值',
  strokeIntimacy: '抚摸亲密值',
  friendLimit: '结伴上限',
  renameDailyLimit: '每日改名次数',
  maxLevel: '等级上限（只读）',
  destinations: '目的地列表',
  durations: '时长档位',
  autoClaimDays: '出游自动入账天数',
  coinPer30min: '每 30 分钟金币',
  collectCap: '待领取上限',
  shieldCost: '护盾价格',
  shieldHours: '护盾时长（小时）',
  shieldMaxDays: '护盾最长天数',
  critChance: '暴击概率（0-1）',
  critMaxPerDay: '每日暴击上限',
  exchangeRate: '1 星光兑换金币',
  exchangeStarDaily: '每日兑换星光上限',
  lotteryCost: '抽奖价格',
  lotteryDailyLimit: '每日抽奖次数',
  priestLimit: '抽奖保底次数',
  lotteryPrizes: '抽奖奖池',
  airdropPrizes: '空投奖池',
  feedPrices: '食物价格',
  bets: '押注档位（JSON）',
  dailyLimit: '每日对局上限',
  turnSeconds: '步时（秒）',
  timeoutLimit: '超时判负次数',
  winRate: '胜者结算比例',
  winGrowth: '胜利成长',
  loseGrowth: '失败成长',
  moduleEnabled: '模块总开关',
  entryEnabled: '首页入口',
  socialEnabled: '社交能力（互喂 / 串门）',
  plazaEnabled: '广场',
  travelEnabled: '出游',
  supplyEnabled: '补给站',
  gomokuEnabled: '五子棋',
  skinsEnabled: '图鉴'
}

function labelOf(key: string) {
  return LABELS[key] || key
}

async function load() {
  loading.value = true
  try {
    if (isSkin.value) {
      const res = await getPetSkins()
      skins.value = (res.list || []).map(s => ({ ...s, statusBool: s.status === 1 })) as any
      return
    }
    const res = await getPetConfig(group.value)
    const data = (res.config && res.config[group.value]) || {}
    config.value = { ...data }
    Object.keys(drafts).forEach(k => delete drafts[k])
    Object.keys(data).forEach((key) => {
      const val = (data as any)[key]
      if (val !== null && typeof val === 'object' && !isObjectArrayField(key) && !isObjectMapField(key)) {
        drafts[key] = JSON.stringify(val, null, 2)
      }
    })
  } catch (err) {
    ElMessage.error((err as Error).message)
  } finally {
    loading.value = false
  }
}

function buildPayload() {
  const payload: Record<string, any> = { ...config.value }
  for (const [key, draft] of Object.entries(drafts)) {
    try {
      payload[key] = JSON.parse(draft)
    } catch {
      throw new Error(`${labelOf(key)} JSON 格式错误`)
    }
  }
  return payload
}

function validatePayload(payload: Record<string, any>) {
  for (const [key, value] of Object.entries(payload)) {
    if (typeof value === 'number' && (!Number.isFinite(value) || value < 0)) {
      return `${labelOf(key)}必须为不小于 0 的有效数字`
    }
  }
  if (group.value === 'economy') {
    for (const key of ['lotteryPrizes', 'airdropPrizes']) {
      if (!probabilityValid(key)) return `${labelOf(key)}的单项概率须在 0-100 之间，且合计必须为 100%`
      for (const item of payload[key]) {
        if (!String(item.key || '').trim() || !String(item.name || '').trim()) return `${labelOf(key)}的标识与名称不能为空`
        if (!Number.isFinite(Number(item.value)) || Number(item.value) < 0) return `${labelOf(key)}的奖励数值不合法`
        if (item.type === 'item' && !String(item.itemKey || '').trim()) return `${labelOf(key)}的道具奖励必须填写道具标识`
      }
    }
    if (payload.critChance < 0 || payload.critChance > 1) return '暴击概率必须在 0-1 之间'
    for (const [key, value] of Object.entries(payload.feedPrices || {})) {
      if (!Number.isFinite(Number(value)) || Number(value) < 0) return `${itemLabel(key)}价格不合法`
    }
  }
  if (group.value === 'travel') {
    if (!Array.isArray(payload.destinations) || !payload.destinations.length) return '目的地列表不能为空'
    const destinationKeys = new Set<string>()
    for (const item of payload.destinations) {
      const key = String(item.key || '').trim()
      if (!key || !String(item.name || '').trim()) return '目的地标识与名称不能为空'
      if (destinationKeys.has(key)) return `目的地标识 ${key} 重复`
      destinationKeys.add(key)
    }
    if (!Array.isArray(payload.durations) || payload.durations.length !== 4) return '出游必须配置四档时长'
    for (const item of payload.durations) {
      if (!String(item.key || '').trim() || !String(item.name || '').trim()) return '出游档位标识与名称不能为空'
      if (!Number.isFinite(Number(item.minutes)) || Number(item.minutes) <= 0) return '出游时长必须大于 0'
      for (const field of ['stamina', 'coinBase', 'growth']) {
        if (!Number.isFinite(Number(item[field])) || Number(item[field]) < 0) return '出游体力、金币与成长值不能为负数'
      }
      if (!Number.isFinite(Number(item.itemProb)) || Number(item.itemProb) < 0 || Number(item.itemProb) > 1) {
        return '道具掉落率必须在 0-1 之间'
      }
    }
  }
  if (group.value === 'gomoku') {
    if (!Array.isArray(payload.bets) || !payload.bets.length || payload.bets.some((value: unknown) => {
      const number = Number(value)
      return !Number.isFinite(number) || !Number.isInteger(number) || number <= 0
    })) return '押注档位必须为正整数数组'
    if (!Number.isFinite(Number(payload.winRate)) || Number(payload.winRate) <= 0 || Number(payload.winRate) > 1) {
      return '胜者结算比例必须在 0-1 之间'
    }
  }
  return ''
}

async function save() {
  let payload: Record<string, any>
  try {
    payload = buildPayload()
    const error = validatePayload(payload)
    if (error) throw new Error(error)
  } catch (err) {
    ElMessage.error((err as Error).message)
    return
  }
  try {
    await ElMessageBox.confirm(
      '保存后将立即影响线上规则，已完成的抽取与结算不会按新配置回溯。确认保存吗？',
      `保存${pageTitle.value}`,
      { type: 'warning', confirmButtonText: '确认保存', cancelButtonText: '取消' }
    )
  } catch {
    return
  }
  saving.value = true
  try {
    await updatePetConfig(group.value, payload)
    ElMessage.success('保存成功')
    await load()
  } catch (err) {
    ElMessage.error((err as Error).message || '保存失败')
  } finally {
    saving.value = false
  }
}

/* ---------- 皮肤 ---------- */
const skins = ref<Array<PetSkinRow & { statusBool: boolean }>>([])
const skinVisible = ref(false)
const skinSaving = ref(false)
const skinForm = ref<(PetSkinRow & { statusBool: boolean }) | null>(null)

function openSkin(row: PetSkinRow & { statusBool: boolean }) {
  skinForm.value = { ...row }
  skinVisible.value = true
}

async function saveSkin() {
  if (!skinForm.value) return
  const form = skinForm.value
  if (!form.name.trim()) {
    ElMessage.error('皮肤名称不能为空')
    return
  }
  if (!Number.isFinite(Number(form.unlockValue)) || Number(form.unlockValue) < 0) {
    ElMessage.error('解锁值必须为不小于 0 的有效数字')
    return
  }
  try {
    await ElMessageBox.confirm('皮肤配置保存后立即生效，确认保存吗？', '保存皮肤配置', {
      type: 'warning',
      confirmButtonText: '确认保存',
      cancelButtonText: '取消'
    })
  } catch {
    return
  }
  skinSaving.value = true
  try {
    const { skinKey, name, unlockValue, copywriting, statusBool, sort } = form
    await updatePetSkin(skinKey, { name: name.trim(), unlockValue, copywriting, sort, status: statusBool ? 1 : 0 })
    ElMessage.success('已保存')
    skinVisible.value = false
    await load()
  } catch (err) {
    ElMessage.error((err as Error).message)
  } finally {
    skinSaving.value = false
  }
}

watch(() => route.fullPath, load, { immediate: true })
</script>

<style scoped>
.pet-card {
  margin-top: 16px;
}
.config-array {
  width: min(100%, 1080px);
}
.probability-tip {
  margin-bottom: 8px;
  color: var(--el-color-success);
  font-size: 13px;
}
.probability-tip.is-error {
  color: var(--el-color-danger);
}
.map-fields {
  display: flex;
  flex-wrap: wrap;
  gap: 12px 24px;
}
.map-field {
  display: flex;
  align-items: center;
  gap: 10px;
}
</style>

<template>
  <div class="manage-page">
    <page-hero :title="pageTitle" :desc="pageDesc">
      <template #side>
        <span class="page-hero__pill">{{ isSkin ? skins.length + ' 款皮肤' : '配置分组：' + pageTitle }}</span>
        <el-button v-if="isSkin" type="primary" @click="load">刷新</el-button>
        <template v-else-if="editing">
          <el-button @click="cancelEdit">取消</el-button>
          <el-button type="primary" :loading="saving" @click="save">保存配置</el-button>
        </template>
        <el-button v-else type="primary" @click="startEdit">编辑</el-button>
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
        <el-form
          label-width="200px"
          label-position="left"
          :class="{ 'compact-form': group === 'economy' }"
        >
          <el-form-item
            v-for="key in fieldKeys"
            :key="key"
            :label="labelOf(key)"
            :label-position="isCompactField(key) ? 'top' : undefined"
            :class="{ 'compact-item': isCompactField(key) }"
          >
            <el-switch v-if="typeof config[key] === 'boolean'" v-model="config[key]" :disabled="readonly" />
            <el-input-number
              v-else-if="typeof config[key] === 'number'"
              v-model="config[key]"
              :min="0"
              :max="numberMax(key)"
              :step="numberStep(key)"
              :disabled="readonly || (group === 'base' && key === 'maxLevel')"
            />
            <div v-else-if="group === 'economy' && key === 'airdropMode'" class="airdrop-mode">
              <el-radio-group v-model="config[key]" :disabled="readonly">
                <el-radio-button value="pool">奖池中随机发放（当天发完即止）</el-radio-button>
                <el-radio-button value="fixed">指定投放固定奖励</el-radio-button>
              </el-radio-group>
              <div class="field-tip">
                {{
                  config[key] === 'fixed'
                    ? '每日空投按指定奖励发放，每人每日一次。'
                    : '每日空投从奖池按概率随机抽取，各奖励按每日数量限量，发完即止。'
                }}
              </div>
            </div>
            <el-input
              v-else-if="typeof config[key] === 'string'"
              v-model="config[key]"
              :disabled="readonly"
              style="max-width: 420px"
            />
            <div
              v-else-if="group === 'economy' && key === 'airdropFixed' && config.airdropFixed"
              class="fixed-reward"
              :class="{ 'is-disabled': config.airdropMode !== 'fixed' }"
            >
              <el-select
                v-model="config.airdropFixed.type"
                style="width: 140px"
                :disabled="readonly || config.airdropMode !== 'fixed'"
              >
                <el-option label="金币" value="coin" />
                <el-option label="道具" value="item" />
                <el-option label="兑换券" value="voucher" />
              </el-select>
              <el-select
                v-if="config.airdropFixed.type === 'item'"
                v-model="config.airdropFixed.itemKey"
                style="width: 140px"
                :disabled="readonly || config.airdropMode !== 'fixed'"
              >
                <el-option
                  v-for="(label, itemKey) in itemLabels"
                  :key="itemKey"
                  :label="label"
                  :value="itemKey"
                />
              </el-select>
              <el-input-number
                v-model="config.airdropFixed.value"
                :min="1"
                :step="1"
                :disabled="readonly || config.airdropMode !== 'fixed'"
              />
              <span class="field-tip">发放奖励：{{ fixedRewardName }}</span>
            </div>
            <div v-else-if="group === 'gomoku' && key === 'botTiers'" class="bot-tier-config">
              <div class="field-tip" style="margin-bottom: 8px;">
                固定三档，分别对应简单 / 中等 / 困难难度；机器人对局胜利可得押注双倍奖励，失败或中途退出不返还押注，和棋退还押注。
              </div>
              <div class="bot-tier-list">
                <div v-for="(tier, index) in config.botTiers || []" :key="index" class="bot-tier-item">
                  <span class="bet-index">第 {{ index + 1 }} 档</span>
                  <el-input-number
                    v-model="tier.bet"
                    :min="1"
                    :step="1"
                    :precision="0"
                    :disabled="readonly"
                    controls-position="right"
                    style="flex: 1 1 110px; width: auto; min-width: 96px"
                  />
                  <el-select v-model="tier.difficulty" :disabled="readonly" style="width: 112px; flex: none">
                    <el-option label="简单" value="easy" />
                    <el-option label="中等" value="medium" />
                    <el-option label="困难" value="hard" />
                  </el-select>
                </div>
              </div>
            </div>
            <div v-else-if="isObjectArrayField(key)" class="config-array">
              <div
                v-if="isPrizeField(key)"
                class="probability-tip"
                :class="{ 'is-error': isPrizeProbabilityRequired(key) && !probabilityValid(key) }"
              >
                <template v-if="isPrizeProbabilityRequired(key)">
                  概率合计：{{ probabilityTotal(key) }}%（必须为 100%）
                </template>
                <template v-else>当前为固定奖励模式，奖池暂不参与发放与概率校验</template>
              </div>
              <div v-if="isPrizeField(key)" class="array-toolbar">
                <el-button v-if="!readonly" size="small" type="primary" plain @click="addPrize(key)">
                  新增奖励
                </el-button>
                <span class="field-tip">共 {{ (config[key] || []).length }} 条</span>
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
                      :disabled="readonly"
                      controls-position="right"
                      style="width: 100%"
                    />
                    <el-select
                      v-else-if="column.field === 'type'"
                      v-model="row[column.field]"
                      :disabled="readonly"
                      style="width: 100%"
                    >
                      <el-option label="金币" value="coin" />
                      <el-option label="道具" value="item" />
                      <el-option label="成长" value="growth" />
                    </el-select>
                    <el-select
                      v-else-if="column.field === 'difficulty'"
                      v-model="row[column.field]"
                      :disabled="readonly"
                      style="width: 100%"
                    >
                      <el-option label="简单" value="easy" />
                      <el-option label="中等" value="medium" />
                      <el-option label="困难" value="hard" />
                    </el-select>
                    <el-input
                      v-else
                      v-model="row[column.field]"
                      :disabled="readonly || (key === 'durations' && column.field === 'key')"
                    />
                  </template>
                </el-table-column>
                <el-table-column v-if="isPrizeField(key) && !readonly" label="操作" width="80" fixed="right">
                  <template #default="{ $index }">
                    <el-button link type="danger" @click="removePrize(key, $index)">删除</el-button>
                  </template>
                </el-table-column>
              </el-table>
            </div>
            <div v-else-if="isObjectMapField(key)" class="map-fields">
              <div v-for="itemKey in Object.keys(config[key] || {})" :key="itemKey" class="map-field">
                <span>{{ itemLabel(itemKey) }}</span>
                <el-input-number v-model="config[key][itemKey]" :min="0" :step="1" :disabled="readonly" />
              </div>
            </div>
            <div v-else-if="isBetField(key)" class="bet-config">
              <div class="array-toolbar">
                <el-button
                  v-if="!readonly"
                  size="small"
                  type="primary"
                  plain
                  :disabled="(config[key] || []).length >= 10"
                  @click="addBet"
                >
                  新增档位
                </el-button>
                <span class="field-tip">
                  共 {{ (config[key] || []).length }} 档（需配置 1-10 档，金额不小于 0）
                </span>
              </div>
              <div v-if="(config[key] || []).length" class="bet-list">
                <div v-for="(_, index) in config[key]" :key="index" class="bet-item">
                  <span class="bet-index">第 {{ index + 1 }} 档</span>
                  <el-input-number
                    v-model="config[key][index]"
                    :min="0"
                    :step="1"
                    :precision="0"
                    :disabled="readonly"
                    controls-position="right"
                    style="width: 180px"
                  />
                  <el-button
                    v-if="!readonly"
                    link
                    type="danger"
                    :disabled="(config[key] || []).length <= 1"
                    @click="removeBet(index)"
                  >
                    删除
                  </el-button>
                </div>
              </div>
              <div v-else class="field-tip">暂无押注档位，请至少新增 1 档</div>
            </div>
            <el-input
              v-else
              v-model="drafts[key]"
              type="textarea"
              :rows="5"
              :disabled="readonly"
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
import { computed, defineAsyncComponent, reactive, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import {
  getPetConfig,
  getPetItems,
  getPetSkins,
  updatePetConfig,
  updatePetSkin
} from '@/api/pet'
import type { PetSkinRow } from '@/types/pet'

const PageHero = defineAsyncComponent(() => import('@/components/base/PageHero/index.vue'))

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
    gomoku: '押注档位、机器人三档难度、每日局数、步时与结算比例',
    skin: '八款皮肤的名称、解锁阈值、文案与上下架',
    switch: '各功能模块的总开关'
  }
  return map[group.value] || '星旅萌宠运营配置'
})

const loading = ref(false)
const saving = ref(false)
const editing = ref(false)
const readonly = computed(() => !editing.value)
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
    { field: 'prob', label: '概率（%）', numeric: true, width: 110 },
    { field: 'stock', label: '每日数量（0不限）', numeric: true, width: 140 },
    { field: 'itemKey', label: '道具标识', width: 110 }
  ],
  botTiers: [
    { field: 'bet', label: '押注金额', numeric: true, width: 180 },
    { field: 'difficulty', label: '难度', width: 180 }
  ]
}
const itemLabels = ref<Record<string, string>>({
  cat_food: '小鱼干',
  can: '肉罐头',
  fish: '风干鱼',
  cat_kibble: '猫粮',
  dog_kibble: '狗粮',
  bone: '骨头'
})

async function loadItemLabels() {
  try {
    const res = await getPetItems()
    const labels: Record<string, string> = {}
    for (const item of res.list || []) labels[item.itemKey] = item.name
    if (Object.keys(labels).length) itemLabels.value = labels
  } catch {
    /* 道具名称加载失败时沿用内置标签 */
  }
}

const fixedRewardName = computed(() => {
  const fixed = config.value.airdropFixed
  if (!fixed || typeof fixed !== 'object') return ''
  const value = Math.max(0, Math.floor(Number(fixed.value) || 0))
  if (fixed.type === 'voucher') return `兑换券 ×${value}`
  if (fixed.type === 'item') return `${itemLabels.value[fixed.itemKey] || '未选择道具'} ×${value}`
  return `${value} 金币`
})

function isObjectArrayField(key: string) {
  return Object.prototype.hasOwnProperty.call(ARRAY_SCHEMAS, key)
}

function isObjectMapField(key: string) {
  return key === 'feedPrices'
}

function isBetField(key: string) {
  return group.value === 'gomoku' && key === 'bets'
}

function addBet() {
  if (!Array.isArray(config.value.bets)) config.value.bets = []
  const list = config.value.bets
  if (list.length >= 10) return
  const last = list.length ? Number(list[list.length - 1]) : 0
  list.push(Number.isFinite(last) ? last + 10 : 10)
}

function removeBet(index: number) {
  const list = config.value.bets
  if (!Array.isArray(list) || list.length <= 1) return
  list.splice(index, 1)
}

function isPrizeField(key: string) {
  return key === 'lotteryPrizes' || key === 'airdropPrizes'
}

function isPrizeProbabilityRequired(key: string) {
  if (key === 'airdropPrizes') return config.value.airdropMode !== 'fixed'
  return true
}

function uniquePrizeKey(key: string) {
  const list = Array.isArray(config.value[key]) ? config.value[key] : []
  const exists = new Set(list.map((item: any) => String(item?.key || '')))
  let index = 1
  while (exists.has(`prize_${index}`)) index += 1
  return `prize_${index}`
}

function addPrize(key: string) {
  if (!Array.isArray(config.value[key])) config.value[key] = []
  const item: Record<string, any> = {
    key: uniquePrizeKey(key),
    name: '新奖励',
    type: 'coin',
    value: 10,
    prob: 10
  }
  if (key === 'lotteryPrizes') item.pityValue = 10
  if (key === 'airdropPrizes') item.stock = 10
  config.value[key].push(item)
}

async function removePrize(key: string, index: number) {
  const list = config.value[key]
  if (!Array.isArray(list)) return
  const row = list[index]
  if (!row) return
  try {
    await ElMessageBox.confirm(
      `确认删除奖励「${row.name || row.key || ''}」吗？保存配置后生效。`,
      '删除奖励',
      { type: 'warning', confirmButtonText: '确认删除', cancelButtonText: '取消' }
    )
  } catch {
    return
  }
  list.splice(index, 1)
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
  return itemLabels.value[key] || key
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
  airdropMode: '空投发放方式',
  airdropFixed: '空投固定奖励',
  airdropPrizes: '空投奖池',
  bets: '押注档位',
  botTiers: '机器人对战档位',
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

function isCompactField(key: string) {
  if (group.value !== 'economy' || key === 'airdropMode') return false
  const value = config.value[key]
  return typeof value === 'boolean' || typeof value === 'number' || typeof value === 'string'
}

function startEdit() {
  editing.value = true
}

function cancelEdit() {
  load()
}

async function load() {
  loading.value = true
  try {
    if (isSkin.value) {
      const res = await getPetSkins()
      skins.value = (res.list || []).map(s => ({ ...s, statusBool: s.status === 1 })) as any
      return
    }
    if (group.value === 'economy') await loadItemLabels()
    const res = await getPetConfig(group.value)
    const data = (res.config && res.config[group.value]) || {}
    config.value = { ...data }
    if (group.value === 'gomoku') {
      // 机器人三档固定为 3 行，兼容旧数据缺失或结构异常
      const defaults = [
        { bet: 100, difficulty: 'easy' },
        { bet: 1000, difficulty: 'medium' },
        { bet: 2000, difficulty: 'hard' }
      ]
      const source = Array.isArray(config.value.botTiers) ? config.value.botTiers : []
      config.value.botTiers = defaults.map((fallback, index) => {
        const raw = source[index] && typeof source[index] === 'object' ? source[index] : {}
        return {
          bet: Number(raw.bet) > 0 ? Number(raw.bet) : fallback.bet,
          difficulty: ['easy', 'medium', 'hard'].includes(raw.difficulty)
            ? raw.difficulty
            : fallback.difficulty
        }
      })
    }
    Object.keys(drafts).forEach(k => delete drafts[k])
    Object.keys(data).forEach((key) => {
      const val = (data as any)[key]
      if (isBetField(key)) {
        config.value.bets = Array.isArray(val) ? val.map((item: unknown) => Number(item)) : []
        return
      }
      if (
        val !== null &&
        typeof val === 'object' &&
        !isObjectArrayField(key) &&
        !isObjectMapField(key) &&
        key !== 'airdropFixed'
      ) {
        drafts[key] = JSON.stringify(val, null, 2)
      }
    })
  } catch (err) {
    ElMessage.error((err as Error).message)
  } finally {
    loading.value = false
    editing.value = false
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
    const airdropMode = payload.airdropMode === 'fixed' ? 'fixed' : 'pool'
    if (payload.airdropMode !== undefined && !['pool', 'fixed'].includes(String(payload.airdropMode))) {
      return '空投发放方式不合法'
    }
    const pools = [
      { key: 'lotteryPrizes', label: '抽奖奖池', required: true },
      { key: 'airdropPrizes', label: '空投奖池', required: airdropMode !== 'fixed' }
    ]
    for (const { key, label, required } of pools) {
      const list = payload[key]
      if (list === undefined || !Array.isArray(list)) {
        if (required) return `${label}格式不正确`
        continue
      }
      if (!list.length) {
        if (required) return `${label}不能为空`
        continue
      }
      const keys = new Set<string>()
      let total = 0
      for (const item of list) {
        const prizeKey = String(item?.key || '').trim()
        if (!prizeKey) return `${label}的标识不能为空`
        if (keys.has(prizeKey)) return `${label}的标识 ${prizeKey} 重复`
        keys.add(prizeKey)
        if (!String(item.name || '').trim()) return `${label}的名称不能为空`
        if (!['coin', 'item', 'growth'].includes(String(item.type || ''))) {
          return `${label}的奖励类型不合法`
        }
        const num = Number(item.value)
        if (!Number.isFinite(num) || !Number.isInteger(num) || num < 0) {
          return `${label}的奖励数值必须为非负整数`
        }
        if (item.type === 'item' && !String(item.itemKey || '').trim()) {
          return `${label}的道具奖励必须填写道具标识`
        }
        if (key === 'airdropPrizes' && item.stock !== undefined && item.stock !== null && item.stock !== '') {
          const stock = Number(item.stock)
          if (!Number.isFinite(stock) || !Number.isInteger(stock) || stock < 0) {
            return '空投奖池的每日数量必须为非负整数（0 表示不限量）'
          }
        }
        if (required) {
          const prob = Number(item.prob)
          if (!Number.isFinite(prob) || prob <= 0 || prob > 100) {
            return `${label}的单项概率须在 0-100 之间`
          }
          total += prob
        }
      }
      if (required && Math.abs(total - 100) > 0.000001) {
        return `${label}的概率合计必须为 100%，当前为 ${Number(total.toFixed(6))}%`
      }
    }
    if (airdropMode === 'fixed') {
      const fixed = payload.airdropFixed || {}
      if (!['coin', 'item', 'voucher'].includes(String(fixed.type || ''))) {
        return '请选择空投固定奖励类型'
      }
      const amount = Number(fixed.value)
      if (!Number.isFinite(amount) || !Number.isInteger(amount) || amount <= 0) {
        return '空投固定奖励数量必须为正整数'
      }
      if (fixed.type === 'item' && !itemLabels.value[String(fixed.itemKey || '')]) {
        return '请选择空投固定奖励道具'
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
    const bets = payload.bets
    if (!Array.isArray(bets) || bets.length < 1 || bets.length > 10) {
      return '押注档位需配置 1-10 档'
    }
    for (const value of bets) {
      if (value === null || value === undefined || value === '') {
        return '押注档位金额不能为空'
      }
      const number = Number(value)
      if (!Number.isFinite(number) || !Number.isInteger(number) || number < 0) {
        return '押注档位金额必须为不小于 0 的整数'
      }
    }
    if (!Number.isFinite(Number(payload.winRate)) || Number(payload.winRate) <= 0 || Number(payload.winRate) > 1) {
      return '胜者结算比例必须在 0-1 之间'
    }
    const botTiers = payload.botTiers
    if (!Array.isArray(botTiers) || botTiers.length !== 3) {
      return '机器人档位必须配置 3 档（简单/中等/困难）'
    }
    const difficulties = new Set<string>()
    for (const tier of botTiers) {
      const bet = Number(tier?.bet)
      if (!Number.isFinite(bet) || !Number.isInteger(bet) || bet <= 0) {
        return '机器人档位押注金额必须为正整数'
      }
      const difficulty = String(tier?.difficulty || '')
      if (!['easy', 'medium', 'hard'].includes(difficulty)) {
        return '机器人档位难度必须为简单/中等/困难'
      }
      if (difficulties.has(difficulty)) return '机器人档位难度不能重复'
      difficulties.add(difficulty)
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
.compact-form {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
  column-gap: 32px;
}
.compact-form :deep(.el-form-item) {
  grid-column: 1 / -1;
}
.compact-form :deep(.el-form-item.compact-item) {
  grid-column: auto;
  margin-bottom: 14px;
}
.compact-form :deep(.compact-item .el-input-number),
.compact-form :deep(.compact-item .el-input) {
  width: 100%;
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
.array-toolbar {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 8px;
}
.field-tip {
  color: var(--el-text-color-secondary);
  font-size: 13px;
}
.airdrop-mode {
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.fixed-reward {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px;
}
.fixed-reward.is-disabled {
  opacity: 0.65;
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
.bet-config {
  width: min(100%, 1080px);
}
.bot-tier-config {
  width: 100%;
}
.bot-tier-list {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 12px 24px;
  width: 100%;
}
.bot-tier-item {
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
}
@media (max-width: 1080px) {
  .bot-tier-list {
    grid-template-columns: 1fr;
  }
}
.bet-list {
  display: flex;
  flex-wrap: wrap;
  gap: 12px 24px;
}
.bet-item {
  display: flex;
  align-items: center;
  gap: 10px;
}
.bet-index {
  color: var(--el-text-color-secondary);
  font-size: 13px;
  white-space: nowrap;
}
</style>

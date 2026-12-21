<template>
  <div class="manage-page">
    <page-hero title="萌宠数据统计" desc="宠物规模、互动、金币产出消耗与星光兑换的按日趋势">
      <template #side>
        <el-date-picker
          v-model="range"
          type="daterange"
          value-format="YYYY-MM-DD"
          start-placeholder="开始日期"
          end-placeholder="结束日期"
          style="width: 260px; margin-right: 12px"
        />
        <el-button type="primary" :loading="loading" @click="load">查询</el-button>
      </template>
    </page-hero>

    <div class="pet-metrics" v-loading="loading">
      <div class="pet-metric">
        <div class="pet-metric__k">宠物总数</div>
        <div class="pet-metric__v">{{ summary.petTotal }}</div>
      </div>
      <div class="pet-metric">
        <div class="pet-metric__k">DAU-Pet（按日累计）</div>
        <div class="pet-metric__v">{{ summary.petUsers }}</div>
      </div>
      <div class="pet-metric">
        <div class="pet-metric__k">新增领养</div>
        <div class="pet-metric__v">{{ summary.newAdoptions }}</div>
      </div>
      <div class="pet-metric">
        <div class="pet-metric__k">互动次数</div>
        <div class="pet-metric__v">{{ summary.interactions }}</div>
      </div>
      <div class="pet-metric">
        <div class="pet-metric__k">当前结伴</div>
        <div class="pet-metric__v">{{ summary.bondPairs }} 对</div>
      </div>
      <div class="pet-metric">
        <div class="pet-metric__k">金币流通</div>
        <div class="pet-metric__v">{{ summary.coinCirculation }}</div>
      </div>
      <div class="pet-metric">
        <div class="pet-metric__k">金币产出</div>
        <div class="pet-metric__v">{{ summary.coinProduce }}</div>
      </div>
      <div class="pet-metric">
        <div class="pet-metric__k">金币消耗</div>
        <div class="pet-metric__v">{{ summary.coinConsume }}</div>
      </div>
      <div class="pet-metric">
        <div class="pet-metric__k">星光实际消耗</div>
        <div class="pet-metric__v">{{ summary.starConsumed }}</div>
      </div>
      <div class="pet-metric">
        <div class="pet-metric__k">星光兑换</div>
        <div class="pet-metric__v">{{ summary.starExchange }} 笔</div>
      </div>
      <div class="pet-metric">
        <div class="pet-metric__k">兑换金币</div>
        <div class="pet-metric__v">{{ summary.coinFromStar }}</div>
      </div>
      <div class="pet-metric">
        <div class="pet-metric__k">五子棋对局</div>
        <div class="pet-metric__v">{{ summary.gomokuMatches }}</div>
      </div>
      <div class="pet-metric">
        <div class="pet-metric__k">皮肤解锁</div>
        <div class="pet-metric__v">{{ summary.skinUnlocks }}</div>
      </div>
    </div>

    <el-table v-loading="loading" :data="list" border stripe>
      <el-table-column label="日期" min-width="130">
        <template #default="{ row }">{{ formatDate(row.date) }}</template>
      </el-table-column>
      <el-table-column prop="petUsers" label="DAU-Pet" width="110" />
      <el-table-column prop="newAdoptions" label="新增领养" width="100" />
      <el-table-column prop="interactions" label="互动" width="100" />
      <el-table-column prop="coinProduce" label="金币产出" width="110" />
      <el-table-column prop="coinConsume" label="金币消耗" width="110" />
      <el-table-column prop="starConsumed" label="星光消耗" width="110" />
      <el-table-column prop="starExchange" label="兑换笔数" width="100" />
      <el-table-column prop="coinFromStar" label="兑换金币" width="110" />
      <el-table-column prop="gomokuMatches" label="五子棋" width="100" />
      <el-table-column prop="skinUnlocks" label="皮肤解锁" width="100" />
    </el-table>
    <el-empty v-if="!loading && !list.length" description="该时间段暂无统计数据，可先执行 seed 或等定时任务写入" />

    <el-card shadow="never" class="skin-stats">
      <template #header>皮肤解锁明细（所选区间）</template>
      <el-table v-loading="loading" :data="skinStats" border stripe>
        <el-table-column prop="name" label="皮肤名称" min-width="160" />
        <el-table-column prop="skinKey" label="皮肤标识" min-width="180" />
        <el-table-column prop="unlockCount" label="解锁次数" width="140" />
      </el-table>
    </el-card>
  </div>
</template>

<script setup lang="ts">
import { defineAsyncComponent, onMounted, ref } from 'vue'
import { ElMessage } from 'element-plus'
import { getPetStats } from '@/api/pet'
import type { PetDailyStatRow, PetStatsResult } from '@/types/pet'

const PageHero = defineAsyncComponent(() => import('@/components/base/PageHero/index.vue'))

function fmt(d: Date) {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

const end = new Date()
const start = new Date(Date.now() - 6 * 86400000)
const range = ref<[string, string]>([fmt(start), fmt(end)])
const loading = ref(false)
const list = ref<PetDailyStatRow[]>([])
const skinStats = ref<PetStatsResult['skins']>([])
const summary = ref<PetStatsResult['summary']>({
  petTotal: 0,
  petUsers: 0,
  newAdoptions: 0,
  interactions: 0,
  bondPairs: 0,
  coinCirculation: 0,
  coinProduce: 0,
  coinConsume: 0,
  starConsumed: 0,
  starExchange: 0,
  coinFromStar: 0,
  gomokuMatches: 0,
  skinUnlocks: 0,
  event24h: 0
})

function formatDate(value: string) {
  return String(value || '').slice(0, 10)
}

async function load() {
  loading.value = true
  try {
    const res = await getPetStats({
      start: range.value?.[0],
      end: range.value?.[1]
    })
    list.value = res.list || []
    skinStats.value = res.skins || []
    summary.value = { ...summary.value, ...res.summary }
  } catch (err) {
    ElMessage.error((err as Error).message)
  } finally {
    loading.value = false
  }
}

onMounted(load)
</script>

<style scoped>
.pet-metrics {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 12px;
  margin: 16px 0 20px;
}
.pet-metric {
  padding: 16px 18px;
  border-radius: 10px;
  background: var(--el-fill-color-lighter);
  border: 1px solid var(--el-border-color-lighter);
}
.pet-metric__k {
  font-size: 13px;
  color: var(--el-text-color-secondary);
}
.pet-metric__v {
  margin-top: 6px;
  font-size: 24px;
  font-weight: 700;
}
.skin-stats {
  margin-top: 20px;
}
</style>

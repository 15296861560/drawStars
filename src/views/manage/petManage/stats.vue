<template>
  <div class="manage-page">
    <page-hero
      title="萌宠数据统计"
      desc="宠物规模、互动、金币产出消耗与星光兑换的按日趋势"
    >
      <template #side>
        <el-date-picker
          v-model="range"
          type="daterange"
          value-format="YYYY-MM-DD"
          start-placeholder="开始日期"
          end-placeholder="结束日期"
          style="width: 260px; margin-right: 12px"
        />
        <el-button type="primary" :loading="loading" @click="load"
          >查询</el-button
        >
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

    <div v-loading="loading" class="pet-charts">
      <template v-if="list.length">
        <div class="pet-chart-card">
          <div class="pet-chart-card__head">活跃与互动趋势</div>
          <BasicEchart
            echart-id="pet-stats-activity"
            :chart-data="activityOption"
            class="pet-echart"
          />
        </div>

        <div class="pet-chart-row">
          <div class="pet-chart-card">
            <div class="pet-chart-card__head">金币产出与消耗</div>
            <BasicEchart
              echart-id="pet-stats-coin"
              :chart-data="coinOption"
              class="pet-echart"
            />
          </div>
          <div class="pet-chart-card">
            <div class="pet-chart-card__head">星光消耗与兑换</div>
            <BasicEchart
              echart-id="pet-stats-star"
              :chart-data="starOption"
              class="pet-echart"
            />
          </div>
        </div>
      </template>
      <el-empty
        v-else-if="!loading"
        description="该时间段暂无统计数据，可先执行 seed 或等定时任务写入"
      />
    </div>

    <div class="pet-chart-card skin-stats" v-loading="loading">
      <div class="pet-chart-card__head">皮肤解锁明细（所选区间）</div>
      <BasicEchart
        v-if="skinStats.length"
        echart-id="pet-stats-skin"
        :chart-data="skinOption"
        class="pet-echart pet-echart--skin"
      />
      <el-empty
        v-else-if="!loading"
        description="所选区间暂无皮肤解锁数据"
        :image-size="80"
      />
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, defineAsyncComponent, onMounted, ref } from 'vue'
import { ElMessage } from 'element-plus'
import { getPetStats } from '@/api/pet'
import type { PetDailyStatRow, PetStatsResult } from '@/types/pet'
import BasicEchart from '@/components/echarts/BasicEchart.vue'

const PageHero = defineAsyncComponent(
  () => import('@/components/base/PageHero/index.vue')
)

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

const dateLabels = computed(() =>
  list.value.map(row => formatDate(row.date).slice(5).replace('-', '/'))
)

const activityOption = computed(() => {
  const rows = list.value
  const series = [
    { name: 'DAU-Pet', key: 'petUsers' },
    { name: '新增领养', key: 'newAdoptions' },
    { name: '互动', key: 'interactions' },
    { name: '五子棋', key: 'gomokuMatches' },
    { name: '皮肤解锁', key: 'skinUnlocks' }
  ].map(s => ({
    name: s.name,
    type: 'line',
    smooth: true,
    symbolSize: 6,
    data: rows.map(row => Number(row[s.key as keyof PetDailyStatRow] || 0))
  }))
  return {
    tooltip: { trigger: 'axis' },
    legend: { top: 0, icon: 'circle', itemWidth: 8, itemHeight: 8 },
    grid: { left: 44, right: 20, top: 40, bottom: 28 },
    xAxis: { type: 'category', data: dateLabels.value, boundaryGap: false },
    yAxis: { type: 'value', minInterval: 1 },
    series
  }
})

const coinOption = computed(() => {
  const rows = list.value
  return {
    tooltip: { trigger: 'axis' },
    legend: { top: 0, icon: 'circle', itemWidth: 8, itemHeight: 8 },
    grid: { left: 52, right: 20, top: 40, bottom: 28 },
    xAxis: { type: 'category', data: dateLabels.value },
    yAxis: { type: 'value' },
    series: [
      {
        name: '金币产出',
        type: 'bar',
        barMaxWidth: 24,
        data: rows.map(row => Number(row.coinProduce || 0))
      },
      {
        name: '金币消耗',
        type: 'bar',
        barMaxWidth: 24,
        data: rows.map(row => Number(row.coinConsume || 0))
      }
    ]
  }
})

const starOption = computed(() => {
  const rows = list.value
  return {
    tooltip: { trigger: 'axis' },
    legend: { top: 0, icon: 'circle', itemWidth: 8, itemHeight: 8 },
    grid: { left: 52, right: 52, top: 40, bottom: 28 },
    xAxis: { type: 'category', data: dateLabels.value },
    yAxis: [
      { type: 'value', name: '数量' },
      {
        type: 'value',
        name: '笔数',
        minInterval: 1,
        splitLine: { show: false }
      }
    ],
    series: [
      {
        name: '星光消耗',
        type: 'bar',
        barMaxWidth: 24,
        data: rows.map(row => Number(row.starConsumed || 0))
      },
      {
        name: '兑换金币',
        type: 'bar',
        barMaxWidth: 24,
        data: rows.map(row => Number(row.coinFromStar || 0))
      },
      {
        name: '兑换笔数',
        type: 'line',
        yAxisIndex: 1,
        smooth: true,
        symbolSize: 6,
        data: rows.map(row => Number(row.starExchange || 0))
      }
    ]
  }
})

const skinOption = computed(() => {
  const rows = [...skinStats.value].sort(
    (a, b) => Number(a.unlockCount || 0) - Number(b.unlockCount || 0)
  )
  return {
    tooltip: {
      trigger: 'axis',
      axisPointer: { type: 'shadow' },
      formatter: (params: Array<{ dataIndex: number; value: number }>) => {
        const item = rows[params[0]?.dataIndex]
        if (!item) return ''
        return `${item.name}<br/>皮肤标识：${item.skinKey}<br/>解锁次数：${params[0].value}`
      }
    },
    grid: { left: 120, right: 40, top: 16, bottom: 28 },
    xAxis: { type: 'value', minInterval: 1 },
    yAxis: {
      type: 'category',
      data: rows.map(row => row.name),
      axisLabel: { fontSize: 12 }
    },
    series: [
      {
        name: '解锁次数',
        type: 'bar',
        barMaxWidth: 22,
        data: rows.map(row => Number(row.unlockCount || 0)),
        label: { show: true, position: 'right' }
      }
    ]
  }
})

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
.pet-charts {
  min-height: 120px;
}
.pet-chart-row {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
  margin-top: 12px;
}
.pet-chart-card {
  padding: 12px;
  border-radius: 10px;
  background: var(--fill-color-2, var(--el-fill-color-lighter));
  border: 1px solid var(--el-border-color-lighter);
}
.pet-chart-card__head {
  margin-bottom: 8px;
  font-size: 13px;
  font-weight: 600;
  color: var(--el-text-color-primary);
}
.pet-echart {
  height: 320px;
}
.pet-echart--skin {
  height: 300px;
}
.skin-stats {
  margin-top: 12px;
}
@media (max-width: 1100px) {
  .pet-chart-row {
    grid-template-columns: 1fr;
  }
}
</style>

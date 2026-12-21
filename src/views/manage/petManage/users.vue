<template>
  <div class="manage-page">
    <page-hero title="萌宠用户查询" desc="按昵称 / 宠物名检索，查看宠物档案、钱包、背包、结伴、对局与流水">
      <template #side>
        <span class="page-hero__pill">共 {{ total }} 位</span>
        <el-button type="primary" :loading="loading" @click="query">刷新</el-button>
      </template>
    </page-hero>

    <filter-bar :searching="loading" @search="query" @reset="reset">
      <el-input
        v-model="keyword"
        placeholder="昵称 / 宠物名"
        clearable
        style="width: 240px"
        @keyup.enter="query"
        @clear="query"
      />
    </filter-bar>

    <el-table v-loading="loading" :data="list" border stripe>
      <el-table-column prop="userId" label="用户 ID" width="110" />
      <el-table-column prop="userName" label="昵称" width="140" />
      <el-table-column prop="petName" label="宠物名" width="130" />
      <el-table-column label="物种" width="80">
        <template #default="{ row }">{{ row.species === 'dog' ? '小狗' : '小猫' }}</template>
      </el-table-column>
      <el-table-column prop="level" label="等级" width="80" />
      <el-table-column prop="growth" label="成长" width="80" />
      <el-table-column prop="stamina" label="体力" width="80" />
      <el-table-column prop="coins" label="金币" width="100" />
      <el-table-column label="状态" width="100">
        <template #default="{ row }">
          <el-tag :type="row.status === 'traveling' ? 'warning' : row.status === 'returned' ? 'primary' : 'success'">
            {{ row.status === 'traveling' ? '出游中' : row.status === 'returned' ? '已归来' : '在家' }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column prop="adoptAt" label="领养时间" min-width="170" />
      <el-table-column label="操作" width="90" fixed="right">
        <template #default="{ row }">
          <el-button link type="primary" @click="openDetail(row.userId)">详情</el-button>
        </template>
      </el-table-column>
    </el-table>

    <el-pagination
      v-model:current-page="page"
      v-model:page-size="pageSize"
      :total="total"
      :page-sizes="[10, 20, 50]"
      layout="total, sizes, prev, pager, next"
      style="margin-top: 16px; justify-content: flex-end"
      @current-change="load"
      @size-change="query"
    />

    <el-drawer v-model="drawer" title="宠物档案" size="560px" destroy-on-close>
      <div v-loading="detailLoading" class="pet-detail">
        <template v-if="detail">
          <el-descriptions :column="2" border>
            <el-descriptions-item label="昵称">{{ detail.user?.name || '-' }}</el-descriptions-item>
            <el-descriptions-item label="手机号">{{ detail.user?.phone || '-' }}</el-descriptions-item>
            <el-descriptions-item label="宠物名">{{ detail.pet?.name || '-' }}</el-descriptions-item>
            <el-descriptions-item label="等级">Lv.{{ detail.pet?.level || '-' }}</el-descriptions-item>
            <el-descriptions-item label="成长">{{ detail.pet?.growth ?? '-' }}</el-descriptions-item>
            <el-descriptions-item label="胜场积分">{{ detail.pet?.winPoints ?? '-' }}</el-descriptions-item>
            <el-descriptions-item label="体力">{{ detail.pet?.stamina ?? '-' }}</el-descriptions-item>
            <el-descriptions-item label="亲密">{{ detail.pet?.intimacy ?? '-' }}</el-descriptions-item>
            <el-descriptions-item label="皮肤">{{ detail.pet?.skinKey || '-' }}</el-descriptions-item>
            <el-descriptions-item label="串门">{{ detail.pet?.privacyVisit ? '允许' : '关闭' }}</el-descriptions-item>
            <el-descriptions-item label="金币">{{ detail.wallet?.coins ?? '-' }}</el-descriptions-item>
            <el-descriptions-item label="抽奖保底">{{ detail.wallet?.lotteryPity ?? '-' }}</el-descriptions-item>
          </el-descriptions>

          <h4 class="pet-h">背包</h4>
          <el-tag v-for="i in detail.inventory" :key="i.itemKey" style="margin: 0 8px 8px 0">
            {{ i.itemKey }} ×{{ i.qty }}
          </el-tag>

          <h4 class="pet-h">结伴</h4>
          <el-table :data="detail.bonds" size="small" border>
            <el-table-column prop="status" label="状态" width="90" />
            <el-table-column prop="streakDays" label="连续天数" width="90" />
            <el-table-column prop="lastMutualDay" label="最后互喂" />
          </el-table>

          <h4 class="pet-h">最近对局</h4>
          <el-table :data="detail.matches" size="small" border>
            <el-table-column prop="status" label="状态" width="90" />
            <el-table-column prop="bet" label="押注" width="70" />
            <el-table-column prop="finishReason" label="结果" />
            <el-table-column prop="createdAt" label="时间" min-width="160" />
          </el-table>

          <h4 class="pet-h">金币流水</h4>
          <el-table :data="detail.ledger" size="small" border>
            <el-table-column prop="source" label="来源" width="120" />
            <el-table-column prop="delta" label="变动" width="80" />
            <el-table-column prop="balanceAfter" label="余额" width="80" />
            <el-table-column prop="createdAt" label="时间" min-width="160" />
          </el-table>

          <h4 class="pet-h">互动足迹</h4>
          <el-timeline>
            <el-timeline-item v-for="e in detail.events" :key="e.id" :timestamp="formatDate(e.createdAt)">
              {{ e.title }}
            </el-timeline-item>
          </el-timeline>
        </template>
      </div>
    </el-drawer>
  </div>
</template>

<script setup lang="ts">
import { defineAsyncComponent, onMounted, ref } from 'vue'
import { ElMessage } from 'element-plus'
import { getPetUserDetail, getPetUsers } from '@/api/pet'
import type { PetUserDetail, PetUserRow } from '@/types/pet'
import formatDate from '@/utils/commom/formatDate.js'

const FilterBar = defineAsyncComponent(() => import('@/components/base/FilterBar/index.vue'))
const PageHero = defineAsyncComponent(() => import('@/components/base/PageHero/index.vue'))

const keyword = ref('')
const list = ref<PetUserRow[]>([])
const total = ref(0)
const page = ref(1)
const pageSize = ref(20)
const loading = ref(false)

const drawer = ref(false)
const detailLoading = ref(false)
const detail = ref<PetUserDetail | null>(null)

async function load() {
  loading.value = true
  try {
    const res = await getPetUsers({ keyword: keyword.value, page: page.value, pageSize: pageSize.value })
    list.value = res.list || []
    total.value = res.total || 0
  } catch (err) {
    ElMessage.error((err as Error).message)
  } finally {
    loading.value = false
  }
}

function query() {
  page.value = 1
  load()
}

function reset() {
  keyword.value = ''
  query()
}

async function openDetail(userId: string) {
  drawer.value = true
  detailLoading.value = true
  detail.value = null
  try {
    detail.value = await getPetUserDetail(userId)
  } catch (err) {
    ElMessage.error((err as Error).message)
  } finally {
    detailLoading.value = false
  }
}

onMounted(load)
</script>

<style scoped>
.pet-h {
  margin: 22px 0 10px;
  font-size: 14px;
  font-weight: 600;
}
.pet-detail {
  padding-bottom: 24px;
}
</style>

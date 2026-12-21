<template>
  <div class="manage-page">
    <page-hero title="萌宠内容审核" desc="处理宠物名争议：通过或强制改名，改动会立即同步到小程序">
      <template #side>
        <span class="page-hero__pill">共 {{ total }} 条</span>
        <el-button type="primary" :loading="loading" @click="query">刷新</el-button>
      </template>
    </page-hero>

    <filter-bar :searching="loading" @search="query" @reset="reset">
      <el-input
        v-model="keyword"
        placeholder="宠物名关键词"
        clearable
        style="width: 220px"
        @keyup.enter="query"
        @clear="query"
      />
      <el-select v-model="status" clearable placeholder="状态" style="width: 140px" @change="query">
        <el-option label="待处理" value="pending" />
        <el-option label="已通过" value="approved" />
        <el-option label="已驳回" value="rejected" />
      </el-select>
    </filter-bar>

    <el-table v-loading="loading" :data="list" border stripe>
      <el-table-column prop="content" label="争议内容" width="160" />
      <el-table-column prop="userId" label="用户 ID" width="110" />
      <el-table-column prop="petId" label="宠物 ID" width="220" />
      <el-table-column prop="type" label="类型" width="100" />
      <el-table-column label="状态" width="100">
        <template #default="{ row }">
          <el-tag :type="row.status === 'pending' ? 'warning' : row.status === 'approved' ? 'success' : 'danger'">
            {{ statusText(row.status) }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column prop="note" label="处理备注" min-width="180" />
      <el-table-column prop="createdAt" label="上报时间" min-width="170" />
      <el-table-column label="操作" width="170" fixed="right">
        <template #default="{ row }">
          <template v-if="row.status === 'pending'">
            <el-button link type="success" @click="approve(row)">通过</el-button>
            <el-button link type="danger" @click="openReject(row)">强制改名</el-button>
          </template>
          <span v-else class="pet-muted">已处理</span>
        </template>
      </el-table-column>
    </el-table>

    <el-empty v-if="!loading && !list.length" description="暂无审核记录" />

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

    <el-dialog v-model="rejectVisible" title="强制改名" width="440px" destroy-on-close>
      <el-form label-width="90px">
        <el-form-item label="原内容">
          <el-input :model-value="current?.content" disabled />
        </el-form-item>
        <el-form-item label="新名字">
          <el-input v-model="newName" maxlength="12" placeholder="1-12 个中文、字母或数字" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="rejectVisible = false">取消</el-button>
        <el-button type="danger" :loading="handling" @click="reject">确认改名</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { defineAsyncComponent, onMounted, ref } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { getPetAudit, handlePetAudit } from '@/api/pet'
import type { PetAuditRow } from '@/types/pet'

const FilterBar = defineAsyncComponent(() => import('@/components/base/FilterBar/index.vue'))
const PageHero = defineAsyncComponent(() => import('@/components/base/PageHero/index.vue'))

const keyword = ref('')
const status = ref('pending')
const list = ref<PetAuditRow[]>([])
const total = ref(0)
const page = ref(1)
const pageSize = ref(20)
const loading = ref(false)
const handling = ref(false)

const rejectVisible = ref(false)
const current = ref<PetAuditRow | null>(null)
const newName = ref('')

function statusText(s: string) {
  return s === 'pending' ? '待处理' : s === 'approved' ? '已通过' : '已驳回'
}

async function load() {
  loading.value = true
  try {
    const res = await getPetAudit({
      keyword: keyword.value,
      status: status.value,
      page: page.value,
      pageSize: pageSize.value
    })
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
  status.value = 'pending'
  query()
}

async function approve(row: PetAuditRow) {
  try {
    await ElMessageBox.confirm('确认该宠物名合规，审核通过？', '审核通过', { type: 'warning' })
    await handlePetAudit(row.id, { action: 'approve' })
    ElMessage.success('已通过')
    load()
  } catch (err) {
    if (err !== 'cancel') ElMessage.error((err as Error).message || '操作失败')
  }
}

function openReject(row: PetAuditRow) {
  current.value = row
  newName.value = ''
  rejectVisible.value = true
}

async function reject() {
  if (!current.value) return
  if (!/^[\u4e00-\u9fa5a-zA-Z0-9_·]{1,12}$/.test(newName.value)) {
    ElMessage.warning('请输入 1-12 位合规新名字')
    return
  }
  handling.value = true
  try {
    await handlePetAudit(current.value.id, { action: 'reject', newName: newName.value })
    ElMessage.success('已强制改名')
    rejectVisible.value = false
    load()
  } catch (err) {
    ElMessage.error((err as Error).message)
  } finally {
    handling.value = false
  }
}

onMounted(load)
</script>

<style scoped>
.pet-muted {
  color: var(--el-text-color-secondary);
  font-size: 13px;
}
</style>

<template>
  <div class="manage-page">
    <page-hero
      title="道具管理"
      desc="维护投喂食物：价格、成长 / 体力 / 亲密数值、本命宠物额外加成与上下架"
    >
      <template #side>
        <span class="page-hero__pill">共 {{ list.length }} 种道具</span>
        <el-button :loading="loading" @click="load">刷新</el-button>
        <el-button type="primary" @click="openCreate">新增道具</el-button>
      </template>
    </page-hero>

    <el-alert
      type="info"
      :closable="false"
      show-icon
      title="道具配置保存后立即对小程序生效。本命宠物与投喂宠物一致时，会额外增加对应的成长值与亲密度。"
      style="margin-bottom: 12px"
    />

    <el-card v-loading="loading" shadow="never" class="pet-card">
      <el-table :data="list" border stripe>
        <el-table-column prop="sort" label="排序" width="70" />
        <el-table-column prop="emoji" label="图标" width="70" align="center" />
        <el-table-column prop="name" label="名称" width="110" />
        <el-table-column prop="itemKey" label="标识" width="130" />
        <el-table-column prop="price" label="价格（金币）" width="120" />
        <el-table-column prop="growth" label="成长值" width="90" />
        <el-table-column prop="stamina" label="体力值" width="90" />
        <el-table-column prop="intimacy" label="亲密度" width="90" />
        <el-table-column label="本命宠物" width="110">
          <template #default="{ row }">
            <el-tag v-if="row.favoriteSpecies" :type="row.favoriteSpecies === 'cat' ? 'warning' : 'success'">
              {{ speciesText(row.favoriteSpecies) }}
            </el-tag>
            <span v-else class="pet-muted">无</span>
          </template>
        </el-table-column>
        <el-table-column label="额外成长" width="100">
          <template #default="{ row }">
            {{ row.favoriteSpecies ? '+' + row.bonusGrowth : '—' }}
          </template>
        </el-table-column>
        <el-table-column label="额外亲密" width="100">
          <template #default="{ row }">
            {{ row.favoriteSpecies ? '+' + row.bonusIntimacy : '—' }}
          </template>
        </el-table-column>
        <el-table-column prop="desc" label="描述" min-width="240" show-overflow-tooltip />
        <el-table-column label="状态" width="90">
          <template #default="{ row }">
            <el-tag :type="row.status ? 'success' : 'info'">{{ row.status ? '上架' : '下架' }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="140" fixed="right">
          <template #default="{ row }">
            <el-button link type="primary" @click="openEdit(row)">编辑</el-button>
            <el-button link type="danger" @click="remove(row)">删除</el-button>
          </template>
        </el-table-column>
      </el-table>
      <el-empty v-if="!loading && !list.length" description="暂无可投放道具" />
    </el-card>

    <el-dialog
      v-model="dialogVisible"
      :title="isEdit ? '编辑道具' : '新增道具'"
      width="640px"
      destroy-on-close
      append-to-body
    >
      <el-form label-width="130px">
        <el-form-item label="道具标识">
          <el-input
            v-model="form.itemKey"
            :disabled="isEdit"
            maxlength="32"
            placeholder="小写字母开头，如 cat_kibble"
          />
        </el-form-item>
        <el-form-item label="名称">
          <el-input v-model="form.name" maxlength="16" placeholder="如 猫粮" />
        </el-form-item>
        <el-form-item label="图标">
          <el-input v-model="form.emoji" maxlength="8" placeholder="如 🥣" style="width: 160px" />
          <span class="field-tip">支持 emoji 表情</span>
        </el-form-item>
        <div class="form-grid">
          <el-form-item label="价格（金币）">
            <el-input-number v-model="form.price" :min="0" :step="1" :precision="0" controls-position="right" />
          </el-form-item>
          <el-form-item label="成长值">
            <el-input-number v-model="form.growth" :min="0" :step="1" :precision="0" controls-position="right" />
          </el-form-item>
          <el-form-item label="体力值">
            <el-input-number v-model="form.stamina" :min="0" :step="1" :precision="0" controls-position="right" />
          </el-form-item>
          <el-form-item label="亲密度">
            <el-input-number v-model="form.intimacy" :min="0" :step="1" :precision="0" controls-position="right" />
          </el-form-item>
        </div>
        <el-form-item label="本命宠物">
          <el-select v-model="form.favoriteSpecies" style="width: 220px">
            <el-option label="无本命加成" value="" />
            <el-option label="猫咪" value="cat" />
            <el-option label="狗狗" value="dog" />
          </el-select>
        </el-form-item>
        <div class="form-grid">
          <el-form-item label="额外成长值">
            <el-input-number
              v-model="form.bonusGrowth"
              :min="0"
              :step="1"
              :precision="0"
              :disabled="!form.favoriteSpecies"
              controls-position="right"
            />
          </el-form-item>
          <el-form-item label="额外亲密度">
            <el-input-number
              v-model="form.bonusIntimacy"
              :min="0"
              :step="1"
              :precision="0"
              :disabled="!form.favoriteSpecies"
              controls-position="right"
            />
          </el-form-item>
        </div>
        <el-form-item label="描述">
          <el-input
            v-model="form.desc"
            type="textarea"
            :rows="3"
            maxlength="120"
            show-word-limit
            placeholder="小程序投喂弹层展示的食物说明"
          />
        </el-form-item>
        <div class="form-grid">
          <el-form-item label="排序">
            <el-input-number v-model="form.sort" :min="0" :step="1" :precision="0" controls-position="right" />
          </el-form-item>
          <el-form-item label="状态">
            <el-switch v-model="form.status" :active-value="1" :inactive-value="0" active-text="上架" inactive-text="下架" />
          </el-form-item>
        </div>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="saving" @click="save">保存</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { defineAsyncComponent, ref } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { createPetItem, deletePetItem, getPetItems, updatePetItem } from '@/api/pet'
import type { PetItemRow } from '@/types/pet'

const PageHero = defineAsyncComponent(() => import('@/components/base/PageHero/index.vue'))

const loading = ref(false)
const saving = ref(false)
const list = ref<PetItemRow[]>([])
const dialogVisible = ref(false)
const isEdit = ref(false)
const form = ref<PetItemRow>(emptyForm())

function emptyForm(): PetItemRow {
  return {
    itemKey: '',
    name: '',
    emoji: '',
    price: 20,
    growth: 10,
    stamina: 5,
    intimacy: 0,
    favoriteSpecies: '',
    bonusGrowth: 5,
    bonusIntimacy: 1,
    desc: '',
    status: 1,
    sort: 1
  }
}

function speciesText(species: string) {
  if (species === 'cat') return '猫咪'
  if (species === 'dog') return '狗狗'
  return '无'
}

async function load() {
  loading.value = true
  try {
    const res = await getPetItems()
    list.value = res.list || []
  } catch (err) {
    ElMessage.error((err as Error).message)
  } finally {
    loading.value = false
  }
}

function openCreate() {
  isEdit.value = false
  const maxSort = list.value.reduce((max, item) => Math.max(max, Number(item.sort) || 0), 0)
  form.value = { ...emptyForm(), sort: maxSort + 1 }
  dialogVisible.value = true
}

function openEdit(row: PetItemRow) {
  isEdit.value = true
  form.value = { ...row, favoriteSpecies: row.favoriteSpecies || '' }
  dialogVisible.value = true
}

function validateForm(): string {
  const data = form.value
  if (!isEdit.value && !/^[a-z][a-z0-9_]{1,31}$/.test(data.itemKey.trim())) {
    return '道具标识需以小写字母开头，仅含小写字母、数字与下划线（2-32 位）'
  }
  if (!data.name.trim()) return '道具名称不能为空'
  if (!data.emoji.trim()) return '道具图标不能为空'
  const numbers: Array<[keyof PetItemRow, string]> = [
    ['price', '价格'],
    ['growth', '成长值'],
    ['stamina', '体力值'],
    ['intimacy', '亲密度'],
    ['bonusGrowth', '额外成长值'],
    ['bonusIntimacy', '额外亲密度'],
    ['sort', '排序']
  ]
  for (const [key, label] of numbers) {
    const value = Number(data[key])
    if (!Number.isFinite(value) || !Number.isInteger(value) || value < 0) {
      return `${label}必须为非负整数`
    }
  }
  if (!['', 'cat', 'dog'].includes(data.favoriteSpecies)) return '本命宠物配置不合法'
  return ''
}

async function save() {
  const error = validateForm()
  if (error) {
    ElMessage.error(error)
    return
  }
  try {
    await ElMessageBox.confirm('保存后立即对小程序生效，确认保存吗？', isEdit.value ? '保存道具' : '新增道具', {
      type: 'warning',
      confirmButtonText: '确认保存',
      cancelButtonText: '取消'
    })
  } catch {
    return
  }
  const payload: Partial<PetItemRow> = {
    name: form.value.name.trim(),
    emoji: form.value.emoji.trim(),
    price: Number(form.value.price),
    growth: Number(form.value.growth),
    stamina: Number(form.value.stamina),
    intimacy: Number(form.value.intimacy),
    favoriteSpecies: form.value.favoriteSpecies || '',
    bonusGrowth: Number(form.value.bonusGrowth),
    bonusIntimacy: Number(form.value.bonusIntimacy),
    desc: form.value.desc.trim(),
    sort: Number(form.value.sort),
    status: Number(form.value.status) ? 1 : 0
  }
  saving.value = true
  try {
    if (isEdit.value) {
      await updatePetItem(form.value.itemKey, payload)
    } else {
      await createPetItem({ ...payload, itemKey: form.value.itemKey.trim() })
    }
    ElMessage.success('保存成功')
    dialogVisible.value = false
    await load()
  } catch (err) {
    ElMessage.error((err as Error).message || '保存失败')
  } finally {
    saving.value = false
  }
}

async function remove(row: PetItemRow) {
  try {
    await ElMessageBox.confirm(
      `确认删除道具「${row.name}」吗？删除后小程序将不再展示该食物。`,
      '删除道具',
      { type: 'warning', confirmButtonText: '确认删除', cancelButtonText: '取消' }
    )
  } catch {
    return
  }
  try {
    await deletePetItem(row.itemKey)
    ElMessage.success('已删除')
    await load()
  } catch (err) {
    ElMessage.error((err as Error).message || '删除失败')
  }
}

load()
</script>

<style scoped>
.pet-card {
  margin-top: 16px;
}
.form-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  column-gap: 16px;
}
.field-tip {
  margin-left: 10px;
  color: var(--el-text-color-secondary);
  font-size: 13px;
}
.pet-muted {
  color: var(--el-text-color-secondary);
}
</style>

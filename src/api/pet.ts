/**
 * 星旅萌宠（pet）管理域接口封装
 * 后端契约：drawStars-serve-node/src/nest/modules/pet/pet.admin.controller.ts
 * 鉴权：x-admin-key（VITE_PET_ADMIN_KEY 覆盖，默认对齐开发态）
 */
import { $axiosGet, requests } from '@/assets/js/axios-api/axios-config.js'
import type {
  PetAuditListResult,
  PetAuditQuery,
  PetConfigResult,
  PetItemListResult,
  PetItemRow,
  PetResponse,
  PetSkinListResult,
  PetSkinRow,
  PetStatsQuery,
  PetStatsResult,
  PetUserDetail,
  PetUserListResult,
  PetUserQuery
} from '@/types/pet'

const ADMIN_METHOD_URL = '/pet/admin'
const ADMIN_URL = '/api/pet/admin'
const PET_ADMIN_KEY = String(import.meta.env.VITE_PET_ADMIN_KEY || 'party-admin-dev')

function adminHeaders() {
  return { 'x-admin-key': PET_ADMIN_KEY }
}

function unwrap<T>(body: unknown): T {
  const res = body as PetResponse<T> | null
  if (!res || typeof res !== 'object' || typeof res.code !== 'number') {
    throw new Error('响应格式异常')
  }
  if (res.code !== 0) throw new Error(res.msg || '请求失败')
  return res.data
}

/* ---------- 配置 ---------- */
export function getPetConfig(group: string) {
  return $axiosGet({ group }, `${ADMIN_METHOD_URL}/config`, {
    extOption: { headers: adminHeaders() }
  }).then(res => unwrap<PetConfigResult>(res))
}

export function updatePetConfig(group: string, value: Record<string, unknown>) {
  return requests({
    url: `${ADMIN_URL}/config`,
    method: 'patch',
    params: { group },
    data: value,
    headers: adminHeaders()
  }).then(res => unwrap<{ group: string; value: Record<string, unknown> }>(res.data))
}

/* ---------- 用户 ---------- */
export function getPetUsers(query: PetUserQuery) {
  return $axiosGet(query, `${ADMIN_METHOD_URL}/users`, {
    extOption: { headers: adminHeaders() }
  }).then(res => unwrap<PetUserListResult>(res))
}

export function getPetUserDetail(userId: string) {
  return $axiosGet({}, `${ADMIN_METHOD_URL}/users/${userId}`, {
    extOption: { headers: adminHeaders() }
  }).then(res => unwrap<PetUserDetail>(res))
}

/* ---------- 统计 ---------- */
export function getPetStats(query: PetStatsQuery) {
  return $axiosGet(query, `${ADMIN_METHOD_URL}/stats`, {
    extOption: { headers: adminHeaders() }
  }).then(res => unwrap<PetStatsResult>(res))
}

/* ---------- 审核 ---------- */
export function getPetAudit(query: PetAuditQuery) {
  return $axiosGet(query, `${ADMIN_METHOD_URL}/audit`, {
    extOption: { headers: adminHeaders() }
  }).then(res => unwrap<PetAuditListResult>(res))
}

export function handlePetAudit(
  id: string,
  data: { action: 'approve' | 'reject'; newName?: string }
) {
  return requests({
    url: `${ADMIN_URL}/audit/${id}`,
    method: 'patch',
    data,
    headers: adminHeaders()
  }).then(res => unwrap<{ id: string; status: string; newName: string }>(res.data))
}

/* ---------- 道具管理 ---------- */
export function getPetItems() {
  return $axiosGet({}, `${ADMIN_METHOD_URL}/items`, {
    extOption: { headers: adminHeaders() }
  }).then(res => unwrap<PetItemListResult>(res))
}

export function createPetItem(data: Partial<PetItemRow>) {
  return requests({
    url: `${ADMIN_URL}/items`,
    method: 'post',
    data,
    headers: adminHeaders()
  }).then(res => unwrap<{ item: PetItemRow }>(res.data))
}

export function updatePetItem(itemKey: string, data: Partial<PetItemRow>) {
  return requests({
    url: `${ADMIN_URL}/items/${itemKey}`,
    method: 'patch',
    data,
    headers: adminHeaders()
  }).then(res => unwrap<{ item: PetItemRow }>(res.data))
}

export function deletePetItem(itemKey: string) {
  return requests({
    url: `${ADMIN_URL}/items/${itemKey}`,
    method: 'delete',
    headers: adminHeaders()
  }).then(res => unwrap<{ itemKey: string }>(res.data))
}

/* ---------- 皮肤 ---------- */
export function getPetSkins() {
  return $axiosGet({}, `${ADMIN_METHOD_URL}/skin`, {
    extOption: { headers: adminHeaders() }
  }).then(res => unwrap<PetSkinListResult>(res))
}

export function updatePetSkin(skinKey: string, data: Partial<PetSkinRow>) {
  return requests({
    url: `${ADMIN_URL}/skin/${skinKey}`,
    method: 'patch',
    data,
    headers: adminHeaders()
  }).then(res => unwrap<{ skinKey: string }>(res.data))
}

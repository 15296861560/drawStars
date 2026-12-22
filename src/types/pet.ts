/**
 * 星旅萌宠（pet）管理域类型定义
 * 对齐后端：drawStars-serve-node/src/nest/modules/pet/pet.admin.controller.ts
 */

export interface PetResponse<T = unknown> {
  code: number
  msg: string
  data: T
}

export interface PetConfigResult {
  group: string
  config: Record<string, Record<string, unknown>>
}

export interface PetUserQuery {
  keyword?: string
  page?: number
  pageSize?: number
}

export interface PetUserRow {
  userId: string
  userName: string
  phone: string
  petId: string
  petName: string
  species: string
  level: number
  growth: number
  winPoints: number
  stamina: number
  status: string
  coins: number
  adoptAt: string
}

export interface PetUserListResult {
  list: PetUserRow[]
  total: number
  page: number
  pageSize: number
}

export interface PetUserDetail {
  user: { id: string; name: string; phone: string; avatar: string; status: string } | null
  pet: {
    id: string
    name: string
    species: string
    skinKey: string
    level: number
    growth: number
    winPoints: number
    stamina: number
    intimacy: number
    status: string
    adoptAt: string
    privacyVisit: boolean
  } | null
  wallet: {
    coins: number
    lastCollectAt: string
    shieldUntil: string | null
    lotteryPity: number
  } | null
  inventory: Array<{ itemKey: string; qty: number }>
  skins: string[]
  bonds: Array<{
    id: string
    userAId: string
    userBId: string
    status: string
    streakDays: number
    lastMutualDay: string | null
    bondedAt: string | null
  }>
  matches: Array<{
    id: string
    bet: number
    status: string
    winnerUserId: string | null
    finishReason: string | null
    createdAt: string
  }>
  ledger: Array<{
    id: string
    delta: number
    balanceAfter: number
    source: string
    remark: string
    createdAt: string
  }>
  events: Array<{ id: string; type: string; title: string; createdAt: string }>
}

export interface PetStatsQuery {
  start?: string
  end?: string
}

export interface PetDailyStatRow {
  date: string
  petUsers: number
  newAdoptions: number
  interactions: number
  coinProduce: number
  coinConsume: number
  gomokuMatches: number
  starExchange: number
  coinFromStar: number
  starConsumed: number
  skinUnlocks: number
}

export interface PetStatsResult {
  summary: Omit<PetDailyStatRow, 'date'> & {
    petTotal: number
    coinCirculation: number
    event24h: number
    bondPairs: number
  }
  list: PetDailyStatRow[]
  skins: Array<{ skinKey: string; name: string; unlockCount: number }>
  start: string
  end: string
}

export interface PetAuditQuery {
  status?: string
  keyword?: string
  page?: number
  pageSize?: number
}

export interface PetAuditRow {
  id: string
  userId: string
  petId: string
  type: string
  content: string
  status: string
  handledBy: string | null
  note: string | null
  createdAt: string
}

export interface PetAuditListResult {
  list: PetAuditRow[]
  total: number
  page: number
  pageSize: number
}

export interface PetSkinRow {
  skinKey: string
  species: string
  name: string
  unlockType: string
  unlockValue: number
  copywriting: string
  status: number
  sort: number
}

export interface PetSkinListResult {
  list: PetSkinRow[]
}

export interface PetItemRow {
  itemKey: string
  name: string
  emoji: string
  price: number
  growth: number
  stamina: number
  intimacy: number
  favoriteSpecies: '' | 'cat' | 'dog'
  bonusGrowth: number
  bonusIntimacy: number
  desc: string
  status: number
  sort: number
}

export interface PetItemListResult {
  list: PetItemRow[]
}

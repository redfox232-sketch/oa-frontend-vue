import { http } from '@/utils/request'

// ─── Types ────────────────────────────────────────────────────────────────────

export interface Position {
  id: number
  code: string
  name: string
  seq: string
  level: string
  headcount: number
  filled: number
  vacant: number
  permissions: string
  isDeputyAllowed: boolean
  isViceAllowed: boolean
}

/** HC岗位（A3管理，JEF-96）— 对应后端 /hc/positions */
export interface A3Position {
  id: number
  positionCode: string
  positionName: string
  deptId: number
  deptName: string
  seqType: string         // Z/Y/J
  gradeLevel: string      // L1~L5
  status: string          // PROPOSED/APPROVED/VACANT/OCCUPIED/ARCHIVED
  holderEid?: string
  holderName?: string
  hcQuota: number
  hcUsed: number
  createdAt: string
}

/** HC配额看板条目 */
export interface HCQuotaEntry {
  id: number
  dept: string
  total: number
  used: number
  usagePct: number
  remaining: number
  pending: number
  seq: string
}

// ─── API ──────────────────────────────────────────────────────────────────────

/** 岗位列表（/position — oa-system PositionController） */
export const listPositions = (params: {
  page?: number
  size?: number
  seq?: string
  keyword?: string
}) => http.get<{ records: Position[]; total: number }>(
  '/position', params as Record<string, unknown>
)

/** 岗位详情 */
export const getPositionDetail = (id: number) =>
  http.get<Position & Record<string, unknown>>(`/position/${id}`)

/** 创建岗位 */
export const createPosition = (data: Partial<Position>) =>
  http.post<void>('/position', data)

/** 更新岗位 */
export const updatePosition = (id: number, data: Partial<Position>) =>
  http.put<void>(`/position/${id}`, data)

// ─── HC 岗位管理（后端 /hc/positions — oa-hc PositionController）───────────

/** HC岗位列表（含状态机/部门/HC配额） */
export const listA3Positions = (params: {
  page?: number
  size?: number
  seqType?: string
  deptId?: number
  status?: string
  gradeLevel?: string
}) => http.get<{ records: A3Position[]; total: number }>(
  '/hc/positions', params as Record<string, unknown>
)

/** 空缺岗位列表（招聘选择器用） */
export const listVacantPositions = (deptId?: number) =>
  http.get<A3Position[]>('/hc/positions', { status: 'VACANT', deptId } as Record<string, unknown>)

/** 新建HC岗位 */
export const createA3Position = (data: {
  positionCode?: string
  positionName: string
  deptId: number
  seqType: string
  gradeLevel: string
  hcQuota?: number
}) => http.post<void>('/hc/positions', data)

/** HC配额看板数据（/hc/pool） */
export const getHCQuota = (deptId?: number) =>
  http.get<HCQuotaEntry[]>('/hc/pool', { deptId } as Record<string, unknown>)

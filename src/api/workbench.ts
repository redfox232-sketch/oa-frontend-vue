import { http } from '@/utils/request'

// ─── Types ────────────────────────────────────────────────────────────────────

export interface ModuleDefinition {
  moduleKey: string
  moduleName: string
  scope: 'GENERAL' | 'DEDICATED'
  tier: 'CORE' | 'OPTIONAL' | 'RESTRICTED'
  description?: string
  sortOrder: number
  enabled: boolean
}

export interface DedicatedWorkbench {
  id: string
  type: 'DEDICATED'
  positionCode: string
  positionName: string
  sequenceType: 'Z' | 'Y' | 'J'
  seqOrder: number
  enabledModules: ModuleDefinition[]
}

export interface GeneralWorkbench {
  id: string
  type: 'GENERAL'
  enabledModules: ModuleDefinition[]
}

export interface WorkbenchResult {
  dedicated: DedicatedWorkbench[]
  general: GeneralWorkbench
}

export interface Subordinate {
  positionCode: string
  positionName: string
  sequenceType: 'Z' | 'Y' | 'J'
  enabledModuleCount: number
  configuredAt: string
}

// ─── API ──────────────────────────────────────────────────────────────────────

/** 当前用户所有工作台（专属 + 通用），按 Z→Y→J 排序 */
export const getMyWorkbenches = () =>
  http.get<WorkbenchResult>('/workbench/my')

/** 可用模块定义列表 */
export const getAvailableModules = (scope?: string) =>
  http.get<ModuleDefinition[]>('/workbench/modules', scope ? { scope } : {})

/** 通用工作台配置 */
export const getGeneralWorkbench = () =>
  http.get<GeneralWorkbench>('/workbench/general')

/** 保存通用工作台配置 */
export const saveGeneralWorkbench = (modules: string[]) =>
  http.post<void>('/workbench/general', { modules })

/** 获取岗位专属工作台配置 */
export const getDedicatedWorkbench = (positionCode: string) =>
  http.get<DedicatedWorkbench>(`/workbench/dedicated/${positionCode}`)

/** 保存岗位专属工作台配置（须直属上级正职操作）*/
export const saveDedicatedWorkbench = (positionCode: string, modules: string[]) =>
  http.post<void>(`/workbench/dedicated/${positionCode}`, { modules })

/** 开关单个模块（Restricted 模块需附带 totpCode）*/
export const toggleModule = (
  positionCode: string,
  moduleKey: string,
  enabled: boolean,
  totpCode?: string
) => http.post<void>(`/workbench/dedicated/${positionCode}/toggle`, {
  moduleKey, enabled, totpCode
})

/** 可配置的直属下级岗位列表 */
export const getSubordinates = () =>
  http.get<Subordinate[]>('/workbench/subordinates')

// ─── Phase 2: 审计日志 (JEF-30) ──────────────────────────────────────────────

export interface AuditLog {
  id: number
  eventType: string
  operatorId: number
  workbenchType: string
  targetPosition?: string
  modulesAfter?: string[]
  mfaTriggered: boolean
  mfaPassed: boolean
  severity: string
  hash: string
  createdAt: string
}

export interface AuditLogsResult {
  logs: AuditLog[]
  total: number
  page: number
  size: number
}

export interface ChainVerifyResult {
  chainOk: boolean
  totalLogs: number
  firstBrokenAt?: number
  message: string
}

/** 审计日志分页查询 */
export const getAuditLogs = (params?: {
  eventType?: string
  severity?: string
  page?: number
  size?: number
}) => http.get<AuditLogsResult>('/workbench/audit/logs', params)

/** 审计哈希链完整性校验 */
export const verifyAuditChain = (limit = 100) =>
  http.get<ChainVerifyResult>('/workbench/audit/verify', { limit })

// ─── Phase 2: 副职配额 (JEF-28) ──────────────────────────────────────────────

export interface DeputyQuota {
  positionCode: string
  gradeLevel: string
  maxDeputies: number
  currentCount: number
  remaining: number
}

/** 查询副职配额 */
export const getDeputyQuota = (positionCode: string) =>
  http.get<DeputyQuota>(`/workbench/deputy/quota/${positionCode}`)

/** 副职委任前置校验 */
export const validateDeputy = (params: {
  positionCode: string
  sequence: string
  gradeLevel: string
}) => http.post<void>('/workbench/deputy/validate', params)

// ─── Phase 2: 生命周期触发 (JEF-29) ─────────────────────────────────────────

/** 入职工作台初始化 */
export const triggerOnboarding = (userId: number, positionCode: string) =>
  http.post<void>('/workbench/lifecycle/onboarding', { userId, positionCode })

/** 岗位调动工作台迁移 */
export const triggerTransfer = (userId: number, fromPositionCode: string, toPositionCode: string) =>
  http.post<void>('/workbench/lifecycle/transfer', { userId, fromPositionCode, toPositionCode })

/** 离职工作台冻结 */
export const triggerOffboarding = (userId: number) =>
  http.post<void>('/workbench/lifecycle/offboarding', { userId })

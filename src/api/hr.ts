import { http } from '@/utils/request'

// ─── Types ────────────────────────────────────────────────────────────────────

export interface HrEmployee {
  id: number
  empNo: string
  flowerName: string
  realName?: string        // 脱敏后不返回
  idCardMasked?: string    // 脱敏：仅末4位
  phoneMasked?: string     // 脱敏：中间4位 *
  deptId: number
  deptName: string
  positionCode: string
  sequenceType: 'Z' | 'Y' | 'J'
  gradeLevel: string
  status: 0 | 1           // 0=在职, 1=离职
  entryDate: string
  lastDate?: string
}

export interface HrOnboarding {
  id: number
  candidateName: string
  positionCode: string
  deptId: number
  deptName: string
  sequenceType: string
  offerId: string
  status: 'PENDING' | 'ACCEPTED' | 'REJECTED' | 'COMPLETED'
  planEntryDate: string
  actualEntryDate?: string
  gmName: string
  createdAt: string
}

export interface PageResult<T> {
  records: T[]
  total: number
  size: number
  current: number
  pages: number
}

// ─── API ──────────────────────────────────────────────────────────────────────

/** 分页查询员工档案 */
export const getEmployeePage = (params: {
  page?: number
  size?: number
  deptId?: number
  keyword?: string
  status?: number
  sequenceType?: string
}) => http.get<PageResult<HrEmployee>>('/hr/employees', params as Record<string, unknown>)

/** 获取员工详情 */
export const getEmployee = (employeeId: number) =>
  http.get<HrEmployee>(`/hr/employees/${employeeId}`)

/** 更新员工信息 */
export const updateEmployee = (employeeId: number, data: Partial<HrEmployee>) =>
  http.put<void>(`/hr/employees/${employeeId}`, data)

/** 员工离职处理 */
export const offboardEmployee = (employeeId: number, lastDate: string) =>
  http.post<void>(`/hr/employees/${employeeId}/offboard`, null, { params: { lastDate } })

/** 查询入职管理列表 */
export const getOnboardingList = (params: {
  page?: number
  size?: number
  status?: string
}) => http.get<PageResult<HrOnboarding>>('/hr/onboardings', params as Record<string, unknown>)

/** 接受 Offer（入职确认） */
export const acceptOnboarding = (id: number) =>
  http.post<void>(`/hr/onboardings/${id}/accept`)

/** 取消入职 */
export const cancelOnboarding = (id: number) =>
  http.post<void>(`/hr/onboardings/${id}/cancel`)

/** 完成入职 */
export const completeOnboarding = (id: number) =>
  http.post<void>(`/hr/onboardings/${id}/complete`)

// ─── 入职步骤 ──────────────────────────────────────────────────────────────────

export interface OnboardingStep {
  id: number
  onboardingId: number
  stepCode: string
  stepName: string
  stepOrder: number
  status: 'PENDING' | 'COMPLETED' | 'SKIPPED'
  handler?: string
  handledAt?: string
  remark?: string
}

export const getOnboardingSteps = (onboardingId: number) =>
  http.get<OnboardingStep[]>(`/onboarding-step/${onboardingId}`)

export const initOnboardingSteps = (onboardingId: number) =>
  http.post<OnboardingStep[]>(`/onboarding-step/init/${onboardingId}`)

export const completeOnboardingStep = (onboardingId: number, stepCode: string, remark?: string) =>
  http.post<OnboardingStep>(`/onboarding-step/${onboardingId}/complete/${stepCode}`, null, { params: remark ? { remark } : {} })

export const skipOnboardingStep = (onboardingId: number, stepCode: string, reason: string) =>
  http.post<OnboardingStep>(`/onboarding-step/${onboardingId}/skip/${stepCode}`, null, { params: { reason } })

export const getOnboardingProgress = (onboardingId: number) =>
  http.get<{ total: number; completed: number; progressPct: number; allDone: boolean }>(`/onboarding-step/${onboardingId}/progress`)

// ─── 设备管理 E6 ──────────────────────────────────────────────────────────────

export interface DeviceRecord {
  id?: number
  employeeId: string
  deviceType: 'LAPTOP' | 'PHONE' | 'TABLET' | 'OTHER'
  brand?: string
  model?: string
  serialNumber?: string
  imei?: string
  deviceFingerprint?: string
  osType?: string
  isByod?: boolean
  status?: 'ACTIVE' | 'PENDING_DECLARATION' | 'LOST' | 'DECOMMISSIONED'
  sourceTrust?: 'SELF_REPORTED' | 'IT_VERIFIED' | 'SUSPICIOUS'
  lastVerifiedAt?: string
  tgUserId?: string
  registeredAt?: string
}

export const listDevices = (params?: { employeeId?: string; deviceType?: string; status?: string; sourceTrust?: string }) =>
  http.get<DeviceRecord[]>('/hr/devices', params as Record<string, unknown> | undefined)

export const listRecoveryTickets = (employeeId?: string) =>
  http.get<unknown[]>('/hr/device-recovery/tickets', employeeId ? { employeeId } : {})

export const confirmRecoveryTicket = (ticketId: number) =>
  http.post<void>(`/hr/device-recovery/${ticketId}/confirm`, null)

export const registerDevice = (employeeId: string, data: DeviceRecord) =>
  http.post<DeviceRecord>('/hr/devices', data, { params: { employeeId } })

export const bindTgDevice = (deviceId: number, tgUserId: string, fingerprint?: string) =>
  http.post<void>(`/hr/devices/${deviceId}/bind-tg`, null, { params: { tgUserId, fingerprint } })

export const remoteWipe = (deviceId: number, requestorEmpNo: string, reason: string) =>
  http.post<unknown>(`/hr/devices/${deviceId}/remote-wipe`, null, { params: { requestorEmpNo, reason } })

export const listWipeCommands = (deviceId: number) =>
  http.get<unknown[]>(`/hr/devices/${deviceId}/wipe-commands`)

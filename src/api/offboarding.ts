import { http } from '@/utils/request'

// ─── Types ────────────────────────────────────────────────────────────────────

export interface OffboardingCase {
  id: number
  caseNo: string
  flowerName: string
  empNo: string
  caseType: string
  status: string
  stage: string
  stageNum: number
  slaHours: number
  gmName: string
  hrName: string
  gmSigned: boolean
  hrSigned: boolean
  createTime: string
  clearTime?: string
}

export interface DualSignItem {
  id: number
  caseNo: string
  flowerName: string
  caseType: string
  gmSigned: boolean
  hrSigned: boolean
  slaHours: number
  createTime: string
  expireTime: string
}

// ─── API ──────────────────────────────────────────────────────────────────────

/** 清退案例列表 */
export const listCases = (params: {
  page?: number
  size?: number
  status?: string
  caseType?: string
}) => http.get<{ records: OffboardingCase[]; total: number }>(
  '/offboarding/cases', params as Record<string, unknown>
)

/** 清退案例详情 */
export const getCaseDetail = (id: number) =>
  http.get<OffboardingCase & Record<string, unknown>>(`/offboarding/cases/${id}`)

/** 发起清退申请 */
export const createCase = (data: {
  empId: number
  caseType: string
  reason: string
}) => http.post<{ caseNo: string; status: string }>('/offboarding/cases', data)

/** 待双签确认列表 */
export const listDualSign = (params: { page?: number; size?: number }) =>
  http.get<{ records: DualSignItem[]; total: number }>(
    '/offboarding/dual-sign', params as Record<string, unknown>
  )

/** GM签字 */
export const gmSign = (id: number, comment?: string) =>
  http.post<void>(`/offboarding/cases/${id}/gm-sign`, null, { params: { comment } })

/** HRBP签字 */
export const hrSign = (id: number, comment?: string) =>
  http.post<void>(`/offboarding/cases/${id}/hr-sign`, null, { params: { comment } })

/** 升级L6仲裁 */
export const escalateToL6 = (id: number) =>
  http.post<void>(`/offboarding/cases/${id}/escalate-l6`)

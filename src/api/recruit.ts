import { http } from '@/utils/request'

// ─── Types ────────────────────────────────────────────────────────────────────

export interface RecruitPosition {
  id: number
  position: string
  seq: string
  dept: string
  headcount: number
  status: string
  approvalStep: string
  approvalStepNum: number
  gmName: string
  hcAppNo: string
  openDate: string
  candidateCount: number
}

export interface Candidate {
  id: number
  candidateName: string
  phone: string
  email: string
  stage: string
  result: string
  gmScore: number
  sourceName: string
  createDate: string
}

// ─── API ──────────────────────────────────────────────────────────────────────

/** 招聘需求大厅（HC大池） */
export const listRecruitPositions = (params: {
  page?: number
  size?: number
  seq?: string
  status?: string
  dept?: string
}) => http.get<{ records: RecruitPosition[]; total: number }>(
  '/recruit/positions', params as Record<string, unknown>
)

/** 候选人列表 */
export const listCandidates = (params: {
  positionId?: number
  page?: number
  size?: number
}) => http.get<{ records: Candidate[]; total: number }>(
  '/recruit/candidates', params as Record<string, unknown>
)

/** 候选人防撞库查询 */
export const dedupCheck = (phone?: string, email?: string) =>
  http.get<{ conflict: boolean; message: string; conflictCases: unknown[] }>(
    '/recruit/candidates/dedup-check', { phone, email }
  )

/** 候选人评分（GM，25分制） */
export const scoreCandidate = (candidateId: number, score: number, comment?: string) =>
  http.post<void>(`/recruit/candidates/${candidateId}/score`, null,
    { params: { score, comment } })

/** 发放Offer */
export const sendOffer = (candidateId: number, data: Record<string, unknown>) =>
  http.post<void>(`/recruit/candidates/${candidateId}/offer`, data)

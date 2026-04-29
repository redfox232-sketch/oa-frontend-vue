import { http } from '@/utils/request'

// ─── Types ────────────────────────────────────────────────────────────────────

export interface PerfCycle {
  id: number
  cycleName: string
  cycleType: 'QUARTERLY' | 'MONTHLY' | 'ANNUAL'
  startDate: string
  endDate: string
  status: 'PREPARING' | 'ACTIVE' | 'SCORING' | 'CLOSED'
  selfEvalDeadline: string   // Day 6
  scoringDeadline: string    // Day 12
  resultDeadline: string     // Day 20
}

export interface PerfScoreTask {
  id: number
  cycleId: number
  targetEmpId: number
  targetEmpNo: string
  targetFlowerName: string
  targetDept: string
  evaluatorType: 'SELF' | 'MANAGER' | 'CROSS' | 'HRBP'
  status: 'PENDING' | 'SUBMITTED'
  score?: number
  submittedAt?: string
}

export interface PerfScoreResult {
  id: number
  cycleId: number
  empId: number
  empNo: string
  flowerName: string
  bizScore: number         // 业务维度
  orgScore: number         // 组织维度
  baseScore: number        // 底线维度
  compositeScore: number   // 综合分 = biz×60% + org×30% + base×10%
  gradeResult: 'S' | 'A' | 'B'
  rulingType?: string      // HRBP 裁定类型（分差≥40触发）
  rulingComment?: string
  status: 'DRAFT' | 'CONFIRMED' | 'RULED'
}

// ─── API ──────────────────────────────────────────────────────────────────────

/** 获取当前活跃绩效周期 */
export const getActiveCycle = () =>
  http.get<PerfCycle>('/perf/cycles/active')

/** 发起绩效周期（HRBP） */
export const startCycle = (data: Partial<PerfCycle>) =>
  http.post<void>('/perf/cycles', data)

/** 关闭绩效周期 */
export const closeCycle = (cycleId: number) =>
  http.post<void>(`/perf/cycles/${cycleId}/close`)

/** 获取我的待评分任务 */
export const getMyPendingTasks = (cycleId?: number) =>
  http.get<PerfScoreTask[]>('/perf/tasks/my', cycleId ? { cycleId } : {})

/** 提交评分（双盲，不可撤回） */
export const submitScore = (taskId: number, score: number) =>
  http.post<void>(`/perf/tasks/${taskId}/score`, null, { params: { score } })

/** 查询员工综合分结算结果 */
export const getScoreResult = (cycleId: number, empId: number) =>
  http.get<PerfScoreResult>(`/perf/results/${cycleId}/${empId}`)

/** 极端分差裁定（HRBP） */
export const submitRuling = (resultId: number, rulingType: string, comment: string) =>
  http.post<void>(`/perf/results/${resultId}/ruling`, null, { params: { rulingType, comment } })

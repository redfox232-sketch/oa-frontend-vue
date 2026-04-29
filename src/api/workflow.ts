import { http } from '@/utils/request'

// ─── Types ────────────────────────────────────────────────────────────────────

export interface TodoTask {
  taskId: string
  taskName: string
  processInstanceId: string
  processDefinitionKey: string
  businessKey: string
  title: string
  applicantName: string
  applicantEmpNo: string
  deptName: string
  createTime: string
  priority: number
  bizType?: string
  bizId?: number
}

export interface TaskActionRequest {
  taskId: string
  action: 'APPROVE' | 'REJECT' | 'TRANSFER' | 'COUNTERSIGN'
  comment?: string
  transferTo?: number
  countersignees?: number[]
}

export interface ApprovalHistory {
  stepName: string
  type: string
  status: string
  approvedBy: number[]
  rejectedBy: number[]
  comment?: string
  activatedAt?: string
  completedAt?: string
}

export interface FlowState {
  instanceId: string
  bizType: string
  bizId: number
  status: string
  currentStepIndex: number
  startedAt: string
  completedAt?: string
  rejectReason?: string
  steps: ApprovalHistory[]
}

export interface LeaveApplyRequest {
  leaveType: 'ANNUAL' | 'SICK' | 'PERSONAL' | 'MATERNITY' | 'MARRIAGE' | 'BEREAVEMENT'
  startDate: string
  endDate: string
  totalDays: number
  reason: string
  agentEmpNo?: string
}

export interface LeaveRecord {
  id: number
  applyNo: string
  leaveType: string
  startDate: string
  endDate: string
  days: number
  status: 'DRAFT' | 'PENDING' | 'APPROVED' | 'REJECTED' | 'CANCELLED'
  reason: string
  createTime: string
  processInstanceId?: string
}

export interface TripApplyRequest {
  destination: string
  startDate: string
  endDate: string
  days: number
  purpose: string
  estimatedCost: number
  agentId?: number
}

export interface TripRecord {
  id: number
  applyNo: string
  destination: string
  startDate: string
  endDate: string
  days: number
  purpose: string
  estimatedCost: number
  status: 'DRAFT' | 'PENDING' | 'APPROVED' | 'REJECTED' | 'CANCELLED'
  createTime: string
  processInstanceId?: string
}

// ─── 待办 & 审批操作 ──────────────────────────────────────────────────────────

/** 获取我的待办任务 */
export const getTodoTasks = () =>
  http.get<TodoTask[]>('/workflow/tasks/todo')

/** 审批操作（同意/拒绝/转交/加签） */
export const handleTask = (data: TaskActionRequest) =>
  http.post<void>('/workflow/tasks/action', data)

/** 获取流程审批历史 */
export const getApprovalHistory = (processInstanceId: string) =>
  http.get<ApprovalHistory[]>(`/workflow/tasks/history/${processInstanceId}`)

/** 【UAT】获取流程状态快照（可视化用） */
export const getFlowState = (processInstanceId: string) =>
  http.get<FlowState>(`/workflow/tasks/flow/${processInstanceId}`)

/** 【UAT】引擎运行统计 */
export const getEngineStats = () =>
  http.get<{ total: number; running: number; approved: number; rejected: number }>('/workflow/tasks/stats')

// ─── 请假申请 ─────────────────────────────────────────────────────────────────

/** 发起请假申请 */
export const applyLeave = (data: LeaveApplyRequest) =>
  http.post<LeaveRecord>('/workflow/process/leave', {
    leaveType: data.leaveType,
    startDate: data.startDate,
    endDate: data.endDate,
    days: data.totalDays,
    reason: data.reason,
  })

/** 查询我的请假记录 */
export const getMyLeaveRecords = () =>
  http.get<LeaveRecord[]>('/workflow/process/leave/my')

/** 获取请假申请详情 */
export const getLeaveDetail = (id: number) =>
  http.get<LeaveRecord>(`/workflow/process/leave/${id}`)

/** 撤回请假申请 */
export const cancelLeave = (id: number) =>
  http.post<void>(`/workflow/process/leave/${id}/cancel`, null, { params: { reason: '用户主动撤回' } })

// ─── 出差申请 ─────────────────────────────────────────────────────────────────

/** 发起出差申请 */
export const applyTrip = (data: TripApplyRequest) =>
  http.post<TripRecord>('/workflow/process/trip', data)

/** 查询我的出差记录 */
export const getMyTripRecords = () =>
  http.get<TripRecord[]>('/workflow/process/trip/my')

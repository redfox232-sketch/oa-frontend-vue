import { http } from '@/utils/request'

// ─── Types ────────────────────────────────────────────────────────────────────

export interface HcApplication {
  id: number
  appNo: string
  applicantId: number
  applicantName: string
  deptName: string
  positionCode: string
  sequenceType: 'Y' | 'J'
  hcCount: number          // 铁律：固定为1
  reason: string
  status: 'PENDING' | 'L5C1_REVIEW' | 'Z_L5_REVIEW' | 'APPROVED' | 'REJECTED' | 'HOLD'
  returnCount: number      // Y-L5C1退回次数，超2次自动升级Z-L5
  createdAt: string
  updatedAt: string
}

export interface HcApplyRequest {
  positionCode: string
  sequenceType: 'Y' | 'J'
  deptId: number
  reason: string
  expectEntryDate?: string
}

// ─── API ──────────────────────────────────────────────────────────────────────

/** 发起HC申请（铁律：hcCount=1） */
export const applyHc = (data: HcApplyRequest) =>
  http.post<HcApplication>('/hc/apply', data)

/** 查询我的HC工单列表 */
export const getMyHcApplications = () =>
  http.get<HcApplication[]>('/hc/my')

/** 获取HC工单详情 */
export const getHcDetail = (appNo: string) =>
  http.get<HcApplication>(`/hc/${appNo}`)

/** Y-L5C1退回工单（超2次自动升级Z-L5） */
export const returnHcByL5c1 = (appNo: string, comment: string) =>
  http.post<void>(`/hc/${appNo}/return`, null, { params: { comment } })

/** 审批通过 */
export const approveHc = (appNo: string, comment?: string) =>
  http.post<void>(`/hc/${appNo}/approve`, null, { params: { comment } })

/** 审批拒绝 */
export const rejectHc = (appNo: string, comment?: string) =>
  http.post<void>(`/hc/${appNo}/reject`, null, { params: { comment } })

/** 搁置工单 */
export const holdHc = (appNo: string, reason: string) =>
  http.post<void>(`/hc/${appNo}/hold`, null, { params: { reason } })

// ─── 花名册（D1：A/B/C/D 四表）──────────────────────────────────────────────

export interface RosterItem {
  employee_id: number
  emp_no: string
  flower_name: string
  role_code: string
  primary_role_code: string
  dispatch_role_code?: string
  sequence_type: 'Z' | 'Y' | 'J'
  grade_level: string
  dept_id: number
  status: number        // 0=ACTIVE 1=FROZEN 2=PENDING 3=RESIGNED
  entry_date: string
  table_type: 'A' | 'B' | 'C'
  is_dispatched?: boolean
  is_primary_role?: boolean
  dispatch_no?: string
  original_company_code?: string
  dispatch_company_code?: string
  // C表专属
  mount_id?: string
  mount_status?: string
}

export interface RosterPageResult {
  records: RosterItem[]
  total: number
  page: number
  size: number
  tableFilter: string
}

/** D1 花名册主查询（/roster/d-table，按角色自动路由） */
export const getDTable = (params: {
  page?: number
  size?: number
  tableType?: string
  empNo?: string
  keyword?: string
  status?: number
}) => http.get<RosterPageResult>('/roster/d-table', params as Record<string, unknown>)

/** D1 历史角色码（归档查询） */
export const getArchivedRoles = (empNo: string) =>
  http.get<Array<Record<string, unknown>>>(`/roster/archived-roles/${empNo}`)

// ─── 编制池 ────────────────────────────────────────────────────────────────

export interface PoolItem {
  id: number
  dept: string
  seq: string
  total: number
  used: number
  pending: number
  remaining: number
  usagePct: number
}

/** 编制池使用情况 */
export const getPool = (seq?: string) =>
  http.get<PoolItem[]>('/hc/pool', seq ? { seq } : {})

// ─── 编制大盘 ─────────────────────────────────────────────────────────────

export interface HcDashboard {
  totalLimit: number
  totalApproved: number
  totalActive: number
  totalPending: number
  totalVacant: number
  usagePct: number
  deptBreakdown: Array<{
    dept: string
    seq: string
    total: number
    active: number
    pending: number
    vacant: number
    usagePct: number
  }>
}

/** 编制大盘汇总 */
export const getDashboard = () => http.get<HcDashboard>('/hc/dashboard')

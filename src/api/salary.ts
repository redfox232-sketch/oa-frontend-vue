import { http } from '@/utils/request'

export interface SalEmployee {
  id: number
  empId: number
  empNo: string
  flowerName: string
  dept: string
  level: string
  baseSalary: number
  bonus: number
  grossPay: number
  netPay: number
  usdtAmount: string
  walletAddr: string
  status: string
  f1Score?: number
  perfGrade?: string
}

export interface PayrollCycle {
  month: string
  activeNode: number
  overdue: boolean
  usdtRate: string
  rateLockTime: string
  payDay: string
  empList: SalEmployee[]
}

/** 获取薪酬结算流水线 */
export const getPayroll = (month?: string) =>
  http.get<PayrollCycle>('/salary/payroll', month ? { month } : {})

/** 推进流水线节点 */
export const submitPayrollNode = (month: string, fromNode: number) =>
  http.post<void>('/salary/payroll/node/submit', null, { params: { month, fromNode } })

/** 获取打款审批列表 */
export const getPayments = (month?: string, status?: string) =>
  http.get<SalEmployee[]>('/salary/payments', { month, status } as Record<string, unknown>)

/** 审批通过单条打款 */
export const approvePayment = (id: number) =>
  http.post<void>(`/salary/payments/${id}/approve`)

/** 批量审批通过 */
export const batchApprovePayments = (ids: number[]) =>
  http.post<void>('/salary/payments/batch-approve', ids)

// ─── 奖金包管理 ───────────────────────────────────────────────────────────────

export interface BonusItem {
  id: number
  empNo: string
  flowerName: string
  dept: string
  level: string
  perfGrade: 'S' | 'A' | 'B'
  f1Score: number
  baseBonus: number
  coeff: number
  bonusAmount: number
  status: string
  gmApproved: boolean
}

/** 奖金包分配列表 */
export const getBonusList = (params: { month?: string; page?: number; size?: number }) =>
  http.get<{ records: BonusItem[]; total: number; totalPool: number; month: string }>(
    '/salary/bonus', params as Record<string, unknown>
  )

/** 奖金包汇总统计 */
export const getBonusSummary = (month?: string) =>
  http.get<Record<string, unknown>>('/salary/bonus/summary', month ? { month } : {})

/** GM奖金决策 */
export const allocateBonus = (id: number, amount: number, comment?: string) =>
  http.post<void>(`/salary/bonus/${id}/allocate`, null, { params: { amount, comment } })

/** 批量审批奖金包 */
export const batchApproveBonus = (ids: number[]) =>
  http.post<void>('/salary/bonus/batch-approve', ids)

// ─── 汇率管理 ─────────────────────────────────────────────────────────────────

export interface ExchangeRate {
  date: string
  rate: number
  change: number
  source: string
  lockedAt: string
}

/** 今日锁定汇率 */
export const getTodayRate = () =>
  http.get<Record<string, unknown>>('/salary/exchange/today')

/** 历史汇率（近30天） */
export const getExchangeHistory = (days?: number) =>
  http.get<ExchangeRate[]>('/salary/exchange/history', days ? { days } : {})

/** 套利预警记录 */
export const getArbitrageAlerts = () =>
  http.get<unknown[]>('/salary/exchange/arbitrage-alerts')

/** 查看USDT地址 */
export const getUsdtAddress = () =>
  http.get<Record<string, unknown>>('/salary/exchange/usdt/address')

/** 申请修改USDT地址 */
export const applyUsdtChange = (data: { newAddress: string; reason: string }) =>
  http.post<{ ticketNo: string; status: string }>('/salary/exchange/usdt/address/apply', data)


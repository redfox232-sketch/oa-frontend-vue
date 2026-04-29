import { http } from '@/utils/request'

// ─── Types ────────────────────────────────────────────────────────────────────

export interface ExpenseItem {
  id?: number
  expenseType: string           // MEAL / TRANSPORT / ACCOMMODATION / ENTERTAINMENT / OTHER
  amount: number
  invoiceNo?: string
  invoiceDate?: string
  description?: string
  invoiceUrl?: string
}

export interface ExpenseReport {
  id?: number
  reportNo?: string
  reportType: 'REIMBURSEMENT' | 'ADVANCE' | 'SETTLEMENT'
  title: string
  totalAmount?: number
  currency?: 'CNY' | 'USDT'
  status?: 'DRAFT' | 'PENDING' | 'APPROVED' | 'REJECTED' | 'PAID'
  applicantId?: number
  applyDate?: string
  processInstanceId?: string
  remark?: string
  items?: ExpenseItem[]
}

export interface InvoiceOcrResult {
  invoiceNo?: string
  invoiceDate?: string
  amount?: number
  vendor?: string
  invoiceType?: string
  ocrConfidence?: number
}

// ─── API ──────────────────────────────────────────────────────────────────────

/** 创建报销单（草稿） */
export const createExpenseReport = (data: Omit<ExpenseReport, 'id' | 'reportNo' | 'status'>) =>
  http.post<ExpenseReport>('/expense/reports', data)

/** 查询报销单列表 */
export const getExpenseReports = (params?: {
  status?: string
  reportType?: string
  myOnly?: boolean
  page?: number
  size?: number
}) => http.get<{ records: ExpenseReport[]; total: number }>('/expense/reports', params)

/** 获取报销单详情 */
export const getExpenseReport = (reportId: number) =>
  http.get<ExpenseReport>(`/expense/reports/${reportId}`)

/** 获取报销单明细 */
export const getExpenseItems = (reportId: number) =>
  http.get<ExpenseItem[]>(`/expense/reports/${reportId}/items`)

/** 提交报销单（发起审批流程） */
export const submitExpenseReport = (reportId: number) =>
  http.post<void>(`/expense/reports/${reportId}/submit`)

/** 撤回报销单（仅 PENDING 状态可撤，回退到 DRAFT） */
export const withdrawExpenseReport = (reportId: number) =>
  http.post<void>(`/expense/reports/${reportId}/withdraw`)

/** 上传发票（Multipart；返回文件 URL + OCR 识别结果） */
export const uploadInvoice = (file: File, onProgress?: (percent: number) => void) =>
  http.upload<{ fileUrl: string; ocr?: InvoiceOcrResult }>('/expense/invoices/upload', file, onProgress)

// 差旅申请
export const listTravelApply = (params?: any) => http.get<any>('/expense/travel/list', params)
export const createTravelApply = (data: any) => http.post<any>('/expense/travel/create', data)
export const getTravelDetail = (id: number) => http.get<any>(`/expense/travel/get-detail/${id}`)
export const approveTravel = (id: number) => http.post<void>(`/expense/travel/approve/${id}`, null)
export const rejectTravel = (id: number) => http.post<void>(`/expense/travel/reject/${id}`, null)

// 采购申请
export const listPurchaseApply = (params?: any) => http.get<any>('/expense/purchase/list', params)
export const createPurchaseApply = (data: any) => http.post<any>('/expense/purchase/create', data)
export const getPurchaseDetail = (id: number) => http.get<any>(`/expense/purchase/get-detail/${id}`)
export const approvePurchase = (id: number) => http.post<void>(`/expense/purchase/approve/${id}`, null)
export const rejectPurchase = (id: number) => http.post<void>(`/expense/purchase/reject/${id}`, null)

// 合同管理
export const listContractTemplates = (params?: any) => http.get<any>('/expense/legal-contract/templates', params)
export const createContractTemplate = (data: any) => http.post<any>('/expense/legal-contract/template', data)
export const updateContractTemplate = (id: number, data: any) => http.put<any>(`/expense/legal-contract/template/${id}`, data)
export const generateContract = (data: any) => http.post<any>('/expense/legal-contract/generate', data)
export const signContract = (data: any) => http.post<any>('/expense/legal-contract/sign', data)

// 报销申请审批
export const listReimbursement = (params?: any) => http.get<any>('/expense/reimbursement/list', params)
export const getReimbursementDetail = (id: number) => http.get<any>(`/expense/reimbursement/get-detail/${id}`)
export const approveReimbursement = (id: number) => http.post<void>(`/expense/reimbursement/approve/${id}`, null)
export const rejectReimbursement = (id: number) => http.post<void>(`/expense/reimbursement/reject/${id}`, null)
export const createReimbursement = (data: any) => http.post<any>('/expense/reimbursement/create', data)

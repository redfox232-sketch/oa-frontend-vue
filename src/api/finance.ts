import { http } from '@/utils/request'

export const getPayrollPipelineList = (params?: Record<string, unknown>) =>
  http.get('/payroll-pipeline/list', params)

export const createPayrollPipeline = (data: Record<string, unknown>) =>
  http.post('/payroll-pipeline/create', data)

export const signPipelineGm = (pipelineNo: string) =>
  http.post(`/payroll-pipeline/${pipelineNo}/sign-gm`)

export const signPipelineFin = (pipelineNo: string) =>
  http.post(`/payroll-pipeline/${pipelineNo}/sign-fin`)

export const releasePipeline = (pipelineNo: string) =>
  http.post(`/payroll-pipeline/${pipelineNo}/release`)

export const initUsdtDualSign = (requestId: string) =>
  http.post(`/usdt-dual-sign/init/${requestId}`)

export const signUsdt = (requestId: string | number, _role?: string) =>
  http.post(`/usdt-dual-sign/sign/${requestId}`)

export const getUsdtDualSignStatus = (requestId: string) =>
  http.get(`/usdt-dual-sign/status/${requestId}`)

export const getUsdtChangeList = (params?: Record<string, unknown>) =>
  http.get('/usdt-change/list', params)

export const submitUsdtChange = (data: Record<string, unknown>) =>
  http.post('/usdt-change/submit', data)

export const getUsdtChangeDetail = (requestId: string) =>
  http.get(`/usdt-change/${requestId}/detail`)

export const voteUsdtChange = (requestId: string, data: Record<string, unknown>) =>
  http.post(`/usdt-change/${requestId}/vote`, data)

export const getPendingUsdtChanges = () =>
  http.get('/usdt-change/pending-for-me')

export const getPayrollPipeline = (month?: string) =>
  http.get('/payroll-pipeline/list', month ? { month } : {})
export const advancePipelineNode = (month: string, node: number) =>
  signPipelineGm(month)
export const getUsdtDualSignList = (params?: Record<string, unknown>) =>
  http.get('/dual-sign/pending', params)
export const getUsdtChanges = getUsdtChangeList
export const approveUsdtChange = (id: number) =>
  http.post(`/usdt-change/${id}/vote`, { vote: 'approve' })
export const rejectUsdtChange = (id: number, reason: string) =>
  http.post(`/usdt-change/${id}/vote`, { vote: 'reject', reason })

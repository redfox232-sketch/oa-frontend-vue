import { http } from '@/utils/request'

export const getApprovalChainRecords = (params?: Record<string, unknown>) =>
  http.get('/workflow/approval-chain/records', params)

export const resolveApprovalChain = (orgId: string) =>
  http.get(`/workflow/approval-chain/resolve/${orgId}`)

export const advanceApprovalChain = (processInstanceId: string) =>
  http.post(`/workflow/approval-chain/advance/${processInstanceId}`)

export const getApprovalChainHistory = (processInstanceId: string) =>
  http.get(`/workflow/approval-chain/history/${processInstanceId}`)

export const getMyApprovalTasks = () =>
  http.get('/workflow/approval-chain/my-tasks')

export const getFormTemplates = (params?: Record<string, unknown>) =>
  http.get('/workflow/approval-form-template/list', params)

export const getFormTemplateByTicketType = (params?: Record<string, unknown>) =>
  http.get('/workflow/approval-form-template/get-by-ticket-type', params)

export const updateFormTemplate = (id: number, data: Record<string, unknown>) =>
  http.post(`/workflow/approval-form-template/update/${id}`, data)

export const previewFormTemplate = (id: number) =>
  http.get(`/workflow/approval-form-template/preview/${id}`)

export const getApprovalGroups = (params?: Record<string, unknown>) =>
  http.get('/workflow/approval-group/list', params)

export const getApprovalGroupDetail = (id: number) =>
  http.get(`/workflow/approval-group/get-detail/${id}`)

export const createApprovalGroup = (data: Record<string, unknown>) =>
  http.post('/workflow/approval-group/create', data)

export const addGroupMember = (groupId: number, employeeId: string) =>
  http.post(`/workflow/approval-group/add-member/${groupId}/${employeeId}`)

export const removeGroupMember = (groupId: number, employeeId: string) =>
  http.post(`/workflow/approval-group/remove-member/${groupId}/${employeeId}`)

export const deactivateApprovalGroup = (id: number) =>
  http.post(`/workflow/approval-group/deactivate/${id}`)

export const batchApprove = (data: Record<string, unknown>) =>
  http.post('/workflow/batch-approve/batch-approve', data)

export const getPendingBatchApprove = () =>
  http.get('/workflow/batch-approve/pending')

export const getProxyApprovals = (params?: Record<string, unknown>) =>
  http.get('/workflow/proxy-approval/active', params)

export const getProxyHistory = (params?: Record<string, unknown>) =>
  http.get('/workflow/proxy-approval/history', params)

export const grantProxy = (data: Record<string, unknown>) =>
  http.post('/workflow/proxy-approval/grant', data)

export const revokeProxy = (dataOrId: Record<string, unknown> | number) =>
  http.post('/workflow/proxy-approval/revoke', typeof dataOrId === 'number' ? { id: dataOrId } : dataOrId)

export const approveAsProxy = (data: Record<string, unknown>) =>
  http.post('/workflow/proxy-approval/approve-as-proxy', data)

export const getChainTemplates = (params?: Record<string, unknown>) =>
  http.get('/workflow/chain-template/list', params)

export const getChainTemplateDetail = (id: number) =>
  http.get(`/workflow/chain-template/get-detail/${id}`)

export const createChainTemplate = (data: Record<string, unknown>) =>
  http.post('/workflow/chain-template/create', data)

export const updateChainTemplate = (id: number, data: Record<string, unknown>) =>
  http.post(`/workflow/chain-template/update/${id}`, data)

export const activateChainTemplate = (id: number) =>
  http.post(`/workflow/chain-template/activate/${id}`)

export const deprecateChainTemplate = (id: number) =>
  http.post(`/workflow/chain-template/deprecate/${id}`)

export const getApprovalChains = getApprovalChainRecords
export const createApprovalChain = (data: Record<string, unknown>) =>
  http.post('/workflow/chain-template/create', data)
export const updateApprovalChain = (id: number, data: Record<string, unknown>) =>
  http.post(`/workflow/chain-template/update/${id}`, data)
export const deleteApprovalChain = (id: number) =>
  http.post(`/workflow/approval-group/deactivate/${id}`)
export const createFormTemplate = (data: Record<string, unknown>) =>
  http.post('/workflow/chain-template/create', data)
export const createProxyApproval = grantProxy

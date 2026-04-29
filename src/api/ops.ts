import { http } from '@/utils/request'

export const getDeviceLifecycle = (params?: Record<string, unknown>) =>
  http.get('/hr/devices', params)

export const updateDeviceLifecycle = (id: number, data: Record<string, unknown>) =>
  http.put(`/hr/devices/${id}`, data)

export const getDispatchRoleCodes = (empNoOrParams?: string | Record<string, unknown>) => {
  if (typeof empNoOrParams === 'string') return http.get(`/dispatch-role-code/by-employee/${empNoOrParams}`)
  return http.get('/dispatch-role-code/list-by-status', empNoOrParams)
}

export const getActiveDispatchRoleCode = (empNo: string) =>
  http.get(`/dispatch-role-code/active/${empNo}`)

export const getDispatchRoleCodesByStatus = (params?: Record<string, unknown>) =>
  http.get('/dispatch-role-code/list-by-status', params)

export const getEidList = (params?: Record<string, unknown>) =>
  http.get('/eid/list', params)

export const batchQueryEid = (params?: Record<string, unknown>) =>
  http.get('/eid/batch-query', params)

export const checkEidExists = (params?: Record<string, unknown>) =>
  http.get('/eid/exists', params)

export const getAliasList = (params?: Record<string, unknown>) =>
  http.get('/alias-name/history', params)

export const checkAlias = (params?: Record<string, unknown>) =>
  http.get('/alias-name/check', params)

export const changeAlias = (data: Record<string, unknown>) =>
  http.post('/alias-name/change', data)

export const approveAlias = (logId: number) =>
  http.post(`/alias-name/approve/${logId}`)

export const getAliasStats = () =>
  http.get('/alias-name/stats')

export const getDisplayName = (params?: Record<string, unknown>) =>
  http.get('/alias-name/display-name', params)

export const updateDispatchRoleCode = (id: number, data: Record<string, unknown>) =>
  http.post(`/dispatch-role-code/update/${id}`, data)
export const createAlias = (data: Record<string, unknown>) =>
  changeAlias(data)
export const deleteAlias = (id: number) =>
  http.post(`/alias-name/approve/${id}`)
export const issueEid = (data: Record<string, unknown>) =>
  http.post('/eid/issue', data)
export const revokeEid = (id: number) =>
  http.post(`/eid/revoke/${id}`)

import { http } from '@/utils/request'

export const getAuditChainVerify = () =>
  http.get('/api/audit-chain/verify')

export const getAuditChainStats = () =>
  http.get('/api/audit-chain/stats')

export const searchAuditChain = (params?: Record<string, unknown>) =>
  http.get('/api/audit-chain/search', params)

export const exportAuditChain = (params?: Record<string, unknown>) =>
  http.get('/api/audit-chain/export', params)

export const getTotpRecoveryStatus = (requestId: string) =>
  http.get(`/api/totp-recovery/get-recovery-status/${requestId}`)

export const initTotpRecovery = (employeeId: string) =>
  http.post(`/api/totp-recovery/init-recovery/${employeeId}`)

export const approveTotpRecovery = (requestId: string) =>
  http.post(`/api/totp-recovery/approve-recovery/${requestId}`)

export const resetTotpRecovery = (requestId: string) =>
  http.post(`/api/totp-recovery/reset-totp/${requestId}`)

export const getIdentity = (params?: Record<string, unknown>) =>
  http.get('/api/identity/get-identity', params)

export const searchIdentity = (params?: Record<string, unknown>) =>
  http.get('/api/identity/search-identity', params)

export const checkAlias = (params?: Record<string, unknown>) =>
  http.get('/api/identity/check-alias', params)

export const getSessionInfo = () =>
  http.get('/api/session/info')

export const createSession = (data: Record<string, unknown>) =>
  http.post('/api/session/create', data)

export const invalidateSession = (data?: Record<string, unknown>) =>
  http.post('/api/session/invalidate', data)

export const invalidateAllSessions = () =>
  http.post('/api/session/invalidate-all')

export const getWhistleblowerReports = (params?: Record<string, unknown>) =>
  http.get('/whistleblower/list', params)

export const createWhistleblowerReport = (data: Record<string, unknown>) =>
  http.post('/whistleblower/submit', data)

export const queryWhistleblower = (caseNo: string) =>
  http.get(`/whistleblower/query/${caseNo}`)

export const getPermissionConfig = (params?: Record<string, unknown>) =>
  http.get('/api/perm-config/roles', params)

export const getPermConfigRole = (roleCode: string) =>
  http.get(`/api/perm-config/role/${roleCode}`)

export const updatePermissionConfig = (data: Record<string, unknown>) =>
  http.post('/api/perm-config/role', data)

export const getDataScopes = (params?: Record<string, unknown>) =>
  http.get('/api/data-scope/accessible-depts', params)

export const getGlobalAccess = () =>
  http.get('/api/data-scope/global-access')

export const getDataScopeList = (params?: Record<string, unknown>) =>
  http.get('/api/perm-config/data-scope/list', params)

export const updateDataScope = (scopeId: number, data: Record<string, unknown>) =>
  http.put(`/api/perm-config/data-scope/${scopeId}`, data)

export const getTotpRecoveryRequests = (params?: Record<string, unknown>) =>
  http.get('/api/totp-recovery/init-recovery/list', params)
export const rejectTotpRecovery = (requestId: string) =>
  http.post(`/api/totp-recovery/reset-totp/${requestId}`)
export const getIdentityList = searchIdentity
export const verifyIdentity = (id: string) =>
  http.get('/api/identity/get-identity', { id })
export const getSessionList = (params?: Record<string, unknown>) =>
  http.get('/api/session/info', params)
export const killSession = (sessionId: string) =>
  invalidateSession({ sessionId })
export const getAuditChain = searchAuditChain
export const verifyAuditChain = getAuditChainVerify

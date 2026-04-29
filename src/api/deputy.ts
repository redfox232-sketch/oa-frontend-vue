import { http } from '@/utils/request'

export const getDeputyTokens = (params?: Record<string, unknown>) =>
  http.get('/api/deputy-token/list-by-principal', params)

export const grantDeputyToken = (params: Record<string, unknown>) =>
  http.get('/api/deputy-token/grant', params)

export const revokeDeputyToken = (tokenId: number) =>
  http.post(`/api/deputy-token/revoke/${tokenId}`)

export const cascadeRevokeDeputyToken = (params?: Record<string, unknown>) =>
  http.get('/api/deputy-token/cascade-revoke', params)

export const getDeputyPermCatalog = () =>
  http.get('/api/deputy-permission/catalog')

export const createDeputyPermCatalog = (data: Record<string, unknown>) =>
  http.post('/api/deputy-permission/catalog', data)

export const updateDeputyPermCatalog = (id: number, data: Record<string, unknown>) =>
  http.put(`/api/deputy-permission/catalog/${id}`, data)

export const deleteDeputyPermCatalog = (id: number) =>
  http.delete(`/api/deputy-permission/catalog/${id}`)

export const canPerformDeputy = (params: Record<string, unknown>) =>
  http.get('/api/deputy-permission/can-perform', params)

export const suspendDeputyPermission = (data: Record<string, unknown>) =>
  http.post('/api/deputy-permission/suspend', data)

export const revokeDeputyPermission = (data: Record<string, unknown>) =>
  http.post('/api/deputy-permission/revoke', data)

export const createDeputyToken = grantDeputyToken
export const getDeputyPermissions = getDeputyPermCatalog
export const updateDeputyPermission = (id: number, data: Record<string, unknown>) =>
  updateDeputyPermCatalog(id, data)

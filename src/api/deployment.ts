import { http } from '@/utils/request'

export const getUserRoleCodes = (params?: { eid?: string; includeArchived?: boolean }) =>
  http.get('/api/deployment/get-user-role-codes', params as Record<string, unknown>)

export const deployEmployee = (employeeId: string, fromOrgId: string, toOrgId: string) =>
  http.get(`/api/deployment/deploy/${employeeId}/${fromOrgId}/${toOrgId}`)

export const recallDeployment = (deploymentOrderId: string, reason?: string) =>
  http.get(`/api/deployment/recall/${deploymentOrderId}`, reason ? { reason } : {})

export const configureDispatchPermission = (roleCodeId: string, matrix: unknown) =>
  http.post(`/api/deployment/configure-dispatch-permission/${roleCodeId}`, matrix)

export const getPendingRoleCode = (orderId: string) =>
  http.get(`/api/deployment/get-pending-role-code/${orderId}`)

export const getDeployments = (params?: Record<string, unknown>) =>
  http.get('/api/deployment/list', params as Record<string, unknown>)
export const createDeployment = (data: Record<string, unknown>) =>
  deployEmployee(data.employeeId as string, data.fromOrgId as string, data.toOrgId as string)

import { http } from '@/utils/request'

export const initiateTermination = (empId: string, data?: Record<string, unknown>) =>
  http.post(`/hr/termination/${empId}/initiate`, data)

export const createDualSignTicket = (empId: string, data?: Record<string, unknown>) =>
  http.post(`/hr/termination/${empId}/dual-sign-ticket`, data)

export const freezeTerminationRole = (empId: string) =>
  http.post(`/hr/termination/${empId}/freeze-role`)

export const releaseTerminationHc = (empId: string) =>
  http.post(`/hr/termination/${empId}/release-hc`)

export const archiveTermination = (empId: string) =>
  http.post(`/hr/termination/${empId}/archive`)

export const startTerminationExec = (empId: string) =>
  http.post(`/termination-exec/start-execution/${empId}`)

export const getTerminationExecTimeline = (empId: string) =>
  http.get(`/termination-exec/timeline/${empId}`)

export const applyResignationFreeze = (data: Record<string, unknown>) =>
  http.post('/resignation-freeze/apply', data)

export const revokeResignationFreeze = (data: Record<string, unknown>) =>
  http.post('/resignation-freeze/revoke', data)

export const getResignationFreezeHistory = (empNo: string) =>
  http.get(`/resignation-freeze/history/${empNo}`)

export const startProbation = (data: Record<string, unknown>) =>
  http.post('/probation/start', data)

export const getProbationList = (empNoOrParams?: string | Record<string, unknown>) => {
  if (typeof empNoOrParams === 'string') return http.get(`/probation/list/${empNoOrParams}`)
  return http.get('/probation/expiring-soon')
}

export const getExpiringSoonProbation = () =>
  http.get('/probation/expiring-soon')

export const getProbationStats = () =>
  http.get('/probation/stats')

export const passProbation = (empNo: string) =>
  http.post(`/probation/pass/${empNo}`)

export const failProbation = (empNo: string) =>
  http.post(`/probation/fail/${empNo}`)

export const extendProbation = (empNo: string) =>
  http.post(`/probation/extend/${empNo}`)

export const getTerminationCases = (params?: Record<string, unknown>) =>
  http.get('/hr/termination/list', params)
export const createTermination = (data: Record<string, unknown>) =>
  initiateTermination(data.empId as string, data)
export const getTerminationExecList = (params?: Record<string, unknown>) =>
  http.get('/termination-exec/list', params)
export const executeTermination = (id: number, data?: Record<string, unknown>) =>
  startTerminationExec(String(id))
export const getResignationFreezes = (params?: Record<string, unknown>) =>
  http.get('/resignation-freeze/list', params)
export const freezeResignation = (data: Record<string, unknown>) =>
  applyResignationFreeze(data)
export const unfreezeResignation = (id: number) =>
  revokeResignationFreeze({ id })
export const updateProbation = (id: number, data: Record<string, unknown>) =>
  extendProbation(String(id))
export const confirmProbation = (id: number) =>
  passProbation(String(id))

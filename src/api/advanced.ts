import { http } from '@/utils/request'

export const getTeamHealthDashboard = (params?: Record<string, unknown>) =>
  http.get('/team-health/dashboard', params)

export const getTeamHealthTurnover = (params?: Record<string, unknown>) =>
  http.get('/team-health/turnover', params)

export const getTeamHealthAlerts = (params?: Record<string, unknown>) =>
  http.get('/team-health/alerts', params)

export const getLowScoreAlert = (params?: Record<string, unknown>) =>
  http.get('/team-health/low-score-alert', params)

export const applySuspend = (data: Record<string, unknown>) =>
  http.post('/hr/suspension/apply', data)

export const getSuspendList = (empNoOrParams?: string | Record<string, unknown>) => {
  if (typeof empNoOrParams === 'string') return http.get(`/hr/suspension/list/${empNoOrParams}`)
  return http.get('/hr/suspension/pending-gm')
}

export const getPendingGmSuspend = () =>
  http.get('/hr/suspension/pending-gm')

export const gmApproveSuspend = (applicationId: number) =>
  http.post(`/hr/suspension/${applicationId}/gm-approve`)

export const hrbpApproveSuspend = (applicationId: number) =>
  http.post(`/hr/suspension/${applicationId}/hrbp-approve`)

export const cancelSuspend = (applicationId: number) =>
  http.post(`/hr/suspension/${applicationId}/cancel`)

export const getCrossRegionList = (params?: Record<string, unknown>) =>
  http.get('/api/cross-region-token', params)

export const getAbcdRanking = (params?: Record<string, unknown>) =>
  http.get('/abcd-table/d-table', params)

export const getAbcdATable = (params?: Record<string, unknown>) =>
  http.get('/abcd-table/a-table', params)

export const getAbcdBTable = (params?: Record<string, unknown>) =>
  http.get('/abcd-table/b-table', params)

export const getAbcdCTable = (params?: Record<string, unknown>) =>
  http.get('/abcd-table/c-table', params)

export const getAbcdStats = () =>
  http.get('/abcd-table/stats')

export const getCLineList = (params?: Record<string, unknown>) =>
  http.get('/c-line-registry/list', params)

export const getCLineDetail = (params?: Record<string, unknown>) =>
  http.get('/c-line-registry/detail', params)

export const registerCLine = (data: Record<string, unknown>) =>
  http.post('/c-line-registry/register', data)

export const getTalentProfile = (empId: number) =>
  http.get(`/talent-profile/${empId}`)

export const getTalentGradeHistory = (empId: number) =>
  http.get(`/talent-profile/${empId}/grade-history`)

export const getTalentScoreTrend = (empId: number) =>
  http.get(`/talent-profile/${empId}/score-trend`)

export const getHighPotentialTalent = (params?: Record<string, unknown>) =>
  http.get('/talent-profile/high-potential', params)

export const getTalentStats = () =>
  http.get('/talent-profile/stats')

export const getTickets = (params?: Record<string, unknown>) =>
  http.get('/workflow/approval-ticket-adv/list', params)

export const createTicket = (data: Record<string, unknown>) =>
  http.post('/workflow/approval-ticket-adv/create', data)

export const getTicketDetail = (id: number) =>
  http.get(`/workflow/approval-ticket-adv/${id}`)

export const getTeamHealth = getTeamHealthDashboard
export const createSuspend = applySuspend
export const liftSuspend = (id: number) =>
  cancelSuspend(id)
export const applyCrossRegion = (data: Record<string, unknown>) =>
  http.post('/api/cross-region-token/apply', data)
export const getTalentList = getHighPotentialTalent
export const getCLineData = getCLineList

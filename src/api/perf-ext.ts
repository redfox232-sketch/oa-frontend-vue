import { http } from '@/utils/request'

export const getCompositeScore = (eid: string) =>
  http.get(`/score-engine/composite/${eid}`)

export const lockCompositeScore = (data: Record<string, unknown>) =>
  http.post('/score-engine/composite/lock', data)

export const submitSixtyScore = (data: Record<string, unknown>) =>
  http.post('/score-engine/submit/sixty', data)

export const submitThirtyScore = (data: Record<string, unknown>) =>
  http.post('/score-engine/submit/thirty', data)

export const submitTenScore = (data: Record<string, unknown>) =>
  http.post('/score-engine/submit/ten', data)

export const submitSelfEval = (data: Record<string, unknown>) =>
  http.post('/score-engine/submit/self-eval', data)

export const getAdminScores = (params?: Record<string, unknown>) =>
  http.get('/admin-score/list', params)

export const batchAdminScore = (data: Record<string, unknown>) =>
  http.post('/admin-score/batch', data)

export const blindAdminScore = (data: Record<string, unknown>) =>
  http.post('/admin-score/blind-score', data)

export const approveAdminScore = (id: number) =>
  http.post(`/admin-score/approve/${id}`)

export const getAdminScoreStats = (cycleId: string) =>
  http.get(`/admin-score/stats/${cycleId}`)

export const getGradeChangeDashboard = () =>
  http.get('/grade-change/dashboard')

export const getGradeChangeCandidates = (params?: Record<string, unknown>) =>
  http.get('/grade-change/candidates', params)

export const applyGradeChange = (data: Record<string, unknown>) =>
  http.post('/grade-change/apply', data)

export const promoteGrade = (data: Record<string, unknown>) =>
  http.post('/grade-change/promote', data)

export const demoteGrade = (data: Record<string, unknown>) =>
  http.post('/grade-change/demote', data)

export const approveGradeChange = (data: Record<string, unknown>) =>
  http.post('/grade-change/review', data)

export const getMonthlyComments = (empNoOrParams?: string | Record<string, unknown>) => {
  if (typeof empNoOrParams === 'string') return http.get(`/monthly-comment/list/${empNoOrParams}`)
  return http.get('/monthly-comment/my')
}

export const getMyMonthlyComments = () =>
  http.get('/monthly-comment/my')

export const submitMonthlyComment = (data: Record<string, unknown>) =>
  http.post('/monthly-comment/add', data)

export const deleteMonthlyComment = (id: number) =>
  http.delete(`/monthly-comment/${id}`)

export const getMonthlyCommentStats = () =>
  http.get('/monthly-comment/stats')

export const submitAdminScore = (data: Record<string, unknown>) =>
  batchAdminScore(data)
export const getGradeChanges = getGradeChangeCandidates
export const getScoreEngineConfig = (params?: Record<string, unknown>) =>
  http.get('/score-engine/composite/config', params)
export const updateScoreEngineConfig = (data: Record<string, unknown>) =>
  lockCompositeScore(data)
export const runScoreEngine = (period: string) =>
  http.post('/score-engine/composite/lock', { period })

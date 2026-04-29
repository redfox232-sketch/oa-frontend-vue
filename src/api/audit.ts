import { http } from '@/utils/request'

// ─── Types ────────────────────────────────────────────────────────────────────

export interface AuditLog {
  id: number
  eventTime: string
  operator: string
  eventType: string
  ip: string
  description: string
  hash: string
  chainOk: boolean
}

export interface AuditAlert {
  id: number
  alertTime: string
  severity: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL'
  alertType: string
  description: string
  target: string
  status: 'OPEN' | 'RESOLVED'
}

export interface PenetrationEmployee {
  id: number
  empNo: string
  flowerName: string
  seq: string
  positionCode: string
  level: string
  perfGrade: string
  dept: string
  baseSalary: number
  tableType: string
}

// ─── API ──────────────────────────────────────────────────────────────────────

/** 审计日志（J1）哈希链查询 */
export const getAuditLogs = (params: {
  page?: number
  size?: number
  eventType?: string
  operator?: string
  startTime?: string
  endTime?: string
}) => http.get<{ records: AuditLog[]; total: number }>('/audit/logs', params as Record<string, unknown>)

/** 告警中心 */
export const getAlerts = (params: {
  page?: number
  size?: number
  severity?: string
  status?: string
}) => http.get<{ records: AuditAlert[]; total: number; openCount: number }>(
  '/audit/alerts', params as Record<string, unknown>
)

/** HRBP穿透看板（J2）— 后端路径 /api/penetration/overview（含 context-path /api/v1） */
export const getPenetration = (params: {
  page?: number
  size?: number
  seq?: string
  dept?: string
}) => http.get<{ records: PenetrationEmployee[]; total: number }>(
  '/api/penetration/overview', params as Record<string, unknown>
)

/** 处置告警 */
export const resolveAlert = (id: number, comment?: string) =>
  http.post<void>(`/audit/alerts/${id}/resolve`, null, { params: { comment } })

/** 近7日告警趋势 */
export const getAlertTrend = () =>
  http.get<{ dates: string[]; critical: number[]; high: number[]; medium: number[] }>('/audit/alert-trend')

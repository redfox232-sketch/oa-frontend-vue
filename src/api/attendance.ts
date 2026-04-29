import { http } from '@/utils/request'

// ─── Types ────────────────────────────────────────────────────────────────────

export interface AttRecord {
  id: number
  userId: number
  checkMethod: 'APP' | 'PC' | 'DEVICE' | 'SUPPLEMENT'
  checkType: 'SIGN_IN' | 'SIGN_OUT'
  checkTime: string
  latitude?: number
  longitude?: number
  clientIp?: string
  deviceId?: string
  isSupplement: boolean
  status: 'NORMAL' | 'LATE' | 'EARLY' | 'ABSENT' | 'PENDING_APPROVE'
  remark?: string
}

export interface AttMonthReport {
  month: string
  totalDays: number
  normalDays: number
  lateDays: number
  earlyDays: number
  absentDays: number
  leaveDays: number
  overtimeHours: number
  records: AttRecord[]
}

// ─── API ──────────────────────────────────────────────────────────────────────

/** APP GPS 打卡 */
export const checkInByApp = (latitude: number, longitude: number) =>
  http.post<AttRecord>('/attendance/checkin/app', null, { params: { latitude, longitude } })

/** PC 内网打卡 */
export const checkInByPc = () =>
  http.post<AttRecord>('/attendance/checkin/pc')

/** 获取今日打卡记录 */
export const getTodayRecords = () =>
  http.get<AttRecord[]>('/attendance/checkin/today')

/** 获取某月考勤记录（格式：2026-04） */
export const getMonthlyRecords = (month: string) =>
  http.get<AttRecord[]>('/attendance/checkin/monthly', { month })

/** 获取考勤报表（月度汇总） */
export const getAttendanceReport = (params: { month: string; deptId?: number }) =>
  http.get<AttMonthReport[]>('/attendance/reports', params as Record<string, unknown>)

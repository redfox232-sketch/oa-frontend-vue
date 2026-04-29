import { http } from '@/utils/request'

// ─── Types ────────────────────────────────────────────────────────────────────

export interface KpiCard {
  label: string
  value: number
  suffix: string
  trend: string
  trendType: 'up' | 'down' | 'warning' | 'normal'
}

export interface PerfDistribution {
  S: { count: number; pct: number }
  A: { count: number; pct: number }
  B: { count: number; pct: number }
  total: number
  sCapAlert: boolean
  sCapLimit: number
}

export interface TrendPoint {
  month: string
  count?: number
  rate?: number
  limit?: number
  alert?: boolean
}

// ─── API ──────────────────────────────────────────────────────────────────────

/** KPI指标卡 */
export const getKpi = () => http.get<KpiCard[]>('/stats/kpi')

/** 绩效等级分布 */
export const getPerfDistribution = (cycleId?: string) =>
  http.get<PerfDistribution>('/stats/perf-distribution', cycleId ? { cycleId } : {})

/** HC编制使用趋势 */
export const getHcTrend = () => http.get<TrendPoint[]>('/stats/hc-trend')

/** 各模块操作量统计 */
export const getModuleActivity = () =>
  http.get<Array<{ module: string; count: number; level: string; message: string }>>('/stats/module-activity')

/** 三序列人员分布 */
export const getSeqDistribution = () =>
  http.get<Array<{ seq: string; name: string; count: number; pct: number }>>('/stats/seq-distribution')

/** 离职率趋势 */
export const getTurnoverTrend = () => http.get<TrendPoint[]>('/stats/turnover-trend')

/** 近30日各模块操作量趋势（折线图） */
export const getModuleTrend = () =>
  http.get<{ days: string[]; perf: number[]; salary: number[]; hr: number[]; approval: number[] }>('/stats/module-trend')

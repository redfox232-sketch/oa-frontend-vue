/**
 * 绩效业务逻辑纯函数
 * 这些函数与 Vue 响应式无关，可独立测试。
 */

/**
 * 6-3-1 综合分计算
 * 自评权重永久锁定为 0%，综合分 = 业务×60% + 组织×30% + 底线×10%
 */
export function calcComposite(biz: number, org: number, base: number): number {
  return +(biz * 0.6 + org * 0.3 + base * 0.1).toFixed(2)
}

/**
 * 从岗位码解析职级层级
 * 'Y-L4A1' → 4, 'J-L3A2' → 3, 'L6' → 6, 'Z-L5A1' → 5
 */
export function gradeLevelFromCode(positionCode: string): number {
  const m = positionCode.match(/L(\d)/)
  return m ? parseInt(m[1], 10) : 1
}

/**
 * 从序列类型返回对应主色
 */
export function seqColorFromType(seq: string): string {
  if (seq === 'Z') return '#3b82f6'
  if (seq === 'J') return '#f97316'
  return '#f59e0b'
}

/** 绩效等级分布校验结果 */
export interface GradeValidationResult {
  valid: boolean
  errors: string[]
}

/**
 * 校验 6-3-1 等级分布规则
 * S ≤ 60%，A ≤ 30%，B ≥ 10%
 */
export function validateGradeDistribution(grades: string[]): GradeValidationResult {
  const total = grades.length
  if (total === 0) return { valid: false, errors: ['无评分数据'] }

  const sCount = grades.filter(g => g === 'S').length
  const aCount = grades.filter(g => g === 'A').length
  const bCount = grades.filter(g => g === 'B').length
  const sPct = (sCount / total) * 100
  const aPct = (aCount / total) * 100
  const bPct = (bCount / total) * 100

  const errors: string[] = []
  if (sPct > 60) errors.push(`S级比例 ${sPct.toFixed(1)}% 超过上限 60%`)
  if (aPct > 30) errors.push(`A级比例 ${aPct.toFixed(1)}% 超过上限 30%`)
  if (bPct < 10) errors.push(`B级比例 ${bPct.toFixed(1)}% 低于下限 10%`)

  return { valid: errors.length === 0, errors }
}

/** 奖金分配记录 */
export interface BonusRecord {
  id: number
  f1Score: number
}

/** 奖金分配结果 */
export interface BonusAllocation extends BonusRecord {
  allocationRatio: number
  bonusAmount: number
}

/**
 * 按 F1 综合分比例分配奖金池
 * 任何 f1Score ≤ 0 的记录不参与分配
 */
export function calcBonusAllocation(records: BonusRecord[], totalBudget: number): BonusAllocation[] {
  const scoreSum = records.reduce((s, r) => s + Math.max(r.f1Score, 0), 0)
  if (scoreSum === 0) return records.map(r => ({ ...r, allocationRatio: 0, bonusAmount: 0 }))

  return records.map(r => {
    const ratio = r.f1Score > 0 ? r.f1Score / scoreSum : 0
    return {
      ...r,
      allocationRatio: +ratio.toFixed(4),
      bonusAmount: Math.round(totalBudget * ratio),
    }
  })
}

/**
 * 根据岗位码判断是否有评语权限（L2A1 及以上，排除 L2A2）
 * 规则：层级 >= 2 且 positionCode 不含 'A2' 后缀
 */
export function canWriteComment(positionCode: string): boolean {
  const level = gradeLevelFromCode(positionCode)
  if (level < 2) return false
  if (level === 2 && /L2A2/.test(positionCode)) return false
  return true
}

/**
 * 根据岗位码判断是否有三维评分权限（L3A1 及以上，排除 L3A2）
 */
export function canScore(positionCode: string): boolean {
  const level = gradeLevelFromCode(positionCode)
  if (level < 3) return false
  if (level === 3 && /L3A2/.test(positionCode)) return false
  return true
}

/**
 * 根据岗位码判断是否有覆盖系统等级权限（L5 及以上）
 */
export function canOverrideGrade(positionCode: string): boolean {
  return gradeLevelFromCode(positionCode) >= 5
}

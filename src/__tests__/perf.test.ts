import { describe, it, expect } from 'vitest'
import {
  calcComposite,
  gradeLevelFromCode,
  seqColorFromType,
  validateGradeDistribution,
  calcBonusAllocation,
  canWriteComment,
  canScore,
  canOverrideGrade,
} from '@/utils/perf'

// ─── calcComposite ────────────────────────────────────────────────────────────
describe('calcComposite', () => {
  it('6-3-1 权重：业务60% + 组织30% + 底线10%', () => {
    expect(calcComposite(100, 100, 100)).toBe(100)
    expect(calcComposite(90, 80, 70)).toBe(85) // 54+24+7 = 85
    expect(calcComposite(60, 60, 60)).toBe(60)
  })

  it('自评权重为 0，业务0/组织0/底线0 → 综合分为 0', () => {
    expect(calcComposite(0, 0, 0)).toBe(0)
  })

  it('结果保留两位小数', () => {
    // 83*0.6 + 77*0.3 + 69*0.1 = 49.8 + 23.1 + 6.9 = 79.8
    expect(calcComposite(83, 77, 69)).toBe(79.8)
    // 91*0.6 + 85*0.3 + 72*0.1 = 54.6 + 25.5 + 7.2 = 87.3
    expect(calcComposite(91, 85, 72)).toBe(87.3)
  })

  it('边界值：各维度分值为 0 或 100', () => {
    expect(calcComposite(100, 0, 0)).toBe(60)
    expect(calcComposite(0, 100, 0)).toBe(30)
    expect(calcComposite(0, 0, 100)).toBe(10)
  })
})

// ─── gradeLevelFromCode ───────────────────────────────────────────────────────
describe('gradeLevelFromCode', () => {
  it('正确解析 Y/J/Z 序列岗位码', () => {
    expect(gradeLevelFromCode('Y-L4A1')).toBe(4)
    expect(gradeLevelFromCode('Y-L3A1')).toBe(3)
    expect(gradeLevelFromCode('Y-L2A2')).toBe(2)
    expect(gradeLevelFromCode('J-L4A1')).toBe(4)
    expect(gradeLevelFromCode('Z-L5A1')).toBe(5)
  })

  it('解析 L6 顶级码', () => {
    expect(gradeLevelFromCode('L6')).toBe(6)
  })

  it('Y-L5A1 → 5，Y-L5B → 5', () => {
    expect(gradeLevelFromCode('Y-L5A1')).toBe(5)
    expect(gradeLevelFromCode('Y-L5B')).toBe(5)
  })

  it('未知格式返回 1', () => {
    expect(gradeLevelFromCode('UNKNOWN')).toBe(1)
    expect(gradeLevelFromCode('')).toBe(1)
  })
})

// ─── seqColorFromType ─────────────────────────────────────────────────────────
describe('seqColorFromType', () => {
  it('Z序列 → 蓝色', () => {
    expect(seqColorFromType('Z')).toBe('#3b82f6')
  })

  it('J序列 → 橙色', () => {
    expect(seqColorFromType('J')).toBe('#f97316')
  })

  it('Y序列 → 金色（default）', () => {
    expect(seqColorFromType('Y')).toBe('#f59e0b')
  })

  it('L6（集团）→ 金色（fallthrough）', () => {
    expect(seqColorFromType('L6')).toBe('#f59e0b')
  })
})

// ─── validateGradeDistribution ────────────────────────────────────────────────
describe('validateGradeDistribution', () => {
  it('10人：S=6, A=3, B=1 → 恰好达标', () => {
    const grades = ['S','S','S','S','S','S', 'A','A','A', 'B']
    const result = validateGradeDistribution(grades)
    expect(result.valid).toBe(true)
    expect(result.errors).toHaveLength(0)
  })

  it('S级超标：7/10=70% > 60%', () => {
    const grades = ['S','S','S','S','S','S','S', 'A','A', 'B']
    const result = validateGradeDistribution(grades)
    expect(result.valid).toBe(false)
    expect(result.errors.some(e => e.includes('S级'))).toBe(true)
  })

  it('B级不足：0/10=0% < 10%', () => {
    const grades = Array(6).fill('S').concat(Array(4).fill('A'))
    const result = validateGradeDistribution(grades)
    expect(result.valid).toBe(false)
    expect(result.errors.some(e => e.includes('B级'))).toBe(true)
  })

  it('A级超标：4/10=40% > 30%', () => {
    const grades = ['S','S','S','S','S', 'A','A','A','A', 'B']
    const result = validateGradeDistribution(grades)
    expect(result.valid).toBe(false)
    expect(result.errors.some(e => e.includes('A级'))).toBe(true)
  })

  it('空数组返回 invalid', () => {
    const result = validateGradeDistribution([])
    expect(result.valid).toBe(false)
  })

  it('可同时触发多条错误', () => {
    // S=8, A=2, B=0 → S超标 + B不足
    const grades = Array(8).fill('S').concat(Array(2).fill('A'))
    const result = validateGradeDistribution(grades)
    expect(result.valid).toBe(false)
    expect(result.errors.length).toBeGreaterThanOrEqual(2)
  })
})

// ─── calcBonusAllocation ──────────────────────────────────────────────────────
describe('calcBonusAllocation', () => {
  const budget = 1_000_000

  it('按 F1 综合分比例分配，总额应等于 budget（浮点允许±1）', () => {
    const records = [
      { id: 1, f1Score: 90 },
      { id: 2, f1Score: 80 },
      { id: 3, f1Score: 70 },
    ]
    const result = calcBonusAllocation(records, budget)
    const total = result.reduce((s, r) => s + r.bonusAmount, 0)
    expect(Math.abs(total - budget)).toBeLessThanOrEqual(3) // 允许取整误差
  })

  it('高分者分配更多', () => {
    const records = [
      { id: 1, f1Score: 95 },
      { id: 2, f1Score: 50 },
    ]
    const result = calcBonusAllocation(records, budget)
    expect(result[0].bonusAmount).toBeGreaterThan(result[1].bonusAmount)
  })

  it('f1Score=0 的记录 bonusAmount 为 0', () => {
    const records = [
      { id: 1, f1Score: 0 },
      { id: 2, f1Score: 100 },
    ]
    const result = calcBonusAllocation(records, budget)
    expect(result[0].bonusAmount).toBe(0)
    expect(result[1].bonusAmount).toBe(budget)
  })

  it('所有分数为 0 时全部 bonusAmount 为 0（避免除零）', () => {
    const records = [{ id: 1, f1Score: 0 }, { id: 2, f1Score: 0 }]
    const result = calcBonusAllocation(records, budget)
    result.forEach(r => expect(r.bonusAmount).toBe(0))
  })

  it('单人独享全额奖金', () => {
    const records = [{ id: 1, f1Score: 88 }]
    const result = calcBonusAllocation(records, budget)
    expect(result[0].bonusAmount).toBe(budget)
    expect(result[0].allocationRatio).toBe(1)
  })
})

// ─── canWriteComment ──────────────────────────────────────────────────────────
describe('canWriteComment（评语权限，L2A1+，排除L2A2）', () => {
  it('L2A1 → 有权限', () => expect(canWriteComment('Y-L2A1')).toBe(true))
  it('L2A2 → 无权限', () => expect(canWriteComment('Y-L2A2')).toBe(false))
  it('L3A1 → 有权限', () => expect(canWriteComment('Y-L3A1')).toBe(true))
  it('L1 → 无权限', () => expect(canWriteComment('Y-L1')).toBe(false))
  it('L5A1 → 有权限', () => expect(canWriteComment('Y-L5A1')).toBe(true))
  it('L6 → 有权限', () => expect(canWriteComment('L6')).toBe(true))
})

// ─── canScore ─────────────────────────────────────────────────────────────────
describe('canScore（三维评分权限，L3A1+，排除L3A2）', () => {
  it('L3A1 → 有权限', () => expect(canScore('Y-L3A1')).toBe(true))
  it('L3A2 → 无权限', () => expect(canScore('Y-L3A2')).toBe(false))
  it('L2A1 → 无权限', () => expect(canScore('Y-L2A1')).toBe(false))
  it('L4A1 → 有权限', () => expect(canScore('Y-L4A1')).toBe(true))
  it('L5A1 → 有权限', () => expect(canScore('Y-L5A1')).toBe(true))
  it('L6 → 有权限', () => expect(canScore('L6')).toBe(true))
})

// ─── canOverrideGrade ─────────────────────────────────────────────────────────
describe('canOverrideGrade（覆盖系统等级，L5+）', () => {
  it('L5A1 → 有权限', () => expect(canOverrideGrade('Y-L5A1')).toBe(true))
  it('L6 → 有权限', () => expect(canOverrideGrade('L6')).toBe(true))
  it('L4A1 → 无权限', () => expect(canOverrideGrade('Y-L4A1')).toBe(false))
  it('L3A1 → 无权限', () => expect(canOverrideGrade('Y-L3A1')).toBe(false))
})

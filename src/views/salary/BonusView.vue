<template>
  <div class="page-container">
    <!-- 周期 -->
    <div class="card" style="padding:12px 16px;margin-bottom:16px">
      <form class="form-inline">
        <div class="form-group">
          <label>奖金周期</label>
          <select v-model="cycle" style="width:200px">
            <option value="2026Q1">2026年第一季度</option>
            <option value="2025Q4">2025年第四季度</option>
          </select>
        </div>
        <div class="form-group">
          <label>状态</label>
          <span :class="'badge-' + statusTag.badgeClass" style="font-size:13px;padding:4px 10px">{{ statusTag.text }}</span>
        </div>
      </form>
    </div>

    <div class="alert alert-info" style="margin-bottom:16px">
      <strong>I1 奖金包管理 · 6-3-1 自动分配</strong>
      <p>奖金包按 F1 综合分（业务×0.6+组织×0.3+底线×0.1）自动分配，分配主体只能【确认/重置】，不可手动修改单人金额。</p>
    </div>

    <div class="grid-bonus-layout" style="margin-bottom:16px">
      <!-- 奖金包总览 -->
      <div>
        <div class="card">
          <div class="card-header" style="font-size:14px">奖金包总览</div>
          <div class="card-body">
            <div class="descriptions">
              <div class="desc-item">
                <span class="desc-label">奖金包总额</span>
                <span class="desc-value" style="font-weight:700;color:#1677ff;font-size:16px">¥ {{ (bonusPool ?? 0).toLocaleString() }}</span>
              </div>
              <div class="desc-item">
                <span class="desc-label">F1快照状态</span>
                <span class="desc-value"><span class="badge-green">{{ f1SnapshotStatus }}</span></span>
              </div>
              <div class="desc-item">
                <span class="desc-label">F1周期ID</span>
                <span class="desc-value">{{ f1PeriodId }}</span>
              </div>
              <div class="desc-item">
                <span class="desc-label">F1分数总和</span>
                <span class="desc-value">{{ f1ScoreSum }}</span>
              </div>
              <div class="desc-item">
                <span class="desc-label">人均奖金</span>
                <span class="desc-value">¥ {{ perPersonBonus.toLocaleString() }}</span>
              </div>
            </div>
            <div style="border-top:1px solid var(--border);margin:16px 0"></div>
            <div style="display:flex;gap:8px;justify-content:center">
              <button class="btn btn-primary" :disabled="bonusConfirmed" @click="confirmAllocation">
                确认分配
              </button>
              <button class="btn" :disabled="bonusConfirmed" @click="resetAllocation">重置</button>
            </div>
            <div v-if="bonusConfirmed" style="text-align:center;margin-top:8px">
              <span class="badge-green">已确认 · 等待薪酬结算节点</span>
            </div>
          </div>
        </div>
      </div>

      <!-- 分配明细 -->
      <div>
        <div class="card">
          <div class="card-header" style="display:flex;justify-content:space-between;align-items:center">
            <span>个人奖金分配明细（F1 6-3-1 自动计算）</span>
            <span class="badge-orange">F1快照日期：{{ f1SnapshotDate }}</span>
          </div>
          <div class="card-body">
            <table>
              <thead>
                <tr>
                  <th style="width:90px">工号</th>
                  <th style="width:80px">花名</th>
                  <th>部门</th>
                  <th style="width:70px">绩效</th>
                  <th style="width:160px">F1综合分</th>
                  <th style="width:100px">分配比例</th>
                  <th style="width:150px">奖金金额（CNY）</th>
                  <th style="width:90px">操作</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="record in allocList" :key="record.id">
                  <td>{{ record.empNo }}</td>
                  <td>{{ record.flowerName }}</td>
                  <td>{{ record.dept }}</td>
                  <td><span class="badge" :class="'badge-' + (gradeColor[record.perfGrade] || 'default')">{{ record.perfGrade }}</span></td>
                  <td>
                    <div style="display:flex;align-items:center;gap:4px">
                      <div class="progress-bar" style="width:100px">
                        <div class="progress-fill" :style="{ width: record.f1Score + '%', background: scoreColor(record.f1Score) }"></div>
                      </div>
                      <span style="font-size:11px">{{ record.f1Score }}%</span>
                    </div>
                  </td>
                  <td style="color:#722ed1;font-weight:600">{{ record.allocationRatio }}%</td>
                  <td style="color:#1677ff;font-weight:600">¥ {{ (record.bonusAmount ?? 0).toLocaleString() }}</td>
                  <td>
                    <button class="btn btn-sm" disabled title="BONUS_SCORE_OVERRIDE_FORBIDDEN：不可手动修改单人金额">锁定</button>
                  </td>
                </tr>
              </tbody>
              <tfoot>
                <tr style="font-weight:700">
                  <td colspan="5" style="text-align:right">合计</td>
                  <td style="color:#722ed1">100.0%</td>
                  <td style="color:#1677ff">¥ {{ (bonusPool ?? 0).toLocaleString() }}</td>
                  <td></td>
                </tr>
              </tfoot>
            </table>
          </div>
        </div>
      </div>
    </div>

    <!-- 错误码说明 -->
    <div class="card" style="background:#fffbe6">
      <div class="card-header" style="font-size:14px">保护机制</div>
      <div class="card-body">
        <div class="grid-3" style="gap:8px">
          <div v-for="item in errorCodes" :key="item.code" class="card" style="padding:12px">
            <span class="badge-red" style="margin-bottom:4px;display:inline-block">{{ item.code }}</span>
            <div style="font-size:12px;color:#666">{{ item.desc }}</div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { toast } from '@/utils/toast'
import { getBonusList } from '@/api/salary'

const cycle = ref('2026Q1')
const bonusConfirmed = ref(false)

const bonusPool = 1860000
const f1SnapshotStatus = 'F1快照已锁定'
const f1PeriodId = 'F1-2026Q1-001'
const f1SnapshotDate = '2026-04-08'
const f1ScoreSum = ref(418.5)
const perPersonBonus = computed(() => Math.round(bonusPool / allocList.value.length))

const statusTag = computed(() => {
  if (bonusConfirmed.value) return { badgeClass: 'green', text: '已确认分配' }
  return { badgeClass: 'blue', text: '待确认分配' }
})

const gradeColor: Record<string, string> = { S: 'green', A: 'blue', B: 'orange' }

function scoreColor(score: number) {
  if (score >= 90) return '#52c41a'
  if (score >= 75) return '#1677ff'
  return '#faad14'
}

// F1综合分→分配比例自动计算
const allocList = ref<any[]>([])

// 初始化：按F1分自动计算分配比例
function calcAllocation() {
  const total = allocList.value.reduce((s, r) => s + r.f1Score, 0)
  f1ScoreSum.value = total
  allocList.value.forEach(r => {
    r.allocationRatio = parseFloat(((r.f1Score / total) * 100).toFixed(1))
    r.bonusAmount = Math.round((r.f1Score / total) * bonusPool)
  })
}
calcAllocation()

const errorCodes = [
  { code: 'BONUS_SCORE_OVERRIDE_FORBIDDEN', desc: '分配主体不可手动修改单人金额，只能确认/重置' },
  { code: 'F1_SNAPSHOT_EMPTY', desc: 'F1快照为空，无法进行奖金分配' },
  { code: 'F1_SCORE_SUM_ZERO', desc: 'F1分数合计为0，无法计算分配比例' },
]

function confirmAllocation() {
  if (!confirm(`确认奖金分配？\n\n将按 F1 6-3-1 综合分自动分配 ¥${(bonusPool ?? 0).toLocaleString()} 至 ${allocList.value.length} 名员工，确认后数据锁定。`)) return
  bonusConfirmed.value = true
  toast.success('奖金分配已确认，将在 G1 Node2 执行切分')
}

function resetAllocation() {
  if (!confirm('重置分配？\n\n重置后将重新从F1快照计算分配比例，当前数据清空。')) return
  calcAllocation()
  toast.info('已重置，按F1综合分重新计算')
}

async function fetchBonus() {
  try {
    const res = await getBonusList({ month: cycle.value, page: 1, size: 50 })
    if (res && (res as any).records?.length > 0) {
      allocList.value = (res as any).records.map((r: any) => ({
        id: r.id, empNo: r.empNo, flowerName: r.flowerName,
        dept: r.dept, level: r.level, perfGrade: r.perfGrade,
        f1Score: r.f1Score, bonusAmount: r.bonusAmount,
        status: r.status,
      }))
    }
  } catch (e: any) {
      toast.error(`加载失败: ${e?.message || e}`)
  }
}

onMounted(fetchBonus)
</script>

<style scoped>
.page-container { padding: 0; }

.grid-bonus-layout {
  display: grid;
  grid-template-columns: 320px 1fr;
  gap: 16px;
}
</style>

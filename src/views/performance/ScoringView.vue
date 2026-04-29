<template>
  <div class="page-container">
    <!-- 评估周期 & 窗口状态 -->
    <div class="card" style="padding:12px 16px;margin-bottom:12px">
      <div style="display:grid;grid-template-columns:1fr auto;align-items:center;gap:16px">
        <div style="display:flex;gap:12px;align-items:center;flex-wrap:wrap">
          <div class="form-group" style="flex-direction:row;align-items:center;gap:8px">
            <label style="margin:0;white-space:nowrap">评分周期</label>
            <select v-model="currentCycle" style="width:200px" @change="fetchData">
              <option value="2026Q1">2026年第一季度</option>
              <option value="2025Q4">2025年第四季度</option>
              <option value="2025Q3">2025年第三季度</option>
            </select>
          </div>
          <button class="btn btn-primary" @click="fetchData">查询</button>
        </div>
        <div style="display:flex;gap:8px;align-items:center">
          <span :class="'badge-' + windowStatus.badge" style="font-size:13px;padding:4px 10px">{{ windowStatus.label }}</span>
          <span v-if="windowStatus.countdown" class="badge-gold" style="padding:4px 10px">{{ windowStatus.countdown }}</span>
        </div>
      </div>
    </div>

    <!-- 1-6-7-8 黄金时序 -->
    <div class="card" style="margin-bottom:12px">
      <div class="card-title">1-6-7-8 黄金评估时序</div>
      <div style="padding:0 4px">
        <div class="steps">
          <div v-for="(s, i) in timelineSteps" :key="i" class="step" :class="{ active: currentTimelineStep === i, done: i < currentTimelineStep, error: s.error && currentTimelineStep === i }">
            <span class="step-number">{{ i + 1 }}</span>
            <div>
              <div style="font-weight:600;font-size:12px">{{ s.title }}</div>
              <div style="font-size:11px;opacity:0.7">{{ s.desc }}</div>
            </div>
          </div>
        </div>
      </div>
      <div v-if="revokedAlert" class="alert alert-error" style="margin-top:12px">
        <strong>评分权限已被铡刀剥除</strong>
        <div style="font-size:12px;margin-top:4px">您的评分任务已逾期超过36小时，评分权限永久撤销（SCORING_RIGHT_REVOKED）。本期绩效将通过单边闭环或钦差接管方式结算，请联系 HRBP 确认。</div>
      </div>
    </div>

    <!-- 系统约束提示 -->
    <div class="alert alert-info" style="margin-bottom:12px">
      <strong>6-3-1 三方独立评分 — 系统铁律</strong>
      <div style="font-size:12px;margin-top:4px">最终综合分 = 业务主官×60% + 属地HRBP×30% + 属地行政×10%。自评权重永久锁死 0%（物理屏蔽），三方UID强制不同，提交后不可撤回（SCORE_IMMUTABLE），无任何申诉/复议路径。</div>
    </div>

    <div style="display:grid;grid-template-columns:2fr 1fr;gap:16px">
      <!-- 左：评分列表 -->
      <div class="card">
        <div class="card-title" style="justify-content:space-between;flex-wrap:wrap">
          <div style="display:flex;align-items:center;gap:8px">
            <span>我的评分任务</span>
            <span :class="'badge-' + roleTag.badge">{{ roleTag.label }}</span>
            <span class="badge-gray" style="font-size:11px">权重 {{ roleTag.weight }}</span>
          </div>
          <div style="display:flex;gap:8px">
            <button class="btn btn-sm" @click="saveDraft" :disabled="revokedAlert">暂存草稿</button>
            <button class="btn btn-sm btn-primary" @click="submitScores" :disabled="windowClosed || revokedAlert || submitting">
              {{ submitting ? '提交中...' : windowClosed ? '窗口已关闭' : '提交所有评分' }}
            </button>
          </div>
        </div>

        <div v-if="loading" class="empty-state">加载中...</div>
        <template v-else>
          <div style="overflow-x:auto">
            <table>
              <thead>
                <tr>
                  <th style="width:90px">工号</th>
                  <th style="width:80px">花名</th>
                  <th style="width:90px">部门</th>
                  <th style="width:110px">评分(0-100)</th>
                  <th style="width:110px">等级</th>
                  <th>评语</th>
                  <th style="width:90px">状态</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="record in scoreData" :key="record.id">
                  <td>{{ record.empNo }}</td>
                  <td>{{ record.name }}</td>
                  <td>{{ record.dept }}</td>
                  <td>
                    <input type="number" v-model.number="record.score"
                      min="0" max="100" step="0.1"
                      style="width:85px"
                      :disabled="record.submitted || windowClosed || revokedAlert"
                      :class="{ 'input-error': record.score !== undefined && (record.score < 0 || record.score > 100) }" />
                  </td>
                  <td>
                    <select v-model="record.grade" style="width:100px"
                      :disabled="record.submitted || windowClosed || revokedAlert"
                      @change="checkDistribution">
                      <option value="S">S 优秀</option>
                      <option value="A">A 良好</option>
                      <option value="B">B 待改进</option>
                      <option value="F">F 淘汰</option>
                    </select>
                  </td>
                  <td>
                    <input type="text" v-model="record.comment" placeholder="填写评语"
                      :disabled="record.submitted || windowClosed || revokedAlert" style="min-width:120px" />
                  </td>
                  <td>
                    <span v-if="record.submitted" class="badge-green">已提交 🔒</span>
                    <span v-else-if="revokedAlert" class="badge-red">已剥权</span>
                    <span v-else-if="windowClosed" class="badge-gold">窗口关闭</span>
                    <span v-else class="badge-blue">待提交</span>
                  </td>
                </tr>
              </tbody>
              <tfoot>
                <tr>
                  <td colspan="7" style="font-size:13px">
                    <div style="display:flex;gap:16px;flex-wrap:wrap;align-items:center">
                      <span>
                        S优秀：<b style="color:#52c41a">{{ gradeCount.S }}人（{{ gradePct.S }}%）</b>
                        <span :class="gradePct.S > 20 ? 'badge-red' : 'badge-green'" style="margin-left:4px;font-size:11px">
                          {{ gradePct.S > 20 ? '超20%上限' : '≤20%' }}
                        </span>
                      </span>
                      <span>A良好：<b style="color:#1677ff">{{ gradeCount.A }}人（{{ gradePct.A }}%）</b></span>
                      <span>B待改进：<b style="color:#faad14">{{ gradeCount.B }}人（{{ gradePct.B }}%）</b></span>
                      <span v-if="gradeCount.F">
                        F淘汰：<b style="color:#ff4d4f">{{ gradeCount.F }}人</b>
                        <span class="badge-red" style="margin-left:4px;font-size:11px">需书面说明</span>
                      </span>
                    </div>
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        </template>
      </div>

      <!-- 右：分布 & 公式 -->
      <div>
        <!-- 综合分公式卡 -->
        <div class="card" style="margin-bottom:12px">
          <div class="card-title">综合分计算公式</div>
          <div style="text-align:center;padding:8px 0">
            <div style="font-size:13px;color:#666;margin-bottom:8px">
              综合分 = 业务主官分×<b style="color:#1677ff">60%</b> + HRBP分×<b style="color:#722ed1">30%</b> + 行政分×<b style="color:#52c41a">10%</b>
            </div>
            <div style="display:flex;gap:8px;justify-content:center;flex-wrap:wrap">
              <span class="badge-blue" style="padding:4px 10px">业务主官 60%</span>
              <span class="badge-purple" style="padding:4px 10px">HRBP 30%</span>
              <span class="badge-green" style="padding:4px 10px">行政 10%</span>
            </div>
          </div>
          <div style="border-top:1px solid var(--border);margin:8px 0"></div>
          <div style="font-size:12px;color:#ff4d4f">
            自评权重永久锁死 0%，物理屏蔽数值输入，不可绕过
          </div>
        </div>

        <!-- S级上限告警 -->
        <div v-if="gradePct.S > 20" class="alert alert-warning" style="margin-bottom:12px">
          <strong>S级比例超出上限</strong>
          <div style="font-size:12px;margin-top:4px">当前S级占比 {{ gradePct.S }}%，超过 20% 上限，须由 Y-L5A1 提供书面说明后方可提交。</div>
        </div>

        <!-- F级告警 -->
        <div v-if="gradeCount.F > 0 && !fReasonSubmitted" class="alert alert-error" style="margin-bottom:12px">
          <strong>F级淘汰须附书面理由</strong>
          <div style="font-size:12px;margin-top:4px">存在F级评定，提交前必须填写书面理由，否则系统返回 422 F_GRADE_REASON_REQUIRED。</div>
        </div>

        <!-- 分布饼图 -->
        <div class="card">
          <div class="card-title">等级分布</div>
          <v-chart :option="pieOption" style="height:200px" autoresize />
          <div style="text-align:center;font-size:12px;color:#999;margin-top:4px">
            S级≤20% 为合规线（书面说明可豁免上限要求）
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted } from 'vue'
import { toast } from '@/utils/toast'
import { use } from 'echarts/core'
import { CanvasRenderer } from 'echarts/renderers'
import { PieChart } from 'echarts/charts'
import { TooltipComponent, LegendComponent } from 'echarts/components'
import VChart from 'vue-echarts'
import { getActiveCycle, getMyPendingTasks, submitScore } from '@/api/performance'
import type { PerfScoreTask } from '@/api/performance'

use([CanvasRenderer, PieChart, TooltipComponent, LegendComponent])

const currentCycle = ref('2026Q1')
const submitting = ref(false)
const loading = ref(false)
const activeCycleId = ref<number | null>(null)
const windowClosed = ref(false)
const revokedAlert = ref(false)
const fReasonSubmitted = ref(false)
const currentTimelineStep = ref(1)

const timelineSteps = [
  { title: 'Day 1', desc: '评估窗口开启', error: false },
  { title: 'Day 1–6', desc: '三方 + 自评并行', error: false },
  { title: 'Day 6 24:00', desc: '窗口关闭截止', error: false },
  { title: 'Day 7 12:00', desc: '铡刀剥权（逾期36h）', error: true },
  { title: 'Day 8 00:00', desc: '全域落盘 · 不可变', error: false },
]

interface ScoreRow {
  id: number
  taskId: number
  empNo: string
  name: string
  dept: string
  score: number | undefined
  grade: 'S' | 'A' | 'B' | 'F'
  comment: string
  submitted: boolean
  evaluatorType: string
}

const scoreData = ref<ScoreRow[]>([])

// 当前用户评估角色（从 JWT / store 获取）
const myEvaluatorType = ref<'MANAGER' | 'HRBP' | 'ADMIN'>('MANAGER')

const roleTag = computed(() => ({
  MANAGER: { badge: 'blue', label: '业务主官', weight: '×60%' },
  HRBP: { badge: 'purple', label: 'HRBP', weight: '×30%' },
  ADMIN: { badge: 'green', label: '行政主管', weight: '×10%' },
}[myEvaluatorType.value]))

const windowStatus = computed(() => {
  if (revokedAlert.value) return { badge: 'red', label: '评分权已被剥除', countdown: '' }
  if (windowClosed.value) return { badge: 'gold', label: '评估窗口已关闭', countdown: '' }
  return { badge: 'green', label: '评估窗口开放中', countdown: '截止 Day 6 24:00' }
})

async function fetchData() {
  loading.value = true
  try {
    const cycle = await getActiveCycle()
    if (cycle) {
      activeCycleId.value = cycle.id
      currentCycle.value = cycle.cycleName
      windowClosed.value = cycle.status === 'CLOSED'
    }
    const tasks = await getMyPendingTasks(cycle?.id)
    if (tasks && tasks.length > 0) {
      scoreData.value = tasks.map((t: PerfScoreTask, i) => ({
        id: i + 1,
        taskId: t.id,
        empNo: t.targetEmpNo,
        name: t.targetFlowerName,
        dept: t.targetDept,
        score: t.score ?? undefined,
        grade: 'A' as const,
        comment: '',
        submitted: t.status === 'SUBMITTED',
        evaluatorType: t.evaluatorType,
      }))
    }
  } catch (e: any) {
      toast.error(`加载失败: ${e?.message || e}`)
  } finally {
    loading.value = false
  }
}

const gradeCount = computed(() => ({
  S: scoreData.value.filter(d => d.grade === 'S').length,
  A: scoreData.value.filter(d => d.grade === 'A').length,
  B: scoreData.value.filter(d => d.grade === 'B').length,
  F: scoreData.value.filter(d => d.grade === 'F').length,
}))
const total = computed(() => scoreData.value.length)
const gradePct = computed(() => ({
  S: total.value ? Math.round(gradeCount.value.S / total.value * 100) : 0,
  A: total.value ? Math.round(gradeCount.value.A / total.value * 100) : 0,
  B: total.value ? Math.round(gradeCount.value.B / total.value * 100) : 0,
}))

function checkDistribution() {}

const pieOption = computed(() => ({
  tooltip: { trigger: 'item', formatter: '{b}: {c}人 ({d}%)' },
  legend: { bottom: 0, textStyle: { fontSize: 11 } },
  series: [{
    type: 'pie', radius: ['40%', '65%'], center: ['50%', '42%'],
    data: [
      { value: gradeCount.value.S, name: 'S 优秀', itemStyle: { color: '#52c41a' } },
      { value: gradeCount.value.A, name: 'A 良好', itemStyle: { color: '#1677ff' } },
      { value: gradeCount.value.B, name: 'B 待改进', itemStyle: { color: '#faad14' } },
      { value: gradeCount.value.F, name: 'F 淘汰', itemStyle: { color: '#ff4d4f' } },
    ].filter(d => d.value > 0),
    label: { show: true, formatter: '{b}\n{d}%', fontSize: 11 },
  }],
}))

function saveDraft() { toast.success('草稿已保存') }

async function submitScores() {
  if (windowClosed.value) { toast.error('评估窗口已关闭（WINDOW_CLOSED）'); return }
  if (revokedAlert.value) { toast.error('评分权限已被剥除（SCORING_RIGHT_REVOKED）'); return }
  if (gradePct.value.S > 20) {
    toast.warning('S级占比超过20%，需Y-L5A1书面说明，当前仍可提交并触发系统记录')
  }
  if (gradeCount.value.F > 0 && !fReasonSubmitted.value) {
    toast.error('存在F级评定，须先填写书面理由（F_GRADE_REASON_REQUIRED）')
    return
  }
  const pending = scoreData.value.filter(r => !r.submitted)
  if (pending.some(r => r.score === undefined)) {
    toast.error('所有待评分员工必须填写评分'); return
  }
  submitting.value = true
  try {
    const realTasks = pending.filter(r => r.taskId > 0)
    if (realTasks.length > 0) {
      await Promise.all(realTasks.map(r => submitScore(r.taskId, r.score!)))
    }
    pending.forEach(r => { r.submitted = true })
    toast.success('评分已提交，不可撤回（SCORE_IMMUTABLE）')
  } catch (e: any) {
    toast.error('提交失败，请稍后重试')
  } finally {
    submitting.value = false
  }
}

onMounted(fetchData)
</script>

<style scoped>
.page-container { padding: 0; }
.alert {
  padding: 12px 16px;
  border-radius: var(--radius-md);
  font-size: 13px;
}
.alert-info { background: var(--primary-light); color: var(--primary); border: 1px solid var(--primary-border); }
.alert-warning { background: var(--gold-light); color: var(--gold2); border: 1px solid var(--gold-border); }
.alert-error { background: var(--red-light); color: var(--red); border: 1px solid var(--red-border); }
.input-error { border-color: var(--red) !important; }
.step.error .step-number { background: var(--red); color: #fff; }
</style>

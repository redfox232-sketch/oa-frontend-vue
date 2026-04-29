<template>
  <div class="page-container">
    <!-- 标准流程头 -->
    <div class="card" style="margin-bottom:16px">
      <div class="card-header">
        <span class="card-title">入职步骤管理</span>
        <div style="display:flex;gap:8px;align-items:center">
          <select v-model="selectedId" class="case-select" @change="loadSteps">
            <option value="">-- 选择入职申请 --</option>
            <option v-for="c in cases" :key="c.id" :value="c.id">
              {{ c.candidateName || c.name }} · {{ c.deptName }} · {{ statusLabel[c.status] ?? c.status }}
            </option>
          </select>
          <button class="btn btn-sm" @click="loadCases">刷新</button>
        </div>
      </div>

      <!-- 步骤流 -->
      <div class="steps-flow" v-if="steps.length">
        <div
          v-for="s in steps"
          :key="s.stepCode"
          class="flow-step"
          :class="s.status"
        >
          <div class="flow-dot">
            <span v-if="s.status === 'COMPLETED'">✓</span>
            <span v-else-if="s.status === 'SKIPPED'">—</span>
            <span v-else>{{ s.stepOrder }}</span>
          </div>
          <div class="flow-label">{{ s.stepName }}</div>
        </div>
      </div>
      <div v-else-if="selectedId" style="color:#999;font-size:13px;margin-top:8px">
        暂无步骤数据
        <a style="color:#1677ff;margin-left:8px;cursor:pointer" @click="handleInit">初始化标准步骤</a>
      </div>
      <div v-else style="color:#bbb;font-size:13px;margin-top:8px">请先选择入职申请</div>
    </div>

    <!-- 步骤详情表 -->
    <div class="card" v-if="selectedId">
      <div class="card-header">
        <span class="card-title">步骤明细</span>
        <div v-if="progress" style="font-size:13px;color:#666">
          进度：{{ progress.completed }}/{{ progress.total }}
          （{{ progress.progressPct }}%）
          <span v-if="progress.allDone" class="badge-green" style="margin-left:8px">全部完成</span>
        </div>
      </div>

      <div v-if="loading" class="loading-text">加载中...</div>
      <table v-else>
        <thead>
          <tr>
            <th style="width:40px">序号</th>
            <th>步骤</th>
            <th style="width:100px">状态</th>
            <th style="width:120px">操作人</th>
            <th style="width:160px">完成时间</th>
            <th>备注</th>
            <th style="width:140px">操作</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="s in steps" :key="s.stepCode">
            <td style="text-align:center">{{ s.stepOrder }}</td>
            <td>
              <span style="font-weight:500">{{ s.stepName }}</span>
              <span style="color:#bbb;font-size:11px;margin-left:6px">{{ s.stepCode }}</span>
            </td>
            <td>
              <span :class="stepBadge[s.status]">{{ stepStatusLabel[s.status] }}</span>
            </td>
            <td>{{ s.handler || '—' }}</td>
            <td>{{ s.handledAt ? s.handledAt.replace('T', ' ').slice(0, 16) : '—' }}</td>
            <td style="color:#888;font-size:12px">{{ s.remark || '—' }}</td>
            <td>
              <template v-if="s.status === 'PENDING'">
                <a @click="openComplete(s)" style="margin-right:8px">完成</a>
                <a @click="openSkip(s)" style="color:#faad14">跳过</a>
              </template>
              <span v-else style="color:#bbb;font-size:12px">已处理</span>
            </td>
          </tr>
          <tr v-if="steps.length === 0">
            <td colspan="7" class="empty-state">无步骤数据</td>
          </tr>
        </tbody>
      </table>
    </div>

    <!-- 完成弹窗 -->
    <div v-if="completeModal.visible" class="modal-overlay" @click.self="completeModal.visible = false">
      <div class="modal-panel" style="width:420px">
        <div class="modal-title">完成步骤：{{ completeModal.step?.stepName }}</div>
        <div style="padding:16px 0">
          <div class="form-group">
            <label>备注（可选）</label>
            <input type="text" v-model="completeModal.remark" placeholder="完成说明" />
          </div>
        </div>
        <div class="modal-footer">
          <button class="btn" @click="completeModal.visible = false">取消</button>
          <button class="btn btn-primary" :disabled="saving" @click="submitComplete">
            {{ saving ? '提交中...' : '确认完成' }}
          </button>
        </div>
      </div>
    </div>

    <!-- 跳过弹窗 -->
    <div v-if="skipModal.visible" class="modal-overlay" @click.self="skipModal.visible = false">
      <div class="modal-panel" style="width:420px">
        <div class="modal-title">跳过步骤：{{ skipModal.step?.stepName }}</div>
        <div style="padding:16px 0">
          <div class="form-group">
            <label>跳过原因 <span style="color:#ff4d4f">*</span></label>
            <input type="text" v-model="skipModal.reason" placeholder="请填写跳过原因" />
          </div>
        </div>
        <div class="modal-footer">
          <button class="btn" @click="skipModal.visible = false">取消</button>
          <button class="btn btn-primary" :disabled="saving || !skipModal.reason.trim()" @click="submitSkip">
            {{ saving ? '提交中...' : '确认跳过' }}
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue'
import { toast } from '@/utils/toast'
import {
  getOnboardingList, getOnboardingSteps, initOnboardingSteps,
  completeOnboardingStep, skipOnboardingStep, getOnboardingProgress,
  type OnboardingStep,
} from '@/api/hr'

const loading = ref(false)
const saving = ref(false)
const selectedId = ref<number | ''>('')
const cases = ref<any[]>([])
const steps = ref<OnboardingStep[]>([])
const progress = ref<{ total: number; completed: number; progressPct: number; allDone: boolean } | null>(null)

const statusLabel: Record<string, string> = {
  PENDING: '待入职', ACCEPTED: '已接受', ONBOARDING: '入职中', DONE: '已完成', COMPLETED: '已完成', REJECTED: '已拒绝',
}
const stepStatusLabel: Record<string, string> = { PENDING: '待处理', COMPLETED: '已完成', SKIPPED: '已跳过' }
const stepBadge: Record<string, string> = { PENDING: 'badge-default', COMPLETED: 'badge-green', SKIPPED: 'badge-yellow' }

const completeModal = reactive({ visible: false, step: null as OnboardingStep | null, remark: '' })
const skipModal = reactive({ visible: false, step: null as OnboardingStep | null, reason: '' })

async function loadCases() {
  try {
    const res = await getOnboardingList({ size: 100 }) as any
    cases.value = (res?.records ?? []).map((r: any) => ({
      ...r,
      name: r.candidateName || r.name,
    }))
  } catch (e: any) {
    toast.error(`加载入职列表失败: ${e?.message || e}`)
  }
}

async function loadSteps() {
  if (!selectedId.value) { steps.value = []; progress.value = null; return }
  loading.value = true
  try {
    const [stepsRes, progRes] = await Promise.all([
      getOnboardingSteps(selectedId.value as number),
      getOnboardingProgress(selectedId.value as number).catch(() => null),
    ])
    steps.value = (stepsRes as any) ?? []
    progress.value = progRes as any
  } catch (e: any) {
    toast.error(`加载步骤失败: ${e?.message || e}`)
  } finally {
    loading.value = false
  }
}

async function handleInit() {
  if (!selectedId.value) return
  try {
    await initOnboardingSteps(selectedId.value as number)
    toast.success('步骤初始化完成')
    loadSteps()
  } catch (e: any) {
    toast.error(`初始化失败: ${e?.message || e}`)
  }
}

function openComplete(s: OnboardingStep) {
  completeModal.step = s
  completeModal.remark = ''
  completeModal.visible = true
}

function openSkip(s: OnboardingStep) {
  skipModal.step = s
  skipModal.reason = ''
  skipModal.visible = true
}

async function submitComplete() {
  if (!completeModal.step || !selectedId.value) return
  saving.value = true
  try {
    await completeOnboardingStep(selectedId.value as number, completeModal.step.stepCode, completeModal.remark || undefined)
    toast.success(`步骤「${completeModal.step.stepName}」已完成`)
    completeModal.visible = false
    loadSteps()
  } catch (e: any) {
    toast.error(e?.response?.data?.message || e?.message || '操作失败')
  } finally {
    saving.value = false
  }
}

async function submitSkip() {
  if (!skipModal.step || !selectedId.value || !skipModal.reason.trim()) return
  saving.value = true
  try {
    await skipOnboardingStep(selectedId.value as number, skipModal.step.stepCode, skipModal.reason)
    toast.success(`步骤「${skipModal.step.stepName}」已跳过`)
    skipModal.visible = false
    loadSteps()
  } catch (e: any) {
    toast.error(e?.response?.data?.message || e?.message || '操作失败')
  } finally {
    saving.value = false
  }
}

onMounted(loadCases)
</script>

<style scoped>
.page-container { padding: 0; }
.loading-text { text-align: center; padding: 32px; color: #999; }
.empty-state { text-align: center; color: #999; padding: 32px; }
.card-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px; }

.case-select {
  width: 300px;
  padding: 6px 8px;
  border: 1px solid #d9d9d9;
  border-radius: 6px;
  font-size: 13px;
  outline: none;
  background: #fff;
}
.case-select:focus { border-color: var(--primary); }

.steps-flow {
  display: flex;
  gap: 0;
  align-items: center;
  flex-wrap: wrap;
  margin-top: 12px;
  gap: 4px;
}

.flow-step {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 6px 12px;
  border-radius: 6px;
  font-size: 12px;
  background: #f5f5f5;
  color: #888;
  position: relative;
}
.flow-step::after {
  content: '→';
  position: absolute;
  right: -10px;
  color: #ccc;
  font-size: 12px;
}
.flow-step:last-child::after { display: none; }
.flow-step.COMPLETED { background: #f6ffed; color: #52c41a; }
.flow-step.SKIPPED { background: #fffbe6; color: #faad14; }
.flow-step.PENDING { background: #f5f5f5; color: #888; }

.flow-dot {
  width: 20px;
  height: 20px;
  border-radius: 50%;
  background: currentColor;
  opacity: 0.15;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 10px;
  font-weight: 700;
  color: inherit;
  flex-shrink: 0;
}
.flow-step.COMPLETED .flow-dot { background: #52c41a; opacity: 1; color: #fff; }
.flow-step.SKIPPED .flow-dot { background: #faad14; opacity: 1; color: #fff; }
.flow-step.PENDING .flow-dot { background: #d9d9d9; opacity: 1; color: #666; }
</style>

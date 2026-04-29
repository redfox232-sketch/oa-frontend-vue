<template>
  <div class="page-container">
    <!-- Header -->
    <div class="card" style="padding:12px 16px;margin-bottom:16px">
      <div style="display:flex;align-items:center;justify-content:space-between">
        <div style="display:flex;align-items:center;gap:8px">
          <span style="font-weight:600;font-size:15px">员工生命周期</span>
          <span class="badge-green">Dashboard</span>
        </div>
        <div style="display:flex;gap:8px">
          <button class="btn" @click="showBatch = true">批量录入</button>
          <button class="btn btn-primary" @click="showAdd = true">+ 添加事件</button>
        </div>
      </div>
    </div>

    <!-- KPI Dashboard -->
    <div class="kpi-row">
      <div class="kpi">
        <div class="kpi-val">{{ dashboard.totalEvents }}</div>
        <div class="kpi-label">总事件数</div>
      </div>
      <div class="kpi">
        <div class="kpi-val" style="color:var(--green)">{{ dashboard.monthNew }}</div>
        <div class="kpi-label">本月新增</div>
      </div>
      <div class="kpi">
        <div class="kpi-val" style="color:var(--primary)">{{ dashboard.activeEmployees }}</div>
        <div class="kpi-label">活跃员工</div>
      </div>
      <div class="kpi">
        <div class="kpi-val" style="color:var(--gold)">{{ dashboard.avgTenure }}</div>
        <div class="kpi-label">平均司龄(月)</div>
      </div>
    </div>

    <!-- Search -->
    <div class="card" style="margin-bottom:16px">
      <div style="display:flex;gap:12px;align-items:flex-end">
        <div class="form-group" style="flex:1;margin-bottom:0">
          <label>员工工号</label>
          <input v-model="searchEmpNo" placeholder="输入工号查询生命周期" @keyup.enter="fetchTimeline" />
        </div>
        <button class="btn btn-primary" @click="fetchTimeline" :disabled="loading" style="height:36px">
          {{ loading ? '查询中...' : '查询' }}
        </button>
      </div>
    </div>

    <!-- Employee Stats (after search) -->
    <div v-if="empStats && currentEmpNo" class="card" style="margin-bottom:16px">
      <div class="card-title">
        <span>员工概况</span>
        <span class="badge-blue" style="padding:4px 10px">{{ currentEmpNo }}</span>
      </div>
      <div class="descriptions">
        <div class="desc-item"><span class="desc-label">姓名/花名</span><span class="desc-value">{{ empStats.name }}</span></div>
        <div class="desc-item"><span class="desc-label">当前部门</span><span class="desc-value">{{ empStats.dept }}</span></div>
        <div class="desc-item"><span class="desc-label">当前岗位</span><span class="desc-value">{{ empStats.position }}</span></div>
        <div class="desc-item"><span class="desc-label">入职日期</span><span class="desc-value">{{ empStats.entryDate }}</span></div>
        <div class="desc-item"><span class="desc-label">司龄</span><span class="desc-value">{{ empStats.tenure }}</span></div>
        <div class="desc-item">
          <span class="desc-label">状态</span>
          <span class="desc-value">
            <span :class="empStats.active ? 'badge-green' : 'badge-red'">{{ empStats.active ? '在职' : '已离职' }}</span>
          </span>
        </div>
      </div>
    </div>

    <!-- Timeline -->
    <div class="card">
      <div class="card-title">
        <span>生命周期时间线</span>
        <span v-if="timelineData.length" class="badge-gray">{{ timelineData.length }} 条事件</span>
      </div>

      <div v-if="loading" class="empty-state">加载中...</div>
      <div v-else-if="timelineData.length === 0" class="empty-state">
        <div class="empty-icon">&#128197;</div>
        <div>{{ currentEmpNo ? '暂无生命周期事件' : '请输入工号查询' }}</div>
      </div>
      <div v-else>
        <div v-for="(item, idx) in timelineData" :key="idx" class="lc-event">
          <div class="lc-event-left">
            <div class="lc-event-dot" :style="{ background: phaseColor[item.phase] || 'var(--primary)' }"></div>
            <div v-if="idx < timelineData.length - 1" class="lc-event-line"></div>
          </div>
          <div class="lc-event-body">
            <div style="display:flex;align-items:center;gap:8px;margin-bottom:4px">
              <span :class="'badge-' + phaseBadge[item.phase]">{{ phaseLabel[item.phase] }}</span>
              <span style="font-size:12px;color:var(--text2)">{{ item.eventDate }}</span>
              <span v-if="item.operator" style="font-size:11px;color:var(--text2)">by {{ item.operator }}</span>
            </div>
            <div style="font-weight:600;font-size:13px">{{ item.title }}</div>
            <div v-if="item.detail" style="font-size:12px;color:var(--text2);margin-top:2px">{{ item.detail }}</div>
          </div>
        </div>
      </div>
    </div>

    <!-- Add Event Modal -->
    <div v-if="showAdd" class="modal-overlay" @click.self="showAdd = false">
      <div class="modal-panel" style="width:480px">
        <div class="modal-title">
          <span>添加生命周期事件</span>
          <button class="btn-sm" @click="showAdd = false">&times;</button>
        </div>
        <div class="form-group">
          <label>员工工号 <span style="color:red">*</span></label>
          <input v-model="addForm.empNo" placeholder="输入员工工号" />
        </div>
        <div class="form-group">
          <label>事件阶段 <span style="color:red">*</span></label>
          <select v-model="addForm.phase">
            <option value="" disabled>选择阶段</option>
            <option v-for="p in phases" :key="p.value" :value="p.value">{{ p.label }}</option>
          </select>
        </div>
        <div class="form-group">
          <label>事件日期 <span style="color:red">*</span></label>
          <input type="date" v-model="addForm.eventDate" />
        </div>
        <div class="form-group">
          <label>事件标题 <span style="color:red">*</span></label>
          <input v-model="addForm.title" placeholder="简述事件" />
        </div>
        <div class="form-group">
          <label>详细说明</label>
          <textarea v-model="addForm.detail" rows="3" placeholder="可选"></textarea>
        </div>
        <div class="modal-footer">
          <button class="btn" @click="showAdd = false">取消</button>
          <button class="btn btn-primary" @click="submitAdd" :disabled="submitting">
            {{ submitting ? '提交中...' : '确认添加' }}
          </button>
        </div>
      </div>
    </div>

    <!-- Batch Record Modal -->
    <div v-if="showBatch" class="modal-overlay" @click.self="showBatch = false">
      <div class="modal-panel" style="width:560px">
        <div class="modal-title">
          <span>批量录入事件</span>
          <button class="btn-sm" @click="showBatch = false">&times;</button>
        </div>
        <div class="alert alert-info" style="margin-bottom:16px">
          <strong>批量录入说明</strong>
          <div style="font-size:12px;margin-top:4px">每行一条记录，格式：工号, 阶段, 日期, 标题。阶段可选：RECRUIT/ONBOARD/PROBATION/REGULAR/TRANSFER/PROMOTE/OFFBOARD</div>
        </div>
        <div class="form-group">
          <label>批量数据 <span style="color:red">*</span></label>
          <textarea v-model="batchText" rows="8" placeholder="L002, PROMOTE, 2026-04-15, 晋升至L5&#10;L003, TRANSFER, 2026-04-15, 调岗至运营部"></textarea>
        </div>
        <div class="modal-footer">
          <button class="btn" @click="showBatch = false">取消</button>
          <button class="btn btn-primary" @click="submitBatch" :disabled="submitting">
            {{ submitting ? '提交中...' : '批量提交' }}
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue'
import { http } from '@/utils/request'
import { toast } from '@/utils/toast'

const phases = [
  { value: 'RECRUIT', label: '招聘' },
  { value: 'ONBOARD', label: '入职' },
  { value: 'PROBATION', label: '试用期' },
  { value: 'REGULAR', label: '转正' },
  { value: 'TRANSFER', label: '调动' },
  { value: 'PROMOTE', label: '晋升' },
  { value: 'OFFBOARD', label: '离职' },
]
const phaseLabel: Record<string, string> = { RECRUIT: '招聘', ONBOARD: '入职', PROBATION: '试用期', REGULAR: '转正', TRANSFER: '调动', PROMOTE: '晋升', OFFBOARD: '离职' }
const phaseBadge: Record<string, string> = { RECRUIT: 'purple', ONBOARD: 'green', PROBATION: 'gold', REGULAR: 'blue', TRANSFER: 'gold', PROMOTE: 'blue', OFFBOARD: 'red' }
const phaseColor: Record<string, string> = { RECRUIT: 'var(--purple)', ONBOARD: 'var(--green)', PROBATION: 'var(--gold)', REGULAR: 'var(--primary)', TRANSFER: 'var(--gold)', PROMOTE: 'var(--primary)', OFFBOARD: 'var(--red)' }

// Dashboard KPI
const dashboard = ref({ totalEvents: 0, monthNew: 0, activeEmployees: 0, avgTenure: 0 })

async function fetchDashboard() {
  try {
    const data = await http.get<any>('/lifecycle-timeline/dashboard')
    dashboard.value = data
  } catch (e: any) {
    toast.error(`加载仪表盘失败: ${e?.message || e}`)
  }
}

// Search & Timeline
const searchEmpNo = ref('')
const currentEmpNo = ref('')
const loading = ref(false)
const timelineData = ref<any[]>([])
const empStats = ref<any>(null)

async function fetchTimeline() {
  if (!searchEmpNo.value.trim()) { toast.warning('请输入员工工号'); return }
  loading.value = true
  currentEmpNo.value = searchEmpNo.value.trim()
  try {
    const [timeline, statsData] = await Promise.all([
      http.get<any[]>(`/lifecycle-timeline/timeline/${currentEmpNo.value}`),
      http.get<any>(`/lifecycle-timeline/stats/${currentEmpNo.value}`),
    ])
    timelineData.value = timeline
    empStats.value = statsData
  } catch (e: any) {
      toast.error(`加载失败: ${e?.message || e}`)
  } finally { loading.value = false }
}

// Add Event
const showAdd = ref(false)
const submitting = ref(false)
const addForm = reactive({ empNo: '', phase: '', eventDate: '', title: '', detail: '' })

async function submitAdd() {
  if (!addForm.empNo || !addForm.phase || !addForm.eventDate || !addForm.title) {
    toast.warning('请填写必填字段'); return
  }
  submitting.value = true
  try {
    await http.post('/lifecycle-timeline/record', addForm)
    toast.success('事件已添加')
    showAdd.value = false
    if (currentEmpNo.value === addForm.empNo) fetchTimeline()
    Object.assign(addForm, { empNo: '', phase: '', eventDate: '', title: '', detail: '' })
  } catch (e: any) {
    toast.error(`操作失败: ${e?.message || e}`)
    showAdd.value = false
    Object.assign(addForm, { empNo: '', phase: '', eventDate: '', title: '', detail: '' })
  } finally { submitting.value = false }
}

// Batch
const showBatch = ref(false)
const batchText = ref('')

async function submitBatch() {
  const lines = batchText.value.trim().split('\n').filter(Boolean)
  if (lines.length === 0) { toast.warning('请输入批量数据'); return }
  const records = lines.map(line => {
    const [empNo, phase, eventDate, title] = line.split(',').map(s => s.trim())
    return { empNo, phase, eventDate, title }
  })
  submitting.value = true
  try {
    await http.post('/lifecycle-timeline/batch-record', { records })
    toast.success(`成功录入 ${records.length} 条记录`)
    showBatch.value = false
    batchText.value = ''
    fetchDashboard()
  } catch (e: any) {
    toast.error(`操作失败: ${e?.message || e}`)
    showBatch.value = false
    batchText.value = ''
  } finally { submitting.value = false }
}

onMounted(fetchDashboard)
</script>

<style scoped>
.page-container { padding: 0; }
.lc-event {
  display: flex;
  gap: 12px;
  min-height: 60px;
}
.lc-event-left {
  display: flex;
  flex-direction: column;
  align-items: center;
  width: 16px;
  flex-shrink: 0;
}
.lc-event-dot {
  width: 12px;
  height: 12px;
  border-radius: 50%;
  flex-shrink: 0;
  margin-top: 4px;
}
.lc-event-line {
  width: 2px;
  flex: 1;
  background: var(--border);
  margin: 4px 0;
}
.lc-event-body {
  flex: 1;
  background: var(--bg3);
  border-radius: var(--radius-md);
  padding: 12px 16px;
  margin-bottom: 12px;
}
.alert {
  padding: 12px 16px;
  border-radius: var(--radius-md);
  font-size: 13px;
}
.alert-info { background: var(--primary-light); color: var(--primary); border: 1px solid var(--primary-border); }
</style>

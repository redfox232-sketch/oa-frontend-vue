<template>
  <div class="page-container">
    <!-- Header -->
    <div class="card" style="padding:12px 16px;margin-bottom:16px">
      <div style="display:flex;align-items:center;justify-content:space-between">
        <div style="display:flex;align-items:center;gap:8px">
          <span style="font-weight:600;font-size:15px">职业轨迹</span>
          <span class="badge-blue">全生命周期记录</span>
        </div>
        <button class="btn btn-primary" @click="showAdd = true">+ 添加记录</button>
      </div>
    </div>

    <!-- Stats -->
    <div class="kpi-row">
      <div class="kpi">
        <div class="kpi-val">{{ stats.totalRecords }}</div>
        <div class="kpi-label">总记录数</div>
      </div>
      <div class="kpi">
        <div class="kpi-val" style="color:var(--green)">{{ stats.promotions }}</div>
        <div class="kpi-label">晋升次数</div>
      </div>
      <div class="kpi">
        <div class="kpi-val" style="color:var(--gold)">{{ stats.transfers }}</div>
        <div class="kpi-label">调岗次数</div>
      </div>
      <div class="kpi">
        <div class="kpi-val" style="color:var(--purple)">{{ stats.activeEmployees }}</div>
        <div class="kpi-label">在职员工</div>
      </div>
    </div>

    <!-- Search -->
    <div class="card" style="margin-bottom:16px">
      <div style="display:flex;gap:12px;align-items:flex-end">
        <div class="form-group" style="flex:1;margin-bottom:0">
          <label>员工工号</label>
          <input v-model="searchEmpNo" placeholder="输入工号查询职业轨迹" @keyup.enter="fetchTimeline" />
        </div>
        <div class="form-group" style="margin-bottom:0">
          <label>事件类型</label>
          <select v-model="filterType" style="width:140px">
            <option value="">全部</option>
            <option v-for="t in eventTypes" :key="t.value" :value="t.value">{{ t.label }}</option>
          </select>
        </div>
        <button class="btn btn-primary" @click="fetchTimeline" :disabled="timelineLoading" style="height:36px">
          {{ timelineLoading ? '查询中...' : '查询' }}
        </button>
      </div>
    </div>

    <!-- Timeline -->
    <div class="card">
      <div class="card-title">
        <span>职业轨迹时间线</span>
        <span v-if="currentEmpNo" class="badge-blue" style="padding:4px 10px">{{ currentEmpNo }}</span>
      </div>

      <div v-if="timelineLoading" class="empty-state">加载中...</div>
      <div v-else-if="timelineData.length === 0" class="empty-state">
        <div class="empty-icon">&#128203;</div>
        <div>{{ currentEmpNo ? '该员工暂无职业轨迹记录' : '请输入工号查询' }}</div>
      </div>
      <div v-else class="timeline">
        <div v-for="(item, idx) in filteredTimeline" :key="idx" class="timeline-item">
          <div class="timeline-dot" :style="{ background: eventColor[item.eventType] || 'var(--primary)' }"></div>
          <div class="timeline-content">
            <div style="display:flex;align-items:center;gap:8px;margin-bottom:4px">
              <span :class="'badge-' + eventBadge[item.eventType]">{{ eventLabel[item.eventType] }}</span>
              <span style="font-size:12px;color:var(--text2)">{{ item.eventDate }}</span>
            </div>
            <div style="font-weight:600;font-size:13px;margin-bottom:4px">{{ item.title }}</div>
            <div style="font-size:12px;color:var(--text2);line-height:1.6">{{ item.detail }}</div>
            <div v-if="item.fromPosition || item.toPosition" style="font-size:12px;margin-top:4px;display:flex;gap:4px;align-items:center">
              <span v-if="item.fromPosition" class="badge-gray">{{ item.fromPosition }}</span>
              <span v-if="item.fromPosition && item.toPosition" style="color:var(--text2)">&rarr;</span>
              <span v-if="item.toPosition" class="badge-blue">{{ item.toPosition }}</span>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Add Record Modal -->
    <div v-if="showAdd" class="modal-overlay" @click.self="showAdd = false">
      <div class="modal-panel" style="width:500px">
        <div class="modal-title">
          <span>添加职业轨迹记录</span>
          <button class="btn-sm" @click="showAdd = false">&times;</button>
        </div>
        <div class="form-group">
          <label>员工工号 <span style="color:red">*</span></label>
          <input v-model="addForm.empNo" placeholder="输入员工工号" />
        </div>
        <div class="form-group">
          <label>事件类型 <span style="color:red">*</span></label>
          <select v-model="addForm.eventType">
            <option value="" disabled>选择事件类型</option>
            <option v-for="t in eventTypes" :key="t.value" :value="t.value">{{ t.label }}</option>
          </select>
        </div>
        <div class="form-group">
          <label>事件日期 <span style="color:red">*</span></label>
          <input type="date" v-model="addForm.eventDate" />
        </div>
        <div class="form-group">
          <label>标题 <span style="color:red">*</span></label>
          <input v-model="addForm.title" placeholder="简述事件" />
        </div>
        <div class="form-group" v-if="['PROMOTION','TRANSFER','DEMOTION'].includes(addForm.eventType)">
          <label>原岗位</label>
          <input v-model="addForm.fromPosition" placeholder="如：Z-L3A1" />
        </div>
        <div class="form-group" v-if="['PROMOTION','TRANSFER','DEMOTION'].includes(addForm.eventType)">
          <label>新岗位</label>
          <input v-model="addForm.toPosition" placeholder="如：Z-L4A1" />
        </div>
        <div class="form-group">
          <label>详细说明</label>
          <textarea v-model="addForm.detail" rows="3" placeholder="可选：补充说明"></textarea>
        </div>
        <div class="modal-footer">
          <button class="btn" @click="showAdd = false">取消</button>
          <button class="btn btn-primary" @click="submitAdd" :disabled="adding">
            {{ adding ? '提交中...' : '确认添加' }}
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted } from 'vue'
import { http } from '@/utils/request'
import { toast } from '@/utils/toast'

const eventTypes = [
  { value: 'ONBOARD', label: '入职' },
  { value: 'PROMOTION', label: '晋升' },
  { value: 'TRANSFER', label: '调岗' },
  { value: 'DEMOTION', label: '降级' },
  { value: 'RESIGN', label: '离职' },
]
const eventLabel: Record<string, string> = { ONBOARD: '入职', PROMOTION: '晋升', TRANSFER: '调岗', DEMOTION: '降级', RESIGN: '离职' }
const eventBadge: Record<string, string> = { ONBOARD: 'green', PROMOTION: 'blue', TRANSFER: 'gold', DEMOTION: 'red', RESIGN: 'gray' }
const eventColor: Record<string, string> = { ONBOARD: 'var(--green)', PROMOTION: 'var(--primary)', TRANSFER: 'var(--gold)', DEMOTION: 'var(--red)', RESIGN: '#999' }

// Stats
const stats = ref({ totalRecords: 0, promotions: 0, transfers: 0, activeEmployees: 0 })

// Search & Timeline
const searchEmpNo = ref('')
const currentEmpNo = ref('')
const filterType = ref('')
const timelineLoading = ref(false)
const timelineData = ref<any[]>([])

const filteredTimeline = computed(() => {
  if (!filterType.value) return timelineData.value
  return timelineData.value.filter(t => t.eventType === filterType.value)
})

async function fetchTimeline() {
  if (!searchEmpNo.value.trim()) { toast.warning('请输入员工工号'); return }
  timelineLoading.value = true
  currentEmpNo.value = searchEmpNo.value.trim()
  try {
    const data = await http.get<any[]>(`/career-track/timeline/${currentEmpNo.value}`)
    timelineData.value = data
  } catch (e: any) {
      toast.error(`加载失败: ${e?.message || e}`)
  } finally { timelineLoading.value = false }
}

async function fetchStats() {
  try {
    const data = await http.get<any>('/career-track/stats')
    stats.value = data
  } catch (e: any) {
    toast.error(`加载统计失败: ${e?.message || e}`)
  }
}

// Add Record
const showAdd = ref(false)
const adding = ref(false)
const addForm = reactive({
  empNo: '', eventType: '', eventDate: '', title: '', detail: '',
  fromPosition: '', toPosition: '',
})

async function submitAdd() {
  if (!addForm.empNo || !addForm.eventType || !addForm.eventDate || !addForm.title) {
    toast.warning('请填写必填字段'); return
  }
  adding.value = true
  try {
    await http.post('/career-track/record', addForm)
    toast.success('记录添加成功')
    showAdd.value = false
    if (currentEmpNo.value === addForm.empNo) fetchTimeline()
    resetAddForm()
  } catch (e: any) {
    toast.error(`添加失败: ${e?.message || e}`)
  } finally { adding.value = false }
}

function resetAddForm() {
  Object.assign(addForm, { empNo: '', eventType: '', eventDate: '', title: '', detail: '', fromPosition: '', toPosition: '' })
}

onMounted(() => {
  fetchStats()
})

onMounted(() => { fetchStats() })
</script>

<style scoped>
.page-container { padding: 0; }

.timeline {
  position: relative;
  padding-left: 24px;
}
.timeline::before {
  content: '';
  position: absolute;
  left: 7px;
  top: 8px;
  bottom: 8px;
  width: 2px;
  background: var(--border);
}
.timeline-item {
  position: relative;
  padding: 0 0 24px 20px;
}
.timeline-item:last-child { padding-bottom: 0; }
.timeline-dot {
  position: absolute;
  left: -20px;
  top: 4px;
  width: 12px;
  height: 12px;
  border-radius: 50%;
  border: 2px solid var(--bg2);
  box-shadow: 0 0 0 2px var(--border);
}
.timeline-content {
  background: var(--bg3);
  border-radius: var(--radius-md);
  padding: 12px 16px;
}
</style>

<template>
  <div class="page-container">
    <!-- 日历提示 -->
    <div class="card" style="padding:12px 16px;margin-bottom:12px">
      <div style="display:flex;justify-content:space-between;align-items:center">
        <div style="display:flex;gap:12px;align-items:center">
          <button class="btn btn-sm" @click="prevMonth">&lt;</button>
          <span style="font-size:16px;font-weight:600">{{ currentYear }}年{{ currentMonth }}月</span>
          <button class="btn btn-sm" @click="nextMonth">&gt;</button>
        </div>
        <div style="display:flex;gap:8px">
          <button class="btn btn-primary btn-sm" @click="showCreate = true">新建排班</button>
          <button class="btn btn-sm" @click="fetchList">刷新</button>
        </div>
      </div>
    </div>

    <!-- 迷你日历格 -->
    <div class="card" style="margin-bottom:12px">
      <div class="calendar-grid">
        <div v-for="day in weekDays" :key="day" class="calendar-header">{{ day }}</div>
        <div
          v-for="(cell, idx) in calendarCells"
          :key="idx"
          :class="['calendar-cell', { 'calendar-today': cell.isToday, 'calendar-other': !cell.inMonth }]"
        >
          <span class="cell-day">{{ cell.day }}</span>
          <span v-if="cell.scheduleCount" class="cell-badge">{{ cell.scheduleCount }}</span>
        </div>
      </div>
    </div>

    <!-- 排班列表 -->
    <div class="card">
      <div class="card-header">
        <span class="card-title">排班管理</span>
      </div>

      <div v-if="loading" class="loading-text">加载中...</div>
      <table v-else>
        <thead>
          <tr>
            <th style="width:60px">ID</th>
            <th>排班名称</th>
            <th style="width:100px">员工</th>
            <th style="width:90px">班次</th>
            <th style="width:110px">开始日期</th>
            <th style="width:110px">结束日期</th>
            <th style="width:100px">上班时间</th>
            <th style="width:100px">下班时间</th>
            <th style="width:80px">状态</th>
            <th style="width:120px">操作</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="row in tableData" :key="row.id">
            <td>{{ row.id }}</td>
            <td>{{ row.name }}</td>
            <td>{{ row.employee }}</td>
            <td><span :class="'badge-' + shiftBadge[row.shift]">{{ shiftText[row.shift] }}</span></td>
            <td>{{ row.startDate }}</td>
            <td>{{ row.endDate }}</td>
            <td>{{ row.startTime }}</td>
            <td>{{ row.endTime }}</td>
            <td><span :class="'badge-' + statusBadge[row.status]">{{ statusText[row.status] }}</span></td>
            <td>
              <div style="display:flex;gap:8px">
                <a style="cursor:pointer;color:var(--primary)" @click="handleEdit(row)">编辑</a>
                <a style="cursor:pointer;color:var(--red)" @click="handleDelete(row)">删除</a>
              </div>
            </td>
          </tr>
          <tr v-if="tableData.length === 0">
            <td colspan="10" class="empty-state">暂无排班数据</td>
          </tr>
        </tbody>
      </table>
    </div>

    <!-- 新建/编辑排班弹窗 -->
    <div v-if="showCreate" class="modal-overlay" @click.self="showCreate = false">
      <div class="modal-panel" style="width:520px">
        <div class="modal-title">
          {{ editingId ? '编辑排班' : '新建排班' }}
          <span style="cursor:pointer;font-size:18px" @click="closeModal">&times;</span>
        </div>
        <div class="form-group">
          <label>排班名称 <span class="text-red">*</span></label>
          <input v-model="form.name" placeholder="请输入排班名称" maxlength="50" />
        </div>
        <div class="form-grid" style="grid-template-columns:1fr 1fr">
          <div class="form-group">
            <label>员工 <span class="text-red">*</span></label>
            <input v-model="form.employee" placeholder="花名或工号" />
          </div>
          <div class="form-group">
            <label>班次 <span class="text-red">*</span></label>
            <select v-model="form.shift">
              <option value="" disabled>请选择</option>
              <option value="MORNING">早班</option>
              <option value="AFTERNOON">中班</option>
              <option value="NIGHT">晚班</option>
              <option value="FLEX">弹性</option>
            </select>
          </div>
        </div>
        <div class="form-grid" style="grid-template-columns:1fr 1fr">
          <div class="form-group">
            <label>开始日期 <span class="text-red">*</span></label>
            <input type="date" v-model="form.startDate" />
          </div>
          <div class="form-group">
            <label>结束日期 <span class="text-red">*</span></label>
            <input type="date" v-model="form.endDate" />
          </div>
        </div>
        <div class="form-grid" style="grid-template-columns:1fr 1fr">
          <div class="form-group">
            <label>上班时间 <span class="text-red">*</span></label>
            <input type="time" v-model="form.startTime" />
          </div>
          <div class="form-group">
            <label>下班时间 <span class="text-red">*</span></label>
            <input type="time" v-model="form.endTime" />
          </div>
        </div>
        <div style="display:flex;gap:8px;justify-content:flex-end;margin-top:16px">
          <button class="btn" @click="closeModal">取消</button>
          <button class="btn btn-primary" @click="submitForm" :disabled="submitting">
            {{ submitting ? '保存中...' : '保存' }}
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

interface Schedule {
  id: number; name: string; employee: string; shift: string
  startDate: string; endDate: string; startTime: string; endTime: string; status: string
}

const loading = ref(false)
const showCreate = ref(false)
const submitting = ref(false)
const editingId = ref<number | null>(null)
const tableData = ref<Schedule[]>([])

const currentYear = ref(new Date().getFullYear())
const currentMonth = ref(new Date().getMonth() + 1)
const weekDays = ['一', '二', '三', '四', '五', '六', '日']

const shiftBadge: Record<string, string> = { MORNING: 'blue', AFTERNOON: 'orange', NIGHT: 'purple', FLEX: 'green' }
const shiftText: Record<string, string> = { MORNING: '早班', AFTERNOON: '中班', NIGHT: '晚班', FLEX: '弹性' }
const statusBadge: Record<string, string> = { ACTIVE: 'green', DRAFT: 'gray', EXPIRED: 'gray' }
const statusText: Record<string, string> = { ACTIVE: '生效中', DRAFT: '草稿', EXPIRED: '已过期' }

const form = reactive({ name: '', employee: '', shift: '', startDate: '', endDate: '', startTime: '', endTime: '' })

const calendarCells = computed(() => {
  const cells: { day: number; inMonth: boolean; isToday: boolean; scheduleCount: number }[] = []
  const year = currentYear.value
  const month = currentMonth.value
  const firstDay = new Date(year, month - 1, 1)
  const lastDay = new Date(year, month, 0)
  let startWeekday = firstDay.getDay() || 7
  const prevMonthLast = new Date(year, month - 1, 0).getDate()
  for (let i = startWeekday - 1; i > 0; i--) {
    cells.push({ day: prevMonthLast - i + 1, inMonth: false, isToday: false, scheduleCount: 0 })
  }
  const today = new Date()
  for (let d = 1; d <= lastDay.getDate(); d++) {
    const isToday = year === today.getFullYear() && month === today.getMonth() + 1 && d === today.getDate()
    const dateStr = `${year}-${String(month).padStart(2, '0')}-${String(d).padStart(2, '0')}`
    const count = tableData.value.filter(s => s.startDate <= dateStr && s.endDate >= dateStr).length
    cells.push({ day: d, inMonth: true, isToday, scheduleCount: count })
  }
  const remaining = 7 - (cells.length % 7)
  if (remaining < 7) {
    for (let i = 1; i <= remaining; i++) {
      cells.push({ day: i, inMonth: false, isToday: false, scheduleCount: 0 })
    }
  }
  return cells
})

function prevMonth() {
  if (currentMonth.value === 1) { currentMonth.value = 12; currentYear.value-- }
  else { currentMonth.value-- }
}
function nextMonth() {
  if (currentMonth.value === 12) { currentMonth.value = 1; currentYear.value++ }
  else { currentMonth.value++ }
}

async function fetchList() {
  loading.value = true
  try {
    const res = await http.get<Schedule[]>('/attendance/schedule/list')
    tableData.value = res
  } catch (e: any) {
      toast.error(`加载失败: ${e?.message || e}`)
  } finally { loading.value = false }
}

function handleEdit(row: Schedule) {
  editingId.value = row.id
  Object.assign(form, { name: row.name, employee: row.employee, shift: row.shift, startDate: row.startDate, endDate: row.endDate, startTime: row.startTime, endTime: row.endTime })
  showCreate.value = true
}

function closeModal() {
  showCreate.value = false
  editingId.value = null
  Object.assign(form, { name: '', employee: '', shift: '', startDate: '', endDate: '', startTime: '', endTime: '' })
}

async function submitForm() {
  if (!form.name || !form.employee || !form.shift || !form.startDate || !form.endDate || !form.startTime || !form.endTime) {
    toast.error('请填写所有必填项'); return
  }
  submitting.value = true
  try {
    if (editingId.value) {
      await http.put(`/attendance/schedule/${editingId.value}`, { ...form })
      toast.success('排班已更新')
    } else {
      await http.post('/attendance/schedule', { ...form })
      toast.success('排班已创建')
    }
    closeModal()
    fetchList()
  } catch (e: any) {
    toast.error(`操作失败: ${e?.message || e}`)
  } finally { submitting.value = false }
}

async function handleDelete(row: Schedule) {
  if (!confirm(`确定删除排班「${row.name}」？此操作不可恢复。`)) return
  try {
    await http.delete(`/attendance/schedule/${row.id}`)
    toast.success('排班已删除')
    fetchList()
  } catch (e: any) {
    toast.error(`操作失败: ${e?.message || e}`)
  }
}

onMounted(fetchList)
</script>

<style scoped>
.page-container { padding: 0; }
.loading-text { text-align: center; padding: 32px; color: #999; }
.empty-state { text-align: center; color: #999; padding: 32px; }
.card-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px; }
.form-grid { display: grid; gap: 12px; }
.calendar-grid { display: grid; grid-template-columns: repeat(7, 1fr); gap: 1px; background: #e8e8e8; border: 1px solid #e8e8e8; border-radius: 6px; overflow: hidden; }
.calendar-header { background: #fafafa; text-align: center; padding: 8px 0; font-size: 12px; font-weight: 600; color: #666; }
.calendar-cell { background: #fff; text-align: center; padding: 8px 4px; min-height: 48px; position: relative; }
.calendar-today { background: #e6f4ff; }
.calendar-other { color: #ccc; }
.cell-day { font-size: 13px; }
.cell-badge { position: absolute; top: 2px; right: 4px; background: var(--primary, #1677ff); color: #fff; font-size: 10px; width: 16px; height: 16px; border-radius: 50%; display: flex; align-items: center; justify-content: center; }
.badge-purple { display: inline-block; padding: 1px 8px; border-radius: 4px; font-size: 12px; background: #f9f0ff; color: #722ed1; border: 1px solid #d3adf7; }
</style>

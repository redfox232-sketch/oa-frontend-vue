<template>
  <div class="page-container">
    <div class="card" style="padding:12px 16px">
      <div style="display:flex;flex-wrap:wrap;gap:12px;align-items:flex-end">
        <div class="form-group">
          <label>开始日期</label>
          <input type="date" v-model="searchForm.dateStart" style="width:140px" />
        </div>
        <div class="form-group">
          <label>结束日期</label>
          <input type="date" v-model="searchForm.dateEnd" style="width:140px" />
        </div>
        <div class="form-group">
          <label>部门</label>
          <select v-model="searchForm.deptId" style="width:140px">
            <option value="">全部部门</option>
            <option :value="1">技术部</option>
            <option :value="2">产品部</option>
            <option :value="3">运营部</option>
          </select>
        </div>
        <div class="form-group">
          <label>类型</label>
          <select v-model="searchForm.type" style="width:120px">
            <option value="">打卡类型</option>
            <option value="NORMAL">正常</option>
            <option value="LATE">迟到</option>
            <option value="EARLY">早退</option>
            <option value="ABSENT">缺勤</option>
          </select>
        </div>
        <div style="display:flex;gap:8px">
          <button class="btn btn-primary btn-sm" @click="fetchList">查询</button>
          <button class="btn btn-sm" @click="resetSearch">重置</button>
        </div>
      </div>
    </div>

    <!-- 统计卡片 -->
    <div class="kpi-row" style="margin:16px 0;grid-template-columns:repeat(4, 1fr)">
      <div class="kpi" v-for="s in todayStats" :key="s.label">
        <div class="kpi-val" :style="{ color: s.color }">{{ s.value }}<span style="font-size:14px;font-weight:400;margin-left:2px">{{ s.suffix }}</span></div>
        <div class="kpi-label">{{ s.label }}</div>
      </div>
    </div>

    <div class="card">
      <div class="card-title" style="justify-content:space-between">
        <span>打卡记录</span>
        <button class="btn btn-sm">导出记录</button>
      </div>
      <div v-if="loading" class="empty-state">加载中...</div>
      <table v-else>
        <thead>
          <tr>
            <th style="width:110px">日期</th>
            <th style="width:90px">工号</th>
            <th style="width:90px">姓名</th>
            <th>部门</th>
            <th style="width:90px">上班打卡</th>
            <th style="width:90px">上班状态</th>
            <th style="width:90px">下班打卡</th>
            <th style="width:90px">下班状态</th>
            <th style="width:90px">工时</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="record in tableData" :key="record.id">
            <td>{{ record.date }}</td>
            <td>{{ record.employeeNo }}</td>
            <td>{{ record.name }}</td>
            <td>{{ record.deptName }}</td>
            <td>{{ record.checkInTime }}</td>
            <td>
              <span :class="'badge-' + typeColorCss[record.checkInType]">{{ typeText[record.checkInType] }}</span>
            </td>
            <td>{{ record.checkOutTime }}</td>
            <td>
              <span v-if="record.checkOutType" :class="'badge-' + typeColorCss[record.checkOutType]">{{ typeText[record.checkOutType] }}</span>
              <span v-else style="color:#999">--</span>
            </td>
            <td>{{ record.duration }}小时</td>
          </tr>
          <tr v-if="tableData.length === 0">
            <td colspan="9" class="empty-state">暂无数据</td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue'

const loading = ref(false)
const searchForm = reactive({ dateStart: '', dateEnd: '', deptId: '' as any, type: '' })

const typeColorCss: Record<string, string> = { NORMAL: 'green', LATE: 'gold', EARLY: 'gold', ABSENT: 'red' }
const typeText: Record<string, string> = { NORMAL: '正常', LATE: '迟到', EARLY: '早退', ABSENT: '缺勤' }

const todayStats = ref([
  { label: '今日应出勤', value: 128, suffix: '人', color: '#1677ff' },
  { label: '已打卡', value: 115, suffix: '人', color: '#52c41a' },
  { label: '迟到', value: 8, suffix: '人', color: '#faad14' },
  { label: '缺勤', value: 5, suffix: '人', color: '#ff4d4f' },
])

const tableData = ref([
  { id: 1, date: '2026-04-10', employeeNo: 'L001', name: '张三', deptName: '技术部', checkInTime: '09:02', checkInType: 'NORMAL', checkOutTime: '18:35', checkOutType: 'NORMAL', duration: 9.5 },
  { id: 2, date: '2026-04-10', employeeNo: 'L002', name: '李四', deptName: '产品部', checkInTime: '09:45', checkInType: 'LATE', checkOutTime: '18:00', checkOutType: 'NORMAL', duration: 8.25 },
  { id: 3, date: '2026-04-10', employeeNo: 'L003', name: '王五', deptName: '运营部', checkInTime: '08:55', checkInType: 'NORMAL', checkOutTime: '17:20', checkOutType: 'EARLY', duration: 8.4 },
  { id: 4, date: '2026-04-10', employeeNo: 'L004', name: '赵六', deptName: '财务部', checkInTime: '--', checkInType: 'ABSENT', checkOutTime: '--', checkOutType: 'ABSENT', duration: 0 },
  { id: 5, date: '2026-04-09', employeeNo: 'L001', name: '张三', deptName: '技术部', checkInTime: '08:58', checkInType: 'NORMAL', checkOutTime: '19:10', checkOutType: 'NORMAL', duration: 10.2 },
  { id: 6, date: '2026-04-09', employeeNo: 'L002', name: '李四', deptName: '产品部', checkInTime: '09:05', checkInType: 'NORMAL', checkOutTime: '18:02', checkOutType: 'NORMAL', duration: 8.95 },
])

function fetchList() { loading.value = true; setTimeout(() => { loading.value = false }, 400) }
function resetSearch() { Object.assign(searchForm, { dateStart: '', dateEnd: '', deptId: '', type: '' }) }

onMounted(fetchList)
</script>

<style scoped>
.page-container { padding: 0; }
</style>

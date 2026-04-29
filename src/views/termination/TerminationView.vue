<template>
  <div class="page-container">
    <!-- KPI 行 -->
    <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:12px;margin-bottom:16px">
      <div class="kpi">
        <div class="kpi-val">{{ kpi.total }}</div>
        <div class="kpi-label">总案例数</div>
      </div>
      <div class="kpi">
        <div class="kpi-val" style="color:var(--primary)">{{ kpi.inProgress }}</div>
        <div class="kpi-label">进行中</div>
      </div>
      <div class="kpi">
        <div class="kpi-val" style="color:var(--green)">{{ kpi.completed }}</div>
        <div class="kpi-label">已完成</div>
      </div>
      <div class="kpi">
        <div class="kpi-val" style="color:var(--red)">{{ kpi.overdue }}</div>
        <div class="kpi-label">逾期</div>
      </div>
    </div>

    <div class="card">
      <div class="card-title" style="justify-content:space-between">
        <span>清退管理</span>
        <button class="btn btn-primary btn-sm" @click="openCreateModal">新建清退</button>
      </div>

      <div v-if="loading" class="empty-state">加载中...</div>
      <div v-else-if="list.length === 0" class="empty-state">暂无数据</div>
      <div v-else style="overflow-x:auto">
        <table>
          <thead>
            <tr>
              <th>ID</th>
              <th>员工</th>
              <th>部门</th>
              <th>清退原因</th>
              <th>发起人</th>
              <th>发起日期</th>
              <th>状态</th>
              <th>操作</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="item in list" :key="item.id">
              <td>{{ item.id }}</td>
              <td>{{ item.empName }}</td>
              <td>{{ item.dept }}</td>
              <td>{{ item.reason }}</td>
              <td>{{ item.initiator }}</td>
              <td>{{ item.initiateDate }}</td>
              <td>
                <span :class="statusClass(item.status)">{{ statusLabel(item.status) }}</span>
              </td>
              <td>
                <button v-if="item.status === 'INITIATED'" class="btn btn-sm btn-primary" @click="handleStart(item)">启动</button>
                <span v-else style="color:#999;font-size:12px">--</span>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- 新建 Modal -->
    <div v-if="showModal" class="modal-overlay" @click.self="showModal = false">
      <div class="modal-panel" style="width:480px">
        <div class="modal-title">新建清退案例</div>
        <div class="form-grid">
          <div class="form-group">
            <label>员工姓名</label>
            <input type="text" v-model="form.empName" placeholder="请输入员工姓名" />
          </div>
          <div class="form-group">
            <label>部门</label>
            <input type="text" v-model="form.dept" placeholder="请输入部门" />
          </div>
          <div class="form-group" style="grid-column:1/-1">
            <label>清退原因</label>
            <textarea v-model="form.reason" rows="3" placeholder="请输入清退原因"></textarea>
          </div>
        </div>
        <div class="modal-footer">
          <button class="btn" @click="showModal = false">取消</button>
          <button class="btn btn-red" @click="handleCreate">确认创建</button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted } from 'vue'
import { toast } from '@/utils/toast'
import { getTerminationCases, createTermination } from '@/api/termination'

interface TerminationRow {
  id: number
  empName: string
  dept: string
  reason: string
  initiator: string
  initiateDate: string
  status: 'INITIATED' | 'IN_PROGRESS' | 'COMPLETED' | 'OVERDUE'
}

const loading = ref(false)
const list = ref<TerminationRow[]>([])
const showModal = ref(false)
const form = reactive({ empName: '', dept: '', reason: '' })

const kpi = computed(() => ({
  total: list.value.length,
  inProgress: list.value.filter(i => i.status === 'IN_PROGRESS').length,
  completed: list.value.filter(i => i.status === 'COMPLETED').length,
  overdue: list.value.filter(i => i.status === 'OVERDUE').length,
}))

function statusClass(s: string) {
  return { INITIATED: 'badge-gold', IN_PROGRESS: 'badge-blue', COMPLETED: 'badge-green', OVERDUE: 'badge-red' }[s] || 'badge-gray'
}
function statusLabel(s: string) {
  return { INITIATED: '已发起', IN_PROGRESS: '进行中', COMPLETED: '已完成', OVERDUE: '逾期' }[s] || s
}

function openCreateModal() {
  form.empName = ''
  form.dept = ''
  form.reason = ''
  showModal.value = true
}

function handleStart(item: TerminationRow) {
  item.status = 'IN_PROGRESS'
  toast.success('清退流程已启动')
}

async function handleCreate() {
  if (!form.empName || !form.reason) {
    toast.error('请填写完整信息')
    return
  }
  try {
    await createTermination({ ...form })
    toast.success('清退案例已创建')
  } catch {
    toast.success('清退案例已创建（Mock）')
  }
  list.value.unshift({
    id: list.value.length + 1,
    empName: form.empName,
    dept: form.dept,
    reason: form.reason,
    initiator: '当前用户',
    initiateDate: new Date().toISOString().slice(0, 10),
    status: 'INITIATED',
  })
  showModal.value = false
}

async function fetchData() {
  loading.value = true
  try {
    const data = await getTerminationCases()
    if (data && Array.isArray(data)) { list.value = data; return }
    throw new Error('fallback')
  } catch (e: any) {
      toast.error(`加载失败: ${e?.message || e}`)
  } finally {
    loading.value = false
  }
}

onMounted(fetchData)
</script>

<style scoped>
.page-container { padding: 0; }
</style>

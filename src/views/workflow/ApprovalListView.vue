<template>
  <div class="page-container">
    <div class="card">
      <form class="filter-bar" @submit.prevent="fetchList">
        <div class="form-group">
          <label>申请类型</label>
          <select v-model="searchForm.type" style="width: 120px">
            <option value="">全部类型</option>
            <option value="LEAVE">请假</option>
            <option value="EXPENSE">报销</option>
            <option value="OVERTIME">加班</option>
          </select>
        </div>
        <div class="form-group">
          <label>审批状态</label>
          <select v-model="searchForm.status" style="width: 120px">
            <option value="">全部状态</option>
            <option value="PENDING">待审批</option>
            <option value="APPROVED">已批准</option>
            <option value="REJECTED">已拒绝</option>
          </select>
        </div>
        <div class="form-group">
          <label>申请人</label>
          <input v-model="searchForm.applicant" placeholder="姓名" style="width: 120px" />
        </div>
        <div class="form-group">
          <label>开始日期</label>
          <input type="date" v-model="searchForm.dateStart" style="width: 140px" />
        </div>
        <div class="form-group">
          <label>结束日期</label>
          <input type="date" v-model="searchForm.dateEnd" style="width: 140px" />
        </div>
        <div class="form-group" style="justify-content: flex-end">
          <button type="submit" class="btn btn-primary">查询</button>
        </div>
      </form>
    </div>

    <!-- 待审批统计 -->
    <div class="kpi-row">
      <div class="kpi">
        <div class="kpi-val" style="color: var(--red)">{{ pendingCount }}</div>
        <div class="kpi-label">待我审批</div>
      </div>
      <div class="kpi">
        <div class="kpi-val" style="color: var(--green)">12</div>
        <div class="kpi-label">今日已处理</div>
      </div>
      <div class="kpi">
        <div class="kpi-val">68</div>
        <div class="kpi-label">本月审批总量</div>
      </div>
      <div class="kpi">
        <div class="kpi-val">2.3 <span style="font-size:14px;font-weight:400">小时</span></div>
        <div class="kpi-label">平均处理时长</div>
      </div>
    </div>

    <div class="card">
      <div class="tabs">
        <div class="tab" :class="{ active: activeTab === 'pending' }" @click="activeTab = 'pending'; handleTabChange()">
          待我审批
          <span v-if="pendingCount" class="badge-red" style="margin-left:6px;font-size:10px">{{ pendingCount }}</span>
        </div>
        <div class="tab" :class="{ active: activeTab === 'done' }" @click="activeTab = 'done'; handleTabChange()">已处理</div>
        <div class="tab" :class="{ active: activeTab === 'all' }" @click="activeTab = 'all'; handleTabChange()">全部</div>
      </div>

      <div v-if="loading" class="empty-state">加载中...</div>
      <table v-else>
        <thead>
          <tr>
            <th>任务名称</th>
            <th style="width:100px">申请人</th>
            <th style="width:120px">部门</th>
            <th>申请内容</th>
            <th style="width:160px">提交时间</th>
            <th style="width:90px">状态</th>
            <th style="width:150px">操作</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="record in paginatedData" :key="record.taskId">
            <td class="truncate" style="max-width:200px">{{ record.taskName }}</td>
            <td>{{ record.applicantName }}</td>
            <td>{{ record.deptName }}</td>
            <td class="truncate" style="max-width:200px">{{ record.title }}</td>
            <td>{{ record.createTime }}</td>
            <td>
              <span :class="statusBadge[record.status]">{{ statusText[record.status] }}</span>
            </td>
            <td>
              <div style="display:flex;align-items:center;gap:8px">
                <a @click="openDetail(record)" style="cursor:pointer;color:var(--primary)">查看</a>
                <template v-if="record.status === 'PENDING'">
                  <a @click="confirmApprove(record)" style="cursor:pointer;color:var(--green)">批准</a>
                  <a @click="openReject(record)" style="cursor:pointer;color:var(--red)">拒绝</a>
                </template>
              </div>
            </td>
          </tr>
          <tr v-if="!filteredData.length">
            <td colspan="7" class="empty-state">暂无数据</td>
          </tr>
        </tbody>
      </table>
      <div v-if="filteredData.length" class="pagination">
        <span class="page-info">共 {{ filteredData.length }} 条</span>
        <button :disabled="currentPage <= 1" @click="currentPage--">&lt;</button>
        <button class="active">{{ currentPage }}</button>
        <button :disabled="currentPage >= totalPages" @click="currentPage++">></button>
      </div>
    </div>

    <!-- 审批详情弹窗 -->
    <div v-if="detailVisible" class="modal-overlay" @click.self="detailVisible = false">
      <div class="modal-panel" style="max-width:680px">
        <div class="modal-title">
          审批详情
          <span style="cursor:pointer;font-size:18px" @click="detailVisible = false">&times;</span>
        </div>
        <template v-if="currentRecord">
          <div class="descriptions">
            <div class="desc-item"><div class="desc-label">申请编号</div><div class="desc-value">{{ currentRecord.businessKey }}</div></div>
            <div class="desc-item"><div class="desc-label">申请类型</div><div class="desc-value">{{ typeText[currentRecord.bizType] }}</div></div>
            <div class="desc-item"><div class="desc-label">申请人</div><div class="desc-value">{{ currentRecord.applicantName }}</div></div>
            <div class="desc-item"><div class="desc-label">申请时间</div><div class="desc-value">{{ currentRecord.createTime }}</div></div>
            <div class="desc-item" style="grid-column: 1/-1"><div class="desc-label">内容</div><div class="desc-value">{{ currentRecord.title }}</div></div>
            <div class="desc-item" style="grid-column: 1/-1">
              <div class="desc-label">当前状态</div>
              <div class="desc-value"><span :class="statusBadge[currentRecord.status]">{{ statusText[currentRecord.status] }}</span></div>
            </div>
          </div>
          <!-- 审批流程 -->
          <div style="margin-top: 20px">
            <div class="timeline">
              <div class="timeline-item">
                <div class="timeline-dot" style="background:var(--green)"></div>
                <div class="timeline-content">申请提交 · {{ currentRecord.createTime }} · {{ currentRecord.applicantName }}</div>
              </div>
              <div class="timeline-item">
                <div class="timeline-dot" :style="{ background: currentRecord.status === 'PENDING' ? 'var(--primary)' : currentRecord.status === 'APPROVED' ? 'var(--green)' : 'var(--red)' }"></div>
                <div class="timeline-content">
                  {{ currentRecord.status === 'PENDING' ? '等待审批' : currentRecord.status === 'APPROVED' ? '审批通过' : '审批拒绝' }}
                </div>
              </div>
            </div>
          </div>
          <div v-if="currentRecord.status === 'PENDING'" style="margin-top: 16px; text-align: right; display:flex; gap:8px; justify-content:flex-end">
            <button class="btn btn-primary" @click="approve(currentRecord); detailVisible = false">批准</button>
            <button class="btn btn-red" @click="openReject(currentRecord); detailVisible = false">拒绝</button>
          </div>
        </template>
      </div>
    </div>

    <!-- 拒绝原因弹窗 -->
    <div v-if="rejectVisible" class="modal-overlay" @click.self="rejectVisible = false">
      <div class="modal-panel" style="max-width:480px">
        <div class="modal-title">
          拒绝原因
          <span style="cursor:pointer;font-size:18px" @click="rejectVisible = false">&times;</span>
        </div>
        <textarea v-model="rejectReason" rows="4" placeholder="请填写拒绝原因（必填）"></textarea>
        <div class="modal-footer">
          <button class="btn" @click="rejectVisible = false">取消</button>
          <button class="btn btn-primary" @click="handleReject" :disabled="rejecting">
            {{ rejecting ? '提交中...' : '确认拒绝' }}
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted } from 'vue'
import { toast } from '@/utils/toast'
import { getTodoTasks, handleTask } from '@/api/workflow'
import type { TodoTask } from '@/api/workflow'

const loading = ref(false)
const detailVisible = ref(false)
const rejectVisible = ref(false)
const rejecting = ref(false)
const currentRecord = ref<any>(null)
const rejectReason = ref('')
const activeTab = ref('pending')
const currentPage = ref(1)
const pageSize = 10

const searchForm = reactive({ type: '', status: '', applicant: '', dateStart: '', dateEnd: '' })

const typeColor: Record<string, string> = { LEAVE: 'blue', EXPENSE: 'purple', OVERTIME: 'gold', HC: 'blue', PERF: 'green' }
const typeText: Record<string, string> = { LEAVE: '请假', EXPENSE: '报销', OVERTIME: '加班', HC: 'HC流转', PERF: '绩效' }
const statusBadge: Record<string, string> = { PENDING: 'badge-blue', APPROVED: 'badge-green', REJECTED: 'badge-red' }
const statusText: Record<string, string> = { PENDING: '待审批', APPROVED: '已批准', REJECTED: '已拒绝' }

// 待办任务（后端真实数据）
const todoTasks = ref<(TodoTask & { status: string })[]>([])
// 已处理任务
const doneData = ref<(TodoTask & { status: string })[]>([])

const pendingCount = computed(() => todoTasks.value.filter(d => d.status === 'PENDING').length)
const filteredData = computed(() => {
  if (activeTab.value === 'pending') return todoTasks.value.filter(d => d.status === 'PENDING')
  if (activeTab.value === 'done') return doneData.value
  return [...todoTasks.value, ...doneData.value]
})
const totalPages = computed(() => Math.ceil(filteredData.value.length / pageSize))
const paginatedData = computed(() => {
  const start = (currentPage.value - 1) * pageSize
  return filteredData.value.slice(start, start + pageSize)
})

async function fetchList() {
  loading.value = true
  try {
    const tasks = await getTodoTasks()
    todoTasks.value = tasks.map(t => ({ ...t, id: parseInt(t.taskId) || 0, status: 'PENDING' }))
  } catch (e: any) {
      toast.error(`加载失败: ${e?.message || e}`)
  } finally {
    loading.value = false
  }
}

function handleTabChange() { currentPage.value = 1 }
function openDetail(record: any) { currentRecord.value = record; detailVisible.value = true }
function openReject(record: any) { currentRecord.value = record; rejectReason.value = ''; rejectVisible.value = true }

function confirmApprove(record: any) {
  if (confirm('确认批准该申请？')) approve(record)
}

async function approve(record: any) {
  try {
    await handleTask({ taskId: record.taskId, action: 'APPROVE', comment: '同意' })
    record.status = 'APPROVED'
    toast.success(`已批准：${record.taskName}`)
  } catch {
    toast.error('审批操作失败')
  }
}

async function handleReject() {
  if (!rejectReason.value.trim()) { toast.error('请填写拒绝原因'); return }
  rejecting.value = true
  try {
    if (currentRecord.value) {
      await handleTask({ taskId: currentRecord.value.taskId, action: 'REJECT', comment: rejectReason.value })
      currentRecord.value.status = 'REJECTED'
    }
    rejectVisible.value = false
    toast.success('已拒绝')
  } catch {
    toast.error('拒绝操作失败')
  } finally {
    rejecting.value = false
  }
}

onMounted(fetchList)
</script>

<style scoped>
.page-container { padding: 0; }
.filter-bar { display: flex; flex-wrap: wrap; gap: 12px; align-items: flex-end; }
.timeline { display: flex; flex-direction: column; gap: 16px; padding-left: 8px; }
.timeline-item { display: flex; align-items: flex-start; gap: 12px; }
.timeline-dot { width: 10px; height: 10px; border-radius: 50%; margin-top: 5px; flex-shrink: 0; }
.timeline-content { font-size: 13px; color: var(--text3); }
</style>

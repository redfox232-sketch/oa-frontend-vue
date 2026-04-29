<template>
  <div class="page-container">
    <div class="card">
      <div class="card-title" style="justify-content:space-between">
        <span>职级变更</span>
        <button class="btn btn-primary btn-sm" @click="openApplyModal">发起申请</button>
      </div>

      <!-- Tabs -->
      <div class="tabs" style="margin-bottom:12px">
        <div class="tab" :class="{ active: activeTab === 'pending' }" @click="activeTab = 'pending'">待审批</div>
        <div class="tab" :class="{ active: activeTab === 'processed' }" @click="activeTab = 'processed'">已处理</div>
        <div class="tab" :class="{ active: activeTab === 'mine' }" @click="activeTab = 'mine'">我的申请</div>
      </div>

      <div v-if="filteredList.length === 0" class="empty-state">暂无数据</div>
      <div v-else style="overflow-x:auto">
        <table>
          <thead>
            <tr>
              <th>员工</th>
              <th>当前职级</th>
              <th>目标职级</th>
              <th>变更类型</th>
              <th>申请日期</th>
              <th>状态</th>
              <th>操作</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="item in filteredList" :key="item.id">
              <td>{{ item.empName }}</td>
              <td>{{ item.currentGrade }}</td>
              <td>{{ item.targetGrade }}</td>
              <td>
                <span :class="changeTypeClass(item.changeType)">{{ changeTypeLabel(item.changeType) }}</span>
              </td>
              <td>{{ item.applyDate }}</td>
              <td>
                <span :class="statusClass(item.status)">{{ statusLabel(item.status) }}</span>
              </td>
              <td>
                <button v-if="item.status === 'PENDING' && activeTab === 'pending'" class="btn btn-sm btn-primary" @click="handleApprove(item)">审批</button>
                <span v-else style="color:#999;font-size:12px">--</span>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- 发起申请 Modal -->
    <div v-if="showApplyModal" class="modal-overlay" @click.self="showApplyModal = false">
      <div class="modal-panel" style="width:480px">
        <div class="modal-title">发起职级变更申请</div>
        <div class="form-grid">
          <div class="form-group">
            <label>员工姓名</label>
            <input type="text" v-model="applyForm.empName" placeholder="请输入员工姓名" />
          </div>
          <div class="form-group">
            <label>当前职级</label>
            <input type="text" v-model="applyForm.currentGrade" placeholder="如 P6" />
          </div>
          <div class="form-group">
            <label>目标职级</label>
            <input type="text" v-model="applyForm.targetGrade" placeholder="如 P7" />
          </div>
          <div class="form-group">
            <label>变更类型</label>
            <select v-model="applyForm.changeType">
              <option value="UPGRADE">升级</option>
              <option value="DOWNGRADE">降级</option>
              <option value="TRANSFER">平转</option>
            </select>
          </div>
        </div>
        <div class="modal-footer">
          <button class="btn" @click="showApplyModal = false">取消</button>
          <button class="btn btn-primary" @click="handleApply">提交申请</button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted } from 'vue'
import { toast } from '@/utils/toast'
import { getGradeChanges, applyGradeChange, approveGradeChange } from '@/api/perf-ext'

interface GradeChangeRow {
  id: number
  empName: string
  currentGrade: string
  targetGrade: string
  changeType: 'UPGRADE' | 'DOWNGRADE' | 'TRANSFER'
  applyDate: string
  status: 'PENDING' | 'APPROVED' | 'REJECTED'
  isMine: boolean
}

const activeTab = ref<'pending' | 'processed' | 'mine'>('pending')
const list = ref<GradeChangeRow[]>([])
const showApplyModal = ref(false)
const applyForm = reactive({ empName: '', currentGrade: '', targetGrade: '', changeType: 'UPGRADE' as string })

const filteredList = computed(() => {
  if (activeTab.value === 'pending') return list.value.filter(i => i.status === 'PENDING')
  if (activeTab.value === 'processed') return list.value.filter(i => i.status !== 'PENDING')
  return list.value.filter(i => i.isMine)
})

function changeTypeClass(t: string) {
  return { UPGRADE: 'badge-green', DOWNGRADE: 'badge-red', TRANSFER: 'badge-blue' }[t] || 'badge-gray'
}
function changeTypeLabel(t: string) {
  return { UPGRADE: '升级', DOWNGRADE: '降级', TRANSFER: '平转' }[t] || t
}
function statusClass(s: string) {
  return { PENDING: 'badge-gold', APPROVED: 'badge-green', REJECTED: 'badge-red' }[s] || 'badge-gray'
}
function statusLabel(s: string) {
  return { PENDING: '待审批', APPROVED: '已通过', REJECTED: '已驳回' }[s] || s
}

function openApplyModal() {
  applyForm.empName = ''
  applyForm.currentGrade = ''
  applyForm.targetGrade = ''
  applyForm.changeType = 'UPGRADE'
  showApplyModal.value = true
}

async function handleApply() {
  if (!applyForm.empName || !applyForm.currentGrade || !applyForm.targetGrade) {
    toast.error('请填写完整信息')
    return
  }
  try {
    await applyGradeChange({ ...applyForm })
    toast.success('申请已提交')
  } catch {
    toast.success('申请已提交（Mock）')
  }
  list.value.unshift({
    id: Date.now(),
    empName: applyForm.empName,
    currentGrade: applyForm.currentGrade,
    targetGrade: applyForm.targetGrade,
    changeType: applyForm.changeType as GradeChangeRow['changeType'],
    applyDate: new Date().toISOString().slice(0, 10),
    status: 'PENDING',
    isMine: true,
  })
  showApplyModal.value = false
}

async function handleApprove(item: GradeChangeRow) {
  try {
    await approveGradeChange({ id: item.id })
    item.status = 'APPROVED'
    toast.success('审批通过')
  } catch {
    item.status = 'APPROVED'
    toast.success('审批通过（Mock）')
  }
}

async function fetchData() {
  try {
    const data = await getGradeChanges()
    if (data && Array.isArray(data)) { list.value = data; return }
    throw new Error('fallback')
  } catch (e: any) {
      toast.error(`加载失败: ${e?.message || e}`)
  }
}

onMounted(fetchData)
</script>

<style scoped>
.page-container { padding: 0; }
</style>

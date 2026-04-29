<template>
  <div class="page-container">
    <div class="card">
      <div class="card-title">角色码变更</div>

      <!-- Tabs -->
      <div class="tabs">
        <div class="tab" :class="{ active: activeTab === 'L5A1' }" @click="switchTab('L5A1')">
          L5A1待审批
          <span v-if="counts.L5A1" class="badge-red" style="margin-left: 4px; font-size: 10px">{{ counts.L5A1 }}</span>
        </div>
        <div class="tab" :class="{ active: activeTab === 'HRBP' }" @click="switchTab('HRBP')">
          HRBP待审批
          <span v-if="counts.HRBP" class="badge-red" style="margin-left: 4px; font-size: 10px">{{ counts.HRBP }}</span>
        </div>
        <div class="tab" :class="{ active: activeTab === 'L6' }" @click="switchTab('L6')">
          L6待审批
          <span v-if="counts.L6" class="badge-red" style="margin-left: 4px; font-size: 10px">{{ counts.L6 }}</span>
        </div>
      </div>

      <!-- 表格 -->
      <div class="table-wrap">
        <div v-if="loading" class="table-loading">加载中...</div>
        <table v-else>
          <thead>
            <tr>
              <th style="width: 60px">ID</th>
              <th style="width: 100px">员工工号</th>
              <th style="width: 90px">员工姓名</th>
              <th style="width: 110px">当前角色码</th>
              <th style="width: 110px">目标角色码</th>
              <th>变更原因</th>
              <th style="width: 100px">申请人</th>
              <th style="width: 155px">申请时间</th>
              <th style="width: 90px">当前阶段</th>
              <th style="width: 140px">操作</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="record in paginatedData" :key="record.id">
              <td>{{ record.id }}</td>
              <td>{{ record.empNo }}</td>
              <td>{{ record.empName }}</td>
              <td><span class="badge-gray">{{ record.currentCode }}</span></td>
              <td><span class="badge-blue">{{ record.targetCode }}</span></td>
              <td class="truncate" style="max-width: 200px" :title="record.reason">{{ record.reason }}</td>
              <td>{{ record.applicant }}</td>
              <td>{{ record.applyTime }}</td>
              <td>
                <span :class="stageBadge[record.stage]">{{ stageLabel[record.stage] }}</span>
              </td>
              <td>
                <div style="display: flex; gap: 8px; align-items: center">
                  <a @click="openDetail(record)" style="color: var(--primary); cursor: pointer">详情</a>
                  <a @click="handleApprove(record)" style="color: var(--green); cursor: pointer">通过</a>
                  <a @click="openReject(record)" style="color: var(--red); cursor: pointer">驳回</a>
                </div>
              </td>
            </tr>
            <tr v-if="pendingList.length === 0">
              <td colspan="10" class="empty-state">当前阶段暂无待审批记录</td>
            </tr>
          </tbody>
        </table>
        <div v-if="pendingList.length > 0" class="pagination">
          <span class="page-info">共 {{ pendingList.length }} 条</span>
          <button :disabled="currentPage <= 1" @click="currentPage--">&lt;</button>
          <button class="active">{{ currentPage }}</button>
          <button :disabled="currentPage >= totalPages" @click="currentPage++">&gt;</button>
        </div>
      </div>
    </div>

    <!-- 详情弹窗 -->
    <div v-if="detailVisible" class="modal-overlay" @click.self="detailVisible = false">
      <div class="modal-panel" style="max-width: 580px">
        <div class="modal-header">
          <span class="modal-title">角色码变更详情</span>
          <button class="modal-close" @click="detailVisible = false">&times;</button>
        </div>
        <div class="modal-body" v-if="currentRecord">
          <div class="descriptions">
            <div class="desc-item"><div class="desc-label">工单ID</div><div class="desc-value">{{ currentRecord.id }}</div></div>
            <div class="desc-item"><div class="desc-label">员工</div><div class="desc-value">{{ currentRecord.empName }}（{{ currentRecord.empNo }}）</div></div>
            <div class="desc-item"><div class="desc-label">当前角色码</div><div class="desc-value"><span class="badge-gray">{{ currentRecord.currentCode }}</span></div></div>
            <div class="desc-item"><div class="desc-label">目标角色码</div><div class="desc-value"><span class="badge-blue">{{ currentRecord.targetCode }}</span></div></div>
            <div class="desc-item" style="grid-column: 1/-1"><div class="desc-label">变更原因</div><div class="desc-value">{{ currentRecord.reason }}</div></div>
            <div class="desc-item"><div class="desc-label">申请人</div><div class="desc-value">{{ currentRecord.applicant }}</div></div>
            <div class="desc-item"><div class="desc-label">申请时间</div><div class="desc-value">{{ currentRecord.applyTime }}</div></div>
          </div>
          <div class="approval-flow">
            <div class="flow-title">审批流程</div>
            <div class="flow-steps">
              <div v-for="(step, i) in approvalSteps" :key="i" class="flow-step" :class="{ done: step.done, current: step.current }">
                <div class="flow-step-dot"></div>
                <div class="flow-step-label">{{ step.label }}</div>
                <div class="flow-step-status">{{ step.status }}</div>
              </div>
            </div>
          </div>
        </div>
        <div class="modal-footer">
          <button class="btn" @click="detailVisible = false">关闭</button>
        </div>
      </div>
    </div>

    <!-- 驳回弹窗 -->
    <div v-if="rejectVisible" class="modal-overlay" @click.self="rejectVisible = false">
      <div class="modal-panel" style="max-width: 440px">
        <div class="modal-header">
          <span class="modal-title">驳回角色码变更</span>
          <button class="modal-close" @click="rejectVisible = false">&times;</button>
        </div>
        <div class="modal-body">
          <div class="form-group">
            <label>驳回原因 <span class="required">*</span></label>
            <textarea v-model="rejectReason" rows="4" placeholder="请填写驳回原因"></textarea>
          </div>
        </div>
        <div class="modal-footer">
          <button class="btn" @click="rejectVisible = false">取消</button>
          <button class="btn btn-red" @click="handleReject" :disabled="rejecting">{{ rejecting ? '提交中...' : '确认驳回' }}</button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted } from 'vue'
import { http } from '@/utils/request'
import { toast } from '@/utils/toast'

interface RoleChangeRecord {
  id: number; empNo: string; empName: string
  currentCode: string; targetCode: string; reason: string
  applicant: string; applyTime: string; stage: string
}

const activeTab = ref('L5A1')
const loading = ref(false)
const rejecting = ref(false)
const detailVisible = ref(false)
const rejectVisible = ref(false)
const currentPage = ref(1)
const pageSize = 10

const pendingList = ref<RoleChangeRecord[]>([])
const currentRecord = ref<RoleChangeRecord | null>(null)
const rejectReason = ref('')
const counts = reactive({ L5A1: 0, HRBP: 0, L6: 0 })

const stageLabel: Record<string, string> = { L5A1: 'L5A1审批', HRBP: 'HRBP审批', L6: 'L6审批' }
const stageBadge: Record<string, string> = { L5A1: 'badge-blue', HRBP: 'badge-gold', L6: 'badge-purple' }

const approvalSteps = computed(() => {
  if (!currentRecord.value) return []
  const stage = currentRecord.value.stage
  const stages = ['L5A1', 'HRBP', 'L6']
  const idx = stages.indexOf(stage)
  return stages.map((s, i) => ({
    label: stageLabel[s],
    done: i < idx,
    current: i === idx,
    status: i < idx ? '已通过' : i === idx ? '待审批' : '未到达',
  }))
})

const totalPages = computed(() => Math.max(1, Math.ceil(pendingList.value.length / pageSize)))
const paginatedData = computed(() => {
  const start = (currentPage.value - 1) * pageSize
  return pendingList.value.slice(start, start + pageSize)
})


async function fetchPending(stage: string) {
  loading.value = true
  currentPage.value = 1
  try {
    const res = await http.get<RoleChangeRecord[]>(`/system/role-change/pending/${stage}`)
    pendingList.value = Array.isArray(res) ? res : []
  } catch (e: any) {
      toast.error(`加载失败: ${e?.message || e}`)
  } finally { loading.value = false }
}

async function fetchCounts() {
  for (const stage of ['L5A1', 'HRBP', 'L6'] as const) {
    try {
      const res = await http.get<RoleChangeRecord[]>(`/system/role-change/pending/${stage}`)
      counts[stage] = Array.isArray(res) ? res.length : 0
    } catch (e: any) {
        toast.error(`加载失败: ${e?.message || e}`)
    }
  }
}

function switchTab(stage: string) {
  activeTab.value = stage
  fetchPending(stage)
}

function openDetail(record: RoleChangeRecord) {
  currentRecord.value = record
  detailVisible.value = true
}

function openReject(record: RoleChangeRecord) {
  currentRecord.value = record
  rejectReason.value = ''
  rejectVisible.value = true
}

async function handleApprove(record: RoleChangeRecord) {
  const endpoint = activeTab.value === 'L5A1' ? 'l5a1-approve' : activeTab.value === 'HRBP' ? 'hrbp-approve' : 'l6-approve'
  try {
    await http.post(`/system/role-change/${record.id}/${endpoint}`, { action: 'APPROVE' })
    toast.success(`工单 #${record.id} 审批通过`)
    pendingList.value = pendingList.value.filter(r => r.id !== record.id)
    counts[activeTab.value as keyof typeof counts]--
  } catch (e: any) {
    toast.error(`审批失败: ${e?.message || e}`)
  }
}

async function handleReject() {
  if (!rejectReason.value.trim()) { toast.error('请填写驳回原因'); return }
  if (!currentRecord.value) return
  rejecting.value = true
  const endpoint = activeTab.value === 'L5A1' ? 'l5a1-approve' : activeTab.value === 'HRBP' ? 'hrbp-approve' : 'l6-approve'
  try {
    await http.post(`/system/role-change/${currentRecord.value.id}/${endpoint}`, { action: 'REJECT', reason: rejectReason.value })
    toast.success('已驳回')
    pendingList.value = pendingList.value.filter(r => r.id !== currentRecord.value!.id)
    counts[activeTab.value as keyof typeof counts]--
    rejectVisible.value = false
  } catch (e: any) {
    toast.error(`驳回失败: ${e?.message || e}`)
  } finally { rejecting.value = false }
}

onMounted(() => {
  fetchPending('L5A1')
  fetchCounts()
})
</script>

<style scoped>
.page-container { padding: 0; }

.tabs { display: flex; border-bottom: 1px solid var(--border); margin-bottom: 16px; }
.tab {
  padding: 8px 16px; cursor: pointer; font-size: 14px;
  color: var(--text-secondary, #666); border-bottom: 2px solid transparent;
  transition: color 0.2s, border-color 0.2s; user-select: none;
}
.tab:hover { color: var(--primary, #1677ff); }
.tab.active { color: var(--primary, #1677ff); border-bottom-color: var(--primary, #1677ff); font-weight: 500; }

.table-wrap { overflow-x: auto; }
.table-loading { text-align: center; padding: 32px 0; color: #999; }
.empty-state { text-align: center; padding: 24px 0; color: #999; }
.truncate { display: inline-block; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; vertical-align: middle; }
.required { color: #ff4d4f; }

.approval-flow { margin-top: 20px; }
.flow-title { font-weight: 600; font-size: 14px; margin-bottom: 12px; }
.flow-steps { display: flex; gap: 24px; }
.flow-step { display: flex; flex-direction: column; align-items: center; gap: 4px; flex: 1; }
.flow-step-dot { width: 12px; height: 12px; border-radius: 50%; background: var(--border); }
.flow-step.done .flow-step-dot { background: var(--green, #52c41a); }
.flow-step.current .flow-step-dot { background: var(--primary, #1677ff); box-shadow: 0 0 0 3px rgba(22, 119, 255, 0.2); }
.flow-step-label { font-size: 13px; font-weight: 500; }
.flow-step-status { font-size: 11px; color: var(--text2, #999); }
</style>

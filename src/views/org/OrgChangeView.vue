<template>
  <div class="page-container">
    <!-- Header -->
    <div class="card" style="padding:12px 16px;margin-bottom:16px">
      <div style="display:flex;align-items:center;justify-content:space-between">
        <div style="display:flex;align-items:center;gap:8px">
          <span style="font-weight:600;font-size:15px">组织变更管理</span>
          <span class="badge-blue">工单审批制</span>
        </div>
        <button class="btn btn-primary" @click="openCreateModal">+ 发起变更</button>
      </div>
    </div>

    <!-- Tabs -->
    <div class="card" style="padding:0 16px">
      <div class="tabs">
        <div v-for="t in tabList" :key="t.key" :class="['tab', activeTab === t.key && 'active']" @click="activeTab = t.key">
          {{ t.label }}
        </div>
      </div>

      <!-- Ticket List -->
      <div v-if="loading" class="empty-state">加载中...</div>
      <template v-else>
        <table>
          <thead>
            <tr>
              <th style="width:140px">工单号</th>
              <th style="width:90px">变更类型</th>
              <th>变更描述</th>
              <th style="width:90px">发起人</th>
              <th style="width:110px">发起时间</th>
              <th style="width:100px">状态</th>
              <th style="width:120px">操作</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="row in filteredTickets" :key="row.ticketId">
              <td class="font-mono">{{ row.ticketId }}</td>
              <td><span :class="'badge-' + typeColor[row.changeType]">{{ typeLabel[row.changeType] }}</span></td>
              <td class="truncate" style="max-width:240px">{{ row.description }}</td>
              <td>{{ row.createdBy }}</td>
              <td>{{ row.createdAt }}</td>
              <td><span :class="'badge-' + statusColor[row.status]">{{ statusLabel[row.status] }}</span></td>
              <td>
                <div style="display:flex;gap:8px">
                  <a @click="viewDetail(row)">详情</a>
                  <a v-if="row.status === 'PENDING'" style="color:var(--green)" @click="approveTicket(row)">审批</a>
                </div>
              </td>
            </tr>
            <tr v-if="filteredTickets.length === 0">
              <td colspan="7" style="text-align:center;color:#999;padding:32px">暂无工单</td>
            </tr>
          </tbody>
        </table>
      </template>
    </div>

    <!-- Create Modal -->
    <div v-if="showCreate" class="modal-overlay" @click.self="showCreate = false">
      <div class="modal-panel" style="width:540px">
        <div class="modal-title">
          <span>发起 {{ typeLabel[activeTab] || '组织' }}变更</span>
          <button class="btn-sm" @click="showCreate = false">&times;</button>
        </div>
        <div style="margin-bottom:16px">
          <div class="form-group" v-if="activeTab === 'dept'">
            <label>目标部门 <span style="color:red">*</span></label>
            <input v-model="createForm.deptCode" placeholder="输入部门编码" />
          </div>
          <div class="form-group" v-if="activeTab === 'merge'">
            <label>源部门 <span style="color:red">*</span></label>
            <input v-model="createForm.sourceDept" placeholder="被合并部门编码" />
          </div>
          <div class="form-group" v-if="activeTab === 'merge'">
            <label>目标部门 <span style="color:red">*</span></label>
            <input v-model="createForm.targetDept" placeholder="合并至部门编码" />
          </div>
          <div class="form-group" v-if="activeTab === 'position'">
            <label>岗位编码 <span style="color:red">*</span></label>
            <input v-model="createForm.positionCode" placeholder="输入岗位编码" />
          </div>
          <div class="form-group" v-if="activeTab === 'position'">
            <label>变更内容 <span style="color:red">*</span></label>
            <input v-model="createForm.positionChange" placeholder="如：Z-L4A1 -> Z-L4A2" />
          </div>
          <div class="form-group" v-if="activeTab === 'hc'">
            <label>部门编码 <span style="color:red">*</span></label>
            <input v-model="createForm.hcDept" placeholder="调整HC的部门" />
          </div>
          <div class="form-group" v-if="activeTab === 'hc'">
            <label>HC调整量 <span style="color:red">*</span></label>
            <input v-model.number="createForm.hcDelta" type="number" placeholder="正数增加/负数缩减" />
          </div>
          <div class="form-group">
            <label>变更原因 <span style="color:red">*</span></label>
            <textarea v-model="createForm.reason" rows="3" placeholder="请说明变更原因及影响范围"></textarea>
          </div>
        </div>
        <div class="modal-footer">
          <button class="btn" @click="showCreate = false">取消</button>
          <button class="btn btn-primary" @click="submitCreate" :disabled="creating">
            {{ creating ? '提交中...' : '提交工单' }}
          </button>
        </div>
      </div>
    </div>

    <!-- Detail Modal -->
    <div v-if="showDetail" class="modal-overlay" @click.self="showDetail = false">
      <div class="modal-panel" style="width:600px">
        <div class="modal-title">
          <span>工单详情</span>
          <button class="btn-sm" @click="showDetail = false">&times;</button>
        </div>
        <div class="descriptions" style="margin-bottom:16px">
          <div class="desc-item"><span class="desc-label">工单号</span><span class="desc-value font-mono">{{ detailData.ticketId }}</span></div>
          <div class="desc-item"><span class="desc-label">变更类型</span><span class="desc-value"><span :class="'badge-' + typeColor[detailData.changeType]">{{ typeLabel[detailData.changeType] }}</span></span></div>
          <div class="desc-item"><span class="desc-label">发起人</span><span class="desc-value">{{ detailData.createdBy }}</span></div>
          <div class="desc-item"><span class="desc-label">状态</span><span class="desc-value"><span :class="'badge-' + statusColor[detailData.status]">{{ statusLabel[detailData.status] }}</span></span></div>
          <div class="desc-item"><span class="desc-label">发起时间</span><span class="desc-value">{{ detailData.createdAt }}</span></div>
          <div class="desc-item"><span class="desc-label">审批时间</span><span class="desc-value">{{ detailData.approvedAt || '—' }}</span></div>
          <div class="desc-item" style="grid-column:span 2"><span class="desc-label">变更描述</span><span class="desc-value">{{ detailData.description }}</span></div>
          <div class="desc-item" style="grid-column:span 2"><span class="desc-label">变更原因</span><span class="desc-value">{{ detailData.reason || '—' }}</span></div>
        </div>

        <!-- Approval Chain -->
        <div v-if="detailData.status === 'PENDING'" style="border-top:1px solid var(--border);padding-top:16px">
          <div style="font-weight:600;font-size:13px;margin-bottom:12px">审批操作</div>
          <div style="display:flex;gap:8px;flex-wrap:wrap">
            <button class="btn btn-primary btn-sm" @click="doApprove(detailData.ticketId, 'CEO')">CEO审批</button>
            <button class="btn btn-sm" style="background:var(--purple);color:#fff;border-color:var(--purple)" @click="doApprove(detailData.ticketId, 'Z-L5A1')">Z-L5A1审批</button>
            <button class="btn btn-sm btn-green" @click="doApprove(detailData.ticketId, 'L6')">L6审批</button>
          </div>
        </div>
        <div class="modal-footer">
          <button class="btn" @click="showDetail = false">关闭</button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted } from 'vue'
import { http } from '@/utils/request'
import { toast } from '@/utils/toast'

const activeTab = ref<'dept' | 'merge' | 'position' | 'hc'>('dept')
const tabList = [
  { key: 'dept' as const, label: '部门变更' },
  { key: 'merge' as const, label: '部门合并' },
  { key: 'position' as const, label: '岗位变更' },
  { key: 'hc' as const, label: 'HC配额变更' },
]

const typeLabel: Record<string, string> = { dept: '部门变更', merge: '部门合并', position: '岗位变更', hc: 'HC配额' }
const typeColor: Record<string, string> = { dept: 'blue', merge: 'purple', position: 'gold', hc: 'green' }
const statusLabel: Record<string, string> = { PENDING: '待审批', APPROVED: '已通过', REJECTED: '已驳回', CANCELLED: '已撤销' }
const statusColor: Record<string, string> = { PENDING: 'gold', APPROVED: 'green', REJECTED: 'red', CANCELLED: 'gray' }

const loading = ref(false)
const tickets = ref<any[]>([])

const filteredTickets = computed(() => tickets.value.filter(t => t.changeType === activeTab.value))

// Create
const showCreate = ref(false)
const creating = ref(false)
const createForm = reactive({
  deptCode: '', sourceDept: '', targetDept: '', positionCode: '', positionChange: '',
  hcDept: '', hcDelta: 0, reason: '',
})

function openCreateModal() { showCreate.value = true }

async function submitCreate() {
  if (!createForm.reason.trim()) { toast.warning('请填写变更原因'); return }
  const endpointMap: Record<string, string> = {
    dept: '/org/change/dept', merge: '/org/change/merge',
    position: '/org/change/position', hc: '/org/change/hc-quota',
  }
  creating.value = true
  try {
    await http.post(endpointMap[activeTab.value], {
      ...createForm, changeType: activeTab.value,
    })
    toast.success('变更工单已提交')
    showCreate.value = false
    resetForm()
    fetchTickets()
  } catch (e: any) {
    toast.error(`提交失败: ${e?.message || e}`)
  } finally { creating.value = false }
}

function resetForm() {
  Object.assign(createForm, { deptCode: '', sourceDept: '', targetDept: '', positionCode: '', positionChange: '', hcDept: '', hcDelta: 0, reason: '' })
}

// Detail
const showDetail = ref(false)
const detailData = ref<any>({})

async function viewDetail(row: any) {
  try {
    const data = await http.get<any>(`/org/change/${row.ticketId}`)
    detailData.value = data
  } catch (e: any) {
    toast.error(`加载详情失败: ${e?.message || e}`)
  }
  showDetail.value = true
}

async function approveTicket(row: any) { viewDetail(row) }

async function doApprove(ticketId: string, role: string) {
  try {
    await http.post(`/org/change/${ticketId}/approve`, { role })
    toast.success(`${role} 审批通过`)
    showDetail.value = false
    fetchTickets()
  } catch (e: any) {
    toast.error(`审批失败: ${e?.message || e}`)
  }
}

// Fetch
const ticketTypeToChangeType: Record<string, string> = { DEPT: 'dept', DEPT_MERGE: 'merge', POSITION: 'position', HC_QUOTA: 'hc' }

async function fetchTickets() {
  loading.value = true
  try {
    const data = await http.get<any[]>('/org/change/list')
    tickets.value = (data || []).map((r: any) => ({
      ticketId: r.id,
      changeType: ticketTypeToChangeType[r.ticket_type] || r.ticket_type,
      description: r.reason || r.dept_name || r.position_name || '-',
      createdBy: r.initiator_name || '-',
      createdAt: r.create_time ? String(r.create_time).substring(0, 10) : '-',
      status: (r.status || '').startsWith('PENDING') ? 'PENDING' : r.status,
      rawStatus: r.status,
    }))
  } catch (e: any) {
      toast.error(`加载失败: ${e?.message || e}`)
  } finally { loading.value = false }
}

onMounted(fetchTickets)
</script>

<style scoped>
.page-container { padding: 0; }
.btn-green { background: var(--green); color: #fff; border-color: var(--green); }
</style>

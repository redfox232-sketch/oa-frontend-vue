<template>
  <div class="page-container">
    <!-- 活跃周期列表 -->
    <div class="card" style="margin-bottom: 12px">
      <div class="card-title">绩效周期审批</div>
      <p style="font-size: 13px; color: var(--text2); margin: 0 0 16px 0">
        管理绩效周期的启动与关闭。启动周期将创建审批工单，关闭需经审批链确认后执行。
      </p>

      <div class="table-wrap">
        <div v-if="cycleLoading" class="table-loading">加载中...</div>
        <table v-else>
          <thead>
            <tr>
              <th style="width: 60px">ID</th>
              <th style="width: 140px">周期名称</th>
              <th style="width: 120px">类型</th>
              <th style="width: 120px">开始日期</th>
              <th style="width: 120px">结束日期</th>
              <th style="width: 90px">状态</th>
              <th style="width: 90px">参与人数</th>
              <th style="width: 155px">创建时间</th>
              <th style="width: 180px">操作</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="cycle in cycles" :key="cycle.id">
              <td>{{ cycle.id }}</td>
              <td>{{ cycle.name }}</td>
              <td>{{ cycle.type }}</td>
              <td>{{ cycle.startDate }}</td>
              <td>{{ cycle.endDate }}</td>
              <td>
                <span :class="statusBadge[cycle.status]">{{ statusLabel[cycle.status] }}</span>
              </td>
              <td>{{ cycle.participantCount }}</td>
              <td>{{ cycle.createdAt }}</td>
              <td>
                <div style="display: flex; gap: 8px; align-items: center">
                  <button v-if="cycle.status === 'DRAFT'" class="btn btn-sm btn-primary" @click="handleStart(cycle)" :disabled="cycle._starting">
                    {{ cycle._starting ? '启动中...' : '启动周期' }}
                  </button>
                  <button v-if="cycle.status === 'ACTIVE'" class="btn btn-sm btn-red" @click="handleClose(cycle)" :disabled="cycle._closing">
                    {{ cycle._closing ? '关闭中...' : '关闭周期' }}
                  </button>
                  <a v-if="cycle.ticketId" @click="openTicketDetail(cycle.ticketId)" style="color: var(--primary); cursor: pointer">
                    查看工单
                  </a>
                  <span v-if="cycle.status === 'CLOSED'" style="color: #ccc">已关闭</span>
                </div>
              </td>
            </tr>
            <tr v-if="cycles.length === 0">
              <td colspan="9" class="empty-state">暂无绩效周期</td>
            </tr>
          </tbody>
        </table>
        <div v-if="cycles.length > 0" class="table-footer">共 {{ cycles.length }} 条</div>
      </div>
    </div>

    <!-- 审批工单历史 -->
    <div class="card">
      <div class="card-title">审批工单记录</div>
      <div class="table-wrap">
        <div v-if="ticketLoading" class="table-loading">加载中...</div>
        <table v-else>
          <thead>
            <tr>
              <th style="width: 100px">工单ID</th>
              <th style="width: 140px">关联周期</th>
              <th style="width: 90px">工单类型</th>
              <th style="width: 100px">发起人</th>
              <th style="width: 90px">状态</th>
              <th>审批意见</th>
              <th style="width: 155px">创建时间</th>
              <th style="width: 155px">完成时间</th>
              <th style="width: 70px">操作</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="ticket in tickets" :key="ticket.id">
              <td>{{ ticket.id }}</td>
              <td>{{ ticket.cycleName }}</td>
              <td>
                <span :class="ticket.type === 'START' ? 'badge-green' : 'badge-red'">{{ ticket.type === 'START' ? '启动' : '关闭' }}</span>
              </td>
              <td>{{ ticket.initiator }}</td>
              <td>
                <span :class="ticketStatusBadge[ticket.status]">{{ ticketStatusLabel[ticket.status] }}</span>
              </td>
              <td class="truncate" style="max-width: 200px" :title="ticket.comment">{{ ticket.comment || '—' }}</td>
              <td>{{ ticket.createdAt }}</td>
              <td>{{ ticket.completedAt || '—' }}</td>
              <td><a @click="openTicketDetail(ticket.id)" style="color: var(--primary); cursor: pointer">详情</a></td>
            </tr>
            <tr v-if="tickets.length === 0">
              <td colspan="9" class="empty-state">暂无工单记录</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- 工单详情弹窗 -->
    <div v-if="detailVisible" class="modal-overlay" @click.self="detailVisible = false">
      <div class="modal-panel" style="max-width: 600px">
        <div class="modal-header">
          <span class="modal-title">工单详情</span>
          <button class="modal-close" @click="detailVisible = false">&times;</button>
        </div>
        <div class="modal-body" v-if="ticketDetail">
          <div class="descriptions">
            <div class="desc-item"><div class="desc-label">工单ID</div><div class="desc-value">{{ ticketDetail.id }}</div></div>
            <div class="desc-item"><div class="desc-label">关联周期</div><div class="desc-value">{{ ticketDetail.cycleName }}</div></div>
            <div class="desc-item"><div class="desc-label">工单类型</div><div class="desc-value">
              <span :class="ticketDetail.type === 'START' ? 'badge-green' : 'badge-red'">{{ ticketDetail.type === 'START' ? '启动周期' : '关闭周期' }}</span>
            </div></div>
            <div class="desc-item"><div class="desc-label">发起人</div><div class="desc-value">{{ ticketDetail.initiator }}</div></div>
            <div class="desc-item"><div class="desc-label">状态</div><div class="desc-value">
              <span :class="ticketStatusBadge[ticketDetail.status]">{{ ticketStatusLabel[ticketDetail.status] }}</span>
            </div></div>
            <div class="desc-item"><div class="desc-label">创建时间</div><div class="desc-value">{{ ticketDetail.createdAt }}</div></div>
            <div class="desc-item" style="grid-column: 1/-1"><div class="desc-label">审批意见</div><div class="desc-value">{{ ticketDetail.comment || '暂无' }}</div></div>
          </div>
          <div class="approval-timeline">
            <div class="flow-title" style="margin-top: 16px">审批流程</div>
            <div class="timeline">
              <div v-for="(step, i) in ticketDetail.steps" :key="i" class="timeline-item">
                <div class="timeline-dot" :style="{ background: step.done ? '#52c41a' : step.current ? '#1677ff' : '#d9d9d9' }"></div>
                <div class="timeline-content">
                  <div style="font-weight: 600; font-size: 13px">{{ step.approver }} — {{ step.action }}</div>
                  <div style="font-size: 12px; color: var(--text2)">{{ step.time || '待处理' }}</div>
                </div>
              </div>
            </div>
          </div>
        </div>
        <div class="modal-footer">
          <button class="btn" @click="detailVisible = false">关闭</button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { http } from '@/utils/request'
import { toast } from '@/utils/toast'

interface PerfCycle {
  id: number; name: string; type: string; startDate: string; endDate: string
  status: string; participantCount: number; createdAt: string; ticketId: string
  _starting?: boolean; _closing?: boolean
}
interface Ticket {
  id: string; cycleName: string; type: string; initiator: string
  status: string; comment: string; createdAt: string; completedAt: string
  steps?: { approver: string; action: string; time: string; done: boolean; current: boolean }[]
}

const cycleLoading = ref(false)
const ticketLoading = ref(false)
const detailVisible = ref(false)

const cycles = ref<PerfCycle[]>([])
const tickets = ref<Ticket[]>([])
const ticketDetail = ref<Ticket | null>(null)

const statusLabel: Record<string, string> = { DRAFT: '草稿', ACTIVE: '进行中', CLOSED: '已关闭', PENDING: '审批中' }
const statusBadge: Record<string, string> = { DRAFT: 'badge-gray', ACTIVE: 'badge-green', CLOSED: 'badge-blue', PENDING: 'badge-gold' }
const ticketStatusLabel: Record<string, string> = { PENDING: '待审批', APPROVED: '已通过', REJECTED: '已驳回', CANCELLED: '已取消' }
const ticketStatusBadge: Record<string, string> = { PENDING: 'badge-gold', APPROVED: 'badge-green', REJECTED: 'badge-red', CANCELLED: 'badge-gray' }

async function fetchCycles() {
  cycleLoading.value = true
  try {
    const res = await http.get<PerfCycle[]>('/perf/cycles')
    cycles.value = (Array.isArray(res) ? res : []).map(c => ({ ...c, _starting: false, _closing: false }))
  } catch (e: any) { toast.error(`加载周期失败: ${e?.message || e}`) }
  finally { cycleLoading.value = false }
}

async function fetchTickets() {
  ticketLoading.value = true
  try {
    const res = await http.get<Ticket[]>('/perf/cycles/tickets')
    tickets.value = Array.isArray(res) ? res : []
  } catch (e: any) { toast.error(`加载工单失败: ${e?.message || e}`) }
  finally { ticketLoading.value = false }
}

async function handleStart(cycle: PerfCycle) {
  cycle._starting = true
  try {
    const res = await http.post<{ ticketId: string }>(`/perf/cycles/${cycle.id}/start-ticket`)
    cycle.ticketId = res?.ticketId || `TK-${Date.now()}`
    cycle.status = 'PENDING'
    toast.success(`周期「${cycle.name}」启动工单已创建`)
    fetchTickets()
  } catch (e: any) {
    toast.error(`启动工单创建失败: ${e?.message || e}`)
  } finally { cycle._starting = false }
}

async function handleClose(cycle: PerfCycle) {
  cycle._closing = true
  try {
    const res = await http.post<{ ticketId: string }>(`/perf/cycles/${cycle.id}/close-ticket`)
    const newTicketId = res?.ticketId || `TK-${Date.now()}`
    cycle.status = 'PENDING'
    toast.success(`周期「${cycle.name}」关闭工单已创建`)
    fetchTickets()
  } catch (e: any) {
    toast.error(`关闭工单创建失败: ${e?.message || e}`)
  } finally { cycle._closing = false }
}

async function openTicketDetail(ticketId: string) {
  try {
    const res = await http.get<Ticket>(`/perf/cycles/tickets/${ticketId}`)
    ticketDetail.value = res || null
  } catch (e: any) {
      toast.error(`加载失败: ${e?.message || e}`)
  }
  if (ticketDetail.value) {
    ticketDetail.value.steps = [
      { approver: ticketDetail.value.initiator, action: '发起申请', time: ticketDetail.value.createdAt, done: true, current: false },
      { approver: 'L5A1主管', action: '审批', time: ticketDetail.value.status !== 'PENDING' ? ticketDetail.value.completedAt : '', done: ticketDetail.value.status !== 'PENDING', current: ticketDetail.value.status === 'PENDING' },
      { approver: '系统', action: '执行', time: ticketDetail.value.completedAt || '', done: ticketDetail.value.status === 'APPROVED', current: false },
    ]
    detailVisible.value = true
  }
}

onMounted(() => { fetchCycles(); fetchTickets() })
</script>

<style scoped>
.page-container { padding: 0; }

.table-wrap { overflow-x: auto; }
.table-loading { text-align: center; padding: 32px 0; color: #999; }
.table-footer { text-align: right; padding: 8px 0; font-size: 13px; color: #999; }
.empty-state { text-align: center; padding: 24px 0; color: #999; }

.flow-title { font-weight: 600; font-size: 14px; margin-bottom: 12px; }
.timeline { display: flex; flex-direction: column; gap: 0; padding-left: 8px; }
.timeline-item { display: flex; align-items: flex-start; gap: 12px; padding: 8px 0; }
.timeline-dot { width: 10px; height: 10px; border-radius: 50%; margin-top: 5px; flex-shrink: 0; }
.timeline-content { font-size: 13px; }
</style>

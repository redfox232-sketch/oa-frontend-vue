<template>
  <div class="page-container">
    <!-- Header -->
    <div class="card" style="padding:12px 16px;margin-bottom:16px">
      <div style="display:flex;align-items:center;justify-content:space-between">
        <div style="display:flex;align-items:center;gap:8px">
          <span style="font-weight:600;font-size:15px">PIP 绩效改进计划</span>
          <span class="badge-gold">Performance Improvement Plan</span>
        </div>
        <div style="display:flex;gap:8px">
          <button class="btn" @click="fetchList">刷新</button>
        </div>
      </div>
    </div>

    <!-- Summary Cards -->
    <div class="kpi-row">
      <div class="kpi">
        <div class="kpi-val">{{ pipSummary.total }}</div>
        <div class="kpi-label">总PIP数</div>
      </div>
      <div class="kpi">
        <div class="kpi-val" style="color:var(--gold)">{{ pipSummary.pendingApproval }}</div>
        <div class="kpi-label">待审批</div>
      </div>
      <div class="kpi">
        <div class="kpi-val" style="color:var(--primary)">{{ pipSummary.executing }}</div>
        <div class="kpi-label">执行中</div>
      </div>
      <div class="kpi">
        <div class="kpi-val" style="color:var(--green)">{{ pipSummary.closed }}</div>
        <div class="kpi-label">已关闭</div>
      </div>
    </div>

    <!-- PIP List Table -->
    <div class="card">
      <div class="card-title" style="justify-content:space-between">
        <span>PIP 工单列表</span>
        <div style="display:flex;gap:8px;align-items:center">
          <select v-model="statusFilter" style="width:140px;height:32px;font-size:12px" @change="filterList">
            <option value="">全部状态</option>
            <option v-for="s in statusOptions" :key="s.value" :value="s.value">{{ s.label }}</option>
          </select>
        </div>
      </div>

      <div v-if="loading" class="empty-state">加载中...</div>
      <template v-else>
        <div style="overflow-x:auto">
          <table>
            <thead>
              <tr>
                <th style="width:120px">工单号</th>
                <th style="width:80px">员工</th>
                <th style="width:80px">工号</th>
                <th style="width:100px">状态</th>
                <th style="width:100px">开始日期</th>
                <th style="width:100px">截止日期</th>
                <th style="width:80px">进度</th>
                <th style="width:90px">HRBP</th>
                <th style="width:140px">操作</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="row in filteredList" :key="row.ticketId">
                <td class="font-mono">{{ row.ticketId }}</td>
                <td>{{ row.empName }}</td>
                <td class="font-mono">{{ row.empNo }}</td>
                <td><span :class="'badge-' + statusColor[row.status]">{{ statusLabel[row.status] }}</span></td>
                <td>{{ row.startDate }}</td>
                <td>{{ row.deadline }}</td>
                <td>
                  <div style="display:flex;align-items:center;gap:6px">
                    <div class="progress-bar" style="width:60px">
                      <div class="progress-fill" :style="{ width: row.progress + '%', background: row.progress >= 80 ? 'var(--green)' : row.progress >= 40 ? 'var(--primary)' : 'var(--red)' }"></div>
                    </div>
                    <span style="font-size:11px;color:var(--text2)">{{ row.progress }}%</span>
                  </div>
                </td>
                <td>{{ row.hrbp }}</td>
                <td>
                  <div style="display:flex;gap:8px">
                    <a @click="viewDetail(row)">详情</a>
                    <a v-if="row.status === 'EXECUTING'" style="color:var(--gold)" @click="openExtension(row)">延期</a>
                    <a v-if="row.status === 'EXECUTING'" style="color:var(--green)" @click="openClose(row)">关闭</a>
                  </div>
                </td>
              </tr>
              <tr v-if="filteredList.length === 0">
                <td colspan="9" style="text-align:center;color:#999;padding:32px">暂无PIP工单</td>
              </tr>
            </tbody>
          </table>
        </div>
      </template>
    </div>

    <!-- Detail Modal -->
    <div v-if="showDetail" class="modal-overlay" @click.self="showDetail = false">
      <div class="modal-panel" style="width:620px">
        <div class="modal-title">
          <span>PIP 工单详情</span>
          <button class="btn-sm" @click="showDetail = false">&times;</button>
        </div>
        <div class="descriptions" style="margin-bottom:16px">
          <div class="desc-item"><span class="desc-label">工单号</span><span class="desc-value font-mono">{{ detailData.ticketId }}</span></div>
          <div class="desc-item"><span class="desc-label">员工</span><span class="desc-value">{{ detailData.empName }}（{{ detailData.empNo }}）</span></div>
          <div class="desc-item"><span class="desc-label">状态</span><span class="desc-value"><span :class="'badge-' + statusColor[detailData.status]">{{ statusLabel[detailData.status] }}</span></span></div>
          <div class="desc-item"><span class="desc-label">进度</span><span class="desc-value">{{ detailData.progress }}%</span></div>
          <div class="desc-item"><span class="desc-label">开始日期</span><span class="desc-value">{{ detailData.startDate }}</span></div>
          <div class="desc-item"><span class="desc-label">截止日期</span><span class="desc-value">{{ detailData.deadline }}</span></div>
          <div class="desc-item"><span class="desc-label">HRBP</span><span class="desc-value">{{ detailData.hrbp }}</span></div>
          <div class="desc-item"><span class="desc-label">业务主官</span><span class="desc-value">{{ detailData.manager || '—' }}</span></div>
          <div class="desc-item" style="grid-column:span 2"><span class="desc-label">改进目标</span><span class="desc-value">{{ detailData.goals || '—' }}</span></div>
        </div>

        <!-- Approval Chain -->
        <div style="border-top:1px solid var(--border);padding-top:16px;margin-bottom:16px">
          <div style="font-weight:600;font-size:13px;margin-bottom:12px">审批链</div>
          <div class="steps">
            <div v-for="(step, i) in approvalSteps" :key="i" class="step" :class="{ done: step.done, active: step.active }">
              <span class="step-number">{{ i + 1 }}</span>
              <div>
                <div style="font-weight:600;font-size:12px">{{ step.title }}</div>
                <div style="font-size:11px;opacity:0.7">{{ step.desc }}</div>
              </div>
            </div>
          </div>
        </div>

        <!-- Approval Actions -->
        <div v-if="detailData.status === 'PENDING_GM' || detailData.status === 'PENDING_CEO' || detailData.status === 'PENDING_HRBP'" style="border-top:1px solid var(--border);padding-top:16px">
          <div style="font-weight:600;font-size:13px;margin-bottom:12px">审批操作</div>
          <div class="form-group">
            <label>审批意见</label>
            <textarea v-model="approvalComment" rows="2" placeholder="可选：填写审批意见"></textarea>
          </div>
          <div style="display:flex;gap:8px;margin-top:12px">
            <button v-if="detailData.status === 'PENDING_GM'" class="btn btn-primary btn-sm" @click="doApprove('gm')" :disabled="approving">GM审批通过</button>
            <button v-if="detailData.status === 'PENDING_CEO'" class="btn btn-sm" style="background:var(--purple);color:#fff;border-color:var(--purple)" @click="doApprove('ceo')" :disabled="approving">CEO审批通过</button>
            <button v-if="detailData.status === 'PENDING_HRBP'" class="btn btn-sm btn-green" @click="doApprove('hrbp')" :disabled="approving">HRBP审批通过</button>
          </div>
        </div>
        <div class="modal-footer">
          <button class="btn" @click="showDetail = false">关闭</button>
        </div>
      </div>
    </div>

    <!-- Extension Modal -->
    <div v-if="showExtension" class="modal-overlay" @click.self="showExtension = false">
      <div class="modal-panel" style="width:460px">
        <div class="modal-title">
          <span>PIP 延期申请</span>
          <button class="btn-sm" @click="showExtension = false">&times;</button>
        </div>
        <div class="alert alert-warning" style="margin-bottom:16px">
          <strong>延期须经审批</strong>
          <div style="font-size:12px;margin-top:4px">PIP延期需GM+HRBP共同批准，延期最长不超过30天。</div>
        </div>
        <div class="form-group">
          <label>工单号</label>
          <input :value="extensionTicketId" disabled />
        </div>
        <div class="form-group">
          <label>延期天数 <span style="color:red">*</span></label>
          <input type="number" v-model.number="extensionDays" min="1" max="30" placeholder="1-30天" />
        </div>
        <div class="form-group">
          <label>延期原因 <span style="color:red">*</span></label>
          <textarea v-model="extensionReason" rows="3" placeholder="请说明延期原因"></textarea>
        </div>
        <div class="modal-footer">
          <button class="btn" @click="showExtension = false">取消</button>
          <button class="btn btn-primary" @click="submitExtension" :disabled="submitting">
            {{ submitting ? '提交中...' : '提交延期' }}
          </button>
        </div>
      </div>
    </div>

    <!-- Close PIP Modal -->
    <div v-if="showClose" class="modal-overlay" @click.self="showClose = false">
      <div class="modal-panel" style="width:460px">
        <div class="modal-title">
          <span>关闭 PIP</span>
          <button class="btn-sm" @click="showClose = false">&times;</button>
        </div>
        <div class="form-group">
          <label>工单号</label>
          <input :value="closeTicketId" disabled />
        </div>
        <div class="form-group">
          <label>关闭结论 <span style="color:red">*</span></label>
          <select v-model="closeResult">
            <option value="" disabled>选择结论</option>
            <option value="PASS">通过 - 绩效达标</option>
            <option value="FAIL">未通过 - 启动离职流程</option>
            <option value="EXTEND">转延期 - 继续观察</option>
          </select>
        </div>
        <div class="form-group">
          <label>总结评价 <span style="color:red">*</span></label>
          <textarea v-model="closeSummary" rows="3" placeholder="填写PIP总结评价"></textarea>
        </div>
        <div class="modal-footer">
          <button class="btn" @click="showClose = false">取消</button>
          <button class="btn btn-primary" @click="submitClose" :disabled="submitting">
            {{ submitting ? '提交中...' : '确认关闭' }}
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { http } from '@/utils/request'
import { toast } from '@/utils/toast'

const statusOptions = [
  { value: 'PENDING_GM', label: '待GM审批' },
  { value: 'PENDING_CEO', label: '待CEO审批' },
  { value: 'PENDING_HRBP', label: '待HRBP审批' },
  { value: 'EXECUTING', label: '执行中' },
  { value: 'EXTENDED', label: '已延期' },
  { value: 'CLOSED', label: '已关闭' },
]
const statusLabel: Record<string, string> = {
  PENDING_GM: '待GM审批', PENDING_CEO: '待CEO审批', PENDING_HRBP: '待HRBP审批',
  EXECUTING: '执行中', EXTENDED: '已延期', CLOSED: '已关闭',
}
const statusColor: Record<string, string> = {
  PENDING_GM: 'gold', PENDING_CEO: 'purple', PENDING_HRBP: 'blue',
  EXECUTING: 'blue', EXTENDED: 'gold', CLOSED: 'green',
}

const loading = ref(false)
const statusFilter = ref('')
const pipList = ref<any[]>([])

const filteredList = computed(() => {
  if (!statusFilter.value) return pipList.value
  return pipList.value.filter(p => p.status === statusFilter.value)
})

const pipSummary = computed(() => {
  const list = pipList.value
  return {
    total: list.length,
    pendingApproval: list.filter(p => p.status.startsWith('PENDING')).length,
    executing: list.filter(p => p.status === 'EXECUTING' || p.status === 'EXTENDED').length,
    closed: list.filter(p => p.status === 'CLOSED').length,
  }
})

function filterList() { /* reactivity handles via computed */ }

// Detail
const showDetail = ref(false)
const detailData = ref<any>({})
const approvalComment = ref('')
const approving = ref(false)

const approvalSteps = computed(() => {
  const s = detailData.value.status
  return [
    { title: 'GM审批', desc: '业务主官确认', done: s !== 'PENDING_GM', active: s === 'PENDING_GM' },
    { title: 'CEO审批', desc: '最终决策审批', done: !['PENDING_GM', 'PENDING_CEO'].includes(s), active: s === 'PENDING_CEO' },
    { title: 'HRBP确认', desc: 'HRBP复核执行', done: !['PENDING_GM', 'PENDING_CEO', 'PENDING_HRBP'].includes(s), active: s === 'PENDING_HRBP' },
    { title: '执行', desc: 'PIP执行期', done: s === 'CLOSED', active: s === 'EXECUTING' || s === 'EXTENDED' },
  ]
})

async function viewDetail(row: any) {
  try {
    const data = await http.get<any>(`/perf/pip/${row.ticketId}`)
    detailData.value = data
  } catch (e: any) {
    toast.error(`加载详情失败: ${e?.message || e}`)
    detailData.value = { ...row }
  }
  approvalComment.value = ''
  showDetail.value = true
}

async function doApprove(role: 'gm' | 'ceo' | 'hrbp') {
  approving.value = true
  try {
    await http.post(`/perf/pip/${detailData.value.ticketId}/${role}`, { comment: approvalComment.value })
    toast.success(`${role.toUpperCase()} 审批通过`)
    showDetail.value = false
    fetchList()
  } catch (e: any) {
    toast.error(`${role.toUpperCase()} 审批失败: ${e?.message || e}`)
  } finally { approving.value = false }
}

// Extension
const showExtension = ref(false)
const extensionTicketId = ref('')
const extensionDays = ref(14)
const extensionReason = ref('')
const submitting = ref(false)

function openExtension(row: any) {
  extensionTicketId.value = row.ticketId
  extensionDays.value = 14
  extensionReason.value = ''
  showExtension.value = true
}

async function submitExtension() {
  if (!extensionReason.value.trim()) { toast.warning('请填写延期原因'); return }
  if (extensionDays.value < 1 || extensionDays.value > 30) { toast.warning('延期天数需在1-30之间'); return }
  submitting.value = true
  try {
    await http.post('/perf/pip/extension', {
      ticketId: extensionTicketId.value, days: extensionDays.value, reason: extensionReason.value,
    })
    toast.success('延期申请已提交')
    showExtension.value = false
    fetchList()
  } catch (e: any) {
    toast.error(`延期申请提交失败: ${e?.message || e}`)
  } finally { submitting.value = false }
}

// Close PIP
const showClose = ref(false)
const closeTicketId = ref('')
const closeResult = ref('')
const closeSummary = ref('')

function openClose(row: any) {
  closeTicketId.value = row.ticketId
  closeResult.value = ''
  closeSummary.value = ''
  showClose.value = true
}

async function submitClose() {
  if (!closeResult.value || !closeSummary.value.trim()) { toast.warning('请填写结论和总结'); return }
  submitting.value = true
  try {
    await http.post('/perf/pip/close', {
      ticketId: closeTicketId.value, result: closeResult.value, summary: closeSummary.value,
    })
    toast.success('PIP已关闭')
    showClose.value = false
    fetchList()
  } catch (e: any) {
    toast.error(`PIP关闭失败: ${e?.message || e}`)
  } finally { submitting.value = false }
}

function addDays(dateStr: string, days: number): string {
  const d = new Date(dateStr)
  d.setDate(d.getDate() + days)
  return d.toISOString().slice(0, 10)
}

// Fetch
async function fetchList() {
  loading.value = true
  try {
    const data = await http.get<any[]>('/perf/pip/list')
    pipList.value = Array.isArray(data) ? data : []
  } catch (e: any) {
    toast.error(`加载失败: ${e?.message || e}`)
  } finally { loading.value = false }
}

onMounted(fetchList)
</script>

<style scoped>
.page-container { padding: 0; }
.alert {
  padding: 12px 16px;
  border-radius: var(--radius-md);
  font-size: 13px;
}
.alert-warning { background: var(--gold-light); color: var(--gold2); border: 1px solid var(--gold-border); }
.btn-green { background: var(--green); color: #fff; border-color: var(--green); }
</style>

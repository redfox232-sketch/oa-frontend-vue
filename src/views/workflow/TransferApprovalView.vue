<template>
  <!-- JEF-85 跨序列调动(#41a) + 工号注销(#41b) ──────────────────────────── -->
  <div class="page-container">
    <div class="card" style="padding:12px 16px;margin-bottom:16px;display:flex;align-items:center;gap:8px">
      <span style="font-weight:600;font-size:15px">组织架构特殊审批工单</span>
      <span class="badge-gold">串行多步审批（#41a/#41b）</span>
    </div>

    <div class="card">
      <div class="tabs">
        <div class="tab" :class="{ active: activeTab === 'transfer' }" @click="activeTab = 'transfer'">跨序列永久调动 (#41a)</div>
        <div class="tab" :class="{ active: activeTab === 'cancel' }" @click="activeTab = 'cancel'">工号永久注销 (#41b)</div>
      </div>

      <!-- ── Tab 1: 跨序列调动 #41a ──────────────────────────────────────── -->
      <div v-if="activeTab === 'transfer'" class="grid-2col">
        <!-- 发起调动 -->
        <div class="card" style="margin-bottom:0">
          <div class="card-title">发起跨序列调动申请</div>
          <div class="alert-info" style="margin-bottom:16px">
            调动为永久性身份变更（区别于临时派驻），须经4方串行审批后执行。
          </div>
          <form @submit.prevent="submitTransfer">
            <div class="form-group">
              <label>被调动员工工号 <span class="text-red">*</span></label>
              <input v-model="transferForm.employeeEid" placeholder="员工工号" required />
            </div>
            <div class="grid-2col" style="gap:12px">
              <div class="form-group">
                <label>原序列 <span class="text-red">*</span></label>
                <select v-model="transferForm.fromSequence" required>
                  <option value="">请选择</option>
                  <option value="Y">Y序列</option>
                  <option value="Z">Z序列</option>
                  <option value="J">J序列</option>
                </select>
              </div>
              <div class="form-group">
                <label>目标序列 <span class="text-red">*</span></label>
                <select v-model="transferForm.toSequence" required>
                  <option value="">请选择</option>
                  <option value="Y">Y序列</option>
                  <option value="Z">Z序列</option>
                  <option value="J">J序列</option>
                </select>
              </div>
            </div>
            <div class="grid-2col" style="gap:12px">
              <div class="form-group">
                <label>原部门ID <span class="text-red">*</span></label>
                <input type="number" v-model="transferForm.fromDeptId" required />
              </div>
              <div class="form-group">
                <label>目标部门ID <span class="text-red">*</span></label>
                <input type="number" v-model="transferForm.toDeptId" required />
              </div>
            </div>
            <div class="grid-2col" style="gap:12px">
              <div class="form-group">
                <label>原角色码</label>
                <input v-model="transferForm.fromRoleCode" placeholder="Y-L4B1等" />
              </div>
              <div class="form-group">
                <label>新角色码</label>
                <input v-model="transferForm.newRoleCode" placeholder="J-L4B1等" />
              </div>
            </div>
            <div class="form-group">
              <label>调动原因 <span class="text-red">*</span></label>
              <textarea v-model="transferForm.reason" rows="3" required></textarea>
            </div>
            <button type="submit" class="btn btn-primary" :disabled="creatingTransfer">
              {{ creatingTransfer ? '提交中...' : '发起调动申请' }}
            </button>
            <div v-if="createdTransferId" class="alert-success" style="margin-top:12px">
              工单已创建：{{ createdTransferId }}
            </div>
          </form>
        </div>

        <!-- 审批调动 -->
        <div class="card" style="margin-bottom:0">
          <div class="card-title">审批 / 查询调动工单</div>
          <div style="display:flex;gap:0;margin-bottom:12px">
            <input v-model="queryTransferId" placeholder="调动工单ID (CST-xxx)" style="border-radius:var(--radius-sm) 0 0 var(--radius-sm);flex:1" />
            <button class="btn" style="border-radius:0 var(--radius-sm) var(--radius-sm) 0" @click="fetchTransferStatus" :disabled="loadingTransfer">
              {{ loadingTransfer ? '查询中...' : '查询' }}
            </button>
          </div>

          <template v-if="transferStatus">
            <div class="steps" style="flex-direction:column;gap:0;margin-bottom:16px">
              <div v-for="(stepLabel, idx) in transferSteps" :key="idx" class="step" :class="{ active: idx === (transferStatus.currentStep || 1) - 1, done: idx < (transferStatus.currentStep || 1) - 1 }">
                <div class="step-number">{{ idx + 1 }}</div>
                <span>{{ stepLabel }}</span>
              </div>
            </div>

            <div class="descriptions" style="margin-bottom:12px">
              <div class="desc-item"><div class="desc-label">工单ID</div><div class="desc-value">{{ transferStatus.transfer_id }}</div></div>
              <div class="desc-item">
                <div class="desc-label">状态</div>
                <div class="desc-value"><span :class="statusBadgeClass(transferStatus.status)">{{ transferStatus.status }}</span></div>
              </div>
              <div class="desc-item"><div class="desc-label">员工工号</div><div class="desc-value">{{ transferStatus.employee_eid }}</div></div>
              <div class="desc-item"><div class="desc-label">调动方向</div><div class="desc-value">{{ transferStatus.from_sequence }} → {{ transferStatus.to_sequence }}</div></div>
            </div>

            <template v-if="transferStatus.status === 'PENDING'">
              <div class="form-group" style="margin-bottom:8px">
                <label>审批备注</label>
                <input v-model="transferRemark" placeholder="可选" />
              </div>
              <div style="display:flex;gap:8px">
                <button class="btn btn-primary" @click="doApproveTransfer('APPROVED')" :disabled="approvingTransfer">
                  同意（推进到下一步）
                </button>
                <button class="btn btn-red" @click="doApproveTransfer('REJECTED')" :disabled="approvingTransfer">
                  驳回
                </button>
              </div>
            </template>
          </template>
        </div>
      </div>

      <!-- ── Tab 2: 工号注销 #41b ────────────────────────────────────────── -->
      <div v-if="activeTab === 'cancel'" class="grid-2col">
        <!-- 发起注销 -->
        <div class="card" style="margin-bottom:0">
          <div class="card-title">发起工号注销申请</div>
          <div class="alert-warning" style="margin-bottom:16px">
            须在H2清退流程结束后30天内由Z-L4C1人事经理发起，经Y-L5A1 → L6 串行2步审批后执行永久注销。
          </div>
          <form @submit.prevent="submitCancellation">
            <div class="form-group">
              <label>被注销员工工号 <span class="text-red">*</span></label>
              <input v-model="cancelForm.employeeEid" placeholder="员工工号" required />
            </div>
            <div class="form-group">
              <label>关联H2清退工单号</label>
              <input v-model="cancelForm.offboardRef" placeholder="H2清退工单号（可选）" />
            </div>
            <div class="form-group">
              <label>注销原因 <span class="text-red">*</span></label>
              <textarea v-model="cancelForm.cancelReason" rows="3" required></textarea>
            </div>
            <button type="submit" class="btn btn-red" :disabled="creatingCancel">
              {{ creatingCancel ? '提交中...' : '发起注销申请' }}
            </button>
            <div v-if="createdCancelId" class="alert-success" style="margin-top:12px">
              工单已创建：{{ createdCancelId }}
            </div>
          </form>
        </div>

        <!-- 审批注销 -->
        <div class="card" style="margin-bottom:0">
          <div class="card-title">审批 / 查询注销工单</div>
          <div style="display:flex;gap:0;margin-bottom:12px">
            <input v-model="queryCancelId" placeholder="注销工单ID (CANCEL-xxx)" style="border-radius:var(--radius-sm) 0 0 var(--radius-sm);flex:1" />
            <button class="btn" style="border-radius:0 var(--radius-sm) var(--radius-sm) 0" @click="fetchCancelStatus" :disabled="loadingCancel">
              {{ loadingCancel ? '查询中...' : '查询' }}
            </button>
          </div>

          <template v-if="cancelStatus">
            <div class="steps" style="flex-direction:column;gap:0;margin-bottom:16px">
              <div v-for="(stepLabel, idx) in cancelSteps" :key="idx" class="step" :class="{ active: idx === (cancelStatus.currentStep || 1) - 1, done: idx < (cancelStatus.currentStep || 1) - 1 }">
                <div class="step-number">{{ idx + 1 }}</div>
                <span>{{ stepLabel }}</span>
              </div>
            </div>

            <div class="descriptions" style="margin-bottom:12px">
              <div class="desc-item"><div class="desc-label">工单ID</div><div class="desc-value">{{ cancelStatus.cancel_id }}</div></div>
              <div class="desc-item">
                <div class="desc-label">状态</div>
                <div class="desc-value"><span :class="statusBadgeClass(cancelStatus.status)">{{ cancelStatus.status }}</span></div>
              </div>
              <div class="desc-item"><div class="desc-label">员工工号</div><div class="desc-value">{{ cancelStatus.employee_eid }}</div></div>
              <div class="desc-item"><div class="desc-label">关联清退</div><div class="desc-value">{{ cancelStatus.offboard_ref || '—' }}</div></div>
            </div>

            <template v-if="cancelStatus.status === 'PENDING'">
              <div class="form-group" style="margin-bottom:8px">
                <label>审批备注</label>
                <input v-model="cancelRemark" placeholder="可选" />
              </div>
              <div style="display:flex;gap:8px">
                <button class="btn btn-primary" @click="doApproveCancel('APPROVED')" :disabled="approvingCancel">
                  批准
                </button>
                <button class="btn btn-red" @click="doApproveCancel('REJECTED')" :disabled="approvingCancel">
                  驳回
                </button>
              </div>
            </template>
          </template>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive } from 'vue'
import { toast } from '@/utils/toast'
import { http } from '@/utils/request'

const activeTab = ref('transfer')

const transferSteps = [
  '原序列L5A1（释放方同意）',
  '接收方L5A1（接收确认）',
  'Z-L5A1大综合部总裁（编制合规）',
  'L6（TOTP签名）',
]
const cancelSteps = [
  'Y-L5A1（授权批准）',
  'L6（TOTP签名，执行注销）',
]

// ─── #41a 跨序列调动 ────────────────────────────────────────────────────────
const transferForm = reactive({
  employeeEid: '', fromSequence: '', toSequence: '',
  fromDeptId: null as number | null, toDeptId: null as number | null,
  fromRoleCode: '', newRoleCode: '', reason: '',
})
const creatingTransfer = ref(false)
const createdTransferId = ref('')
const queryTransferId = ref('')
const loadingTransfer = ref(false)
const transferStatus = ref<any>(null)
const transferRemark = ref('')
const approvingTransfer = ref(false)

async function submitTransfer() {
  if (!transferForm.employeeEid || !transferForm.fromSequence || !transferForm.toSequence) {
    toast.warning('必填项未填写')
    return
  }
  creatingTransfer.value = true
  try {
    const res = await http.post<any>('/api/workflow/transfer/cross-sequence/create', transferForm)
    createdTransferId.value = res?.transferId ?? res?.transfer_id ?? 'CST-' + Date.now()
    toast.success('调动申请已创建，等待原序列L5A1审批')
  } catch (e: any) {
    toast.error('创建失败，请检查网络或联系管理员')
  } finally {
    creatingTransfer.value = false
  }
}

async function fetchTransferStatus() {
  if (!queryTransferId.value) { toast.warning('请输入工单ID'); return }
  loadingTransfer.value = true
  try {
    const res = await http.get<any>(`/api/workflow/transfer/cross-sequence/${queryTransferId.value}`)
    transferStatus.value = res
  } catch (e: any) {
    toast.error(`加载失败: ${e?.message || e}`)
  } finally {
    loadingTransfer.value = false
  }
}

async function doApproveTransfer(decision: string) {
  approvingTransfer.value = true
  try {
    const d = await http.post<any>(`/api/workflow/transfer/cross-sequence/${queryTransferId.value}/approve`, {
      decision, remarks: transferRemark.value
    })
    if (d?.status === 'APPROVED') {
      toast.success('调动审批全部通过，已执行！')
    } else if (d?.status === 'REJECTED') {
      toast.warning('工单已驳回')
    } else {
      toast.success(`审批通过，已推进至步骤 ${d?.currentStep}：${d?.nextStepDesc ?? '下一审批人'}`)
    }
    fetchTransferStatus()
  } catch (e: any) {
    toast.error('操作失败，请重试')
  } finally {
    approvingTransfer.value = false
  }
}

// ─── #41b 工号注销 ──────────────────────────────────────────────────────────
const cancelForm = reactive({ employeeEid: '', offboardRef: '', cancelReason: '' })
const creatingCancel = ref(false)
const createdCancelId = ref('')
const queryCancelId = ref('')
const loadingCancel = ref(false)
const cancelStatus = ref<any>(null)
const cancelRemark = ref('')
const approvingCancel = ref(false)

async function submitCancellation() {
  if (!cancelForm.employeeEid || !cancelForm.cancelReason) {
    toast.warning('员工工号和注销原因为必填')
    return
  }
  creatingCancel.value = true
  try {
    const res = await http.post<any>('/api/workflow/transfer/id-cancellation/create', cancelForm)
    createdCancelId.value = res?.cancelId ?? res?.cancel_id ?? 'CANCEL-' + Date.now()
    toast.success('工号注销申请已创建，等待Y-L5A1审批')
  } catch (e: any) {
    toast.error('创建失败，请检查网络或联系管理员')
  } finally {
    creatingCancel.value = false
  }
}

async function fetchCancelStatus() {
  if (!queryCancelId.value) { toast.warning('请输入工单ID'); return }
  loadingCancel.value = true
  try {
    const res = await http.get<any>(`/api/workflow/transfer/id-cancellation/${queryCancelId.value}`)
    cancelStatus.value = res
  } catch (e: any) {
    toast.error(`加载失败: ${e?.message || e}`)
  } finally {
    loadingCancel.value = false
  }
}

async function doApproveCancel(decision: string) {
  approvingCancel.value = true
  try {
    const d = await http.post<any>(`/api/workflow/transfer/id-cancellation/${queryCancelId.value}/approve`, {
      decision, remarks: cancelRemark.value
    })
    if (d?.status === 'APPROVED') {
      toast.success('审批全部通过，工号已永久注销！')
    } else if (d?.status === 'REJECTED') {
      toast.warning('工单已驳回')
    } else {
      toast.success(`审批通过，已推进至步骤 ${d?.currentStep}：${d?.nextStepDesc ?? 'L6签名'}`)
    }
    fetchCancelStatus()
  } catch (e: any) {
    toast.error('操作失败，请重试')
  } finally {
    approvingCancel.value = false
  }
}

function statusBadgeClass(status: string) {
  return { PENDING: 'badge-blue', APPROVED: 'badge-green', REJECTED: 'badge-red' }[status] || 'badge-gray'
}
</script>

<style scoped>
.page-container { padding: 0; }
.grid-2col { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; }
.alert-info {
  background: var(--primary-light);
  color: var(--primary);
  border: 1px solid var(--primary-border);
  border-radius: var(--radius-md);
  padding: 12px 16px;
  font-size: 13px;
}
.alert-warning {
  background: var(--gold-light);
  color: var(--gold2, var(--gold));
  border: 1px solid var(--gold-border);
  border-radius: var(--radius-md);
  padding: 12px 16px;
  font-size: 13px;
}
.alert-success {
  background: var(--green-light);
  color: var(--green);
  border: 1px solid var(--green);
  border-radius: var(--radius-md);
  padding: 12px 16px;
  font-size: 13px;
}
</style>

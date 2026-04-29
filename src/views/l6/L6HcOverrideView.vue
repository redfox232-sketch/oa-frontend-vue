<template>
  <!-- #38 L6超编裁决 -->
  <div class="page-container">
    <div class="card" style="padding:12px 16px;margin-bottom:16px">
      <div style="display:flex;align-items:center;justify-content:space-between">
        <div style="display:flex;align-items:center;gap:8px">
          <span style="font-weight:600;font-size:15px">L6超编裁决</span>
          <span class="badge-orange">需三账号冷签</span>
        </div>
        <button class="btn btn-primary" @click="showCreate = true">创建裁决工单</button>
      </div>
    </div>

    <!-- 查询裁决工单 -->
    <div class="card" style="margin-bottom:16px">
      <div class="card-header">查询裁决工单状态</div>
      <div class="card-body">
        <div style="display:flex;gap:12px;margin-bottom:12px">
          <input v-model="queryId" placeholder="输入裁决工单ID (HC-OVR-xxxxxxxx)" style="flex:1" />
          <button class="btn" @click="fetchStatus" :disabled="statusLoading">
            {{ statusLoading ? '查询中...' : '查询' }}
          </button>
          <button v-if="statusData && statusData.status === 'PENDING_SIGN'" class="btn btn-primary" @click="showSign = true">冷签</button>
        </div>

        <template v-if="statusData">
          <div style="border-top:1px solid var(--border);margin:12px 0"></div>
          <div class="descriptions">
            <div class="desc-item"><span class="desc-label">裁决工单ID</span><span class="desc-value">{{ statusData.override_id }}</span></div>
            <div class="desc-item">
              <span class="desc-label">状态</span>
              <span class="desc-value">
                <span :class="statusData.status === 'COMPLETED' ? 'badge-green' : 'badge-blue'">{{ statusData.status }}</span>
              </span>
            </div>
            <div class="desc-item"><span class="desc-label">来源HC申请</span><span class="desc-value">{{ statusData.hc_request_ref || '—' }}</span></div>
            <div class="desc-item"><span class="desc-label">部门ID</span><span class="desc-value">{{ statusData.dept_id }}</span></div>
            <div class="desc-item"><span class="desc-label">序列类型</span><span class="desc-value">{{ statusData.seq_type }}</span></div>
            <div class="desc-item">
              <span class="desc-label">配额变更</span>
              <span class="desc-value">{{ statusData.current_quota }} → {{ statusData.requested_quota }}</span>
            </div>
            <div class="desc-item">
              <span class="desc-label">签名进度</span>
              <span class="desc-value">
                <div style="display:flex;align-items:center;gap:8px">
                  <div class="progress-bar" style="width:120px">
                    <div class="progress-fill" :style="{ width: Math.round((statusData.sign_count / 3) * 100) + '%' }"></div>
                  </div>
                  <span>{{ statusData.sign_count }}/3</span>
                </div>
              </span>
            </div>
            <div class="desc-item">
              <span class="desc-label">裁决结果</span>
              <span class="desc-value">
                <span
                  v-if="statusData.decision"
                  :class="statusData.decision === 'APPROVED' ? 'badge-green' : statusData.decision === 'REJECTED' ? 'badge-red' : 'badge-orange'"
                >
                  {{ { APPROVED: '批准', REJECTED: '驳回', CONDITIONAL: '条件批准' }[statusData.decision as string] || statusData.decision }}
                </span>
                <span v-else>待裁决</span>
              </span>
            </div>
            <div v-if="statusData.conditional_deadline" class="desc-item">
              <span class="desc-label">条件期限</span>
              <span class="desc-value">{{ statusData.conditional_deadline }}</span>
            </div>
          </div>
        </template>
      </div>
    </div>

    <!-- 创建裁决工单 Modal -->
    <div v-if="showCreate" class="modal-overlay" @click.self="showCreate = false">
      <div class="modal-panel" style="width:520px">
        <div class="modal-header">
          <span>创建超编裁决工单（#38）</span>
          <button class="modal-close" @click="showCreate = false">&times;</button>
        </div>
        <div class="modal-body">
          <form @submit.prevent="submitCreate">
            <div class="form-group">
              <label>关联HC申请单号</label>
              <input v-model="createForm.hcRequestRef" placeholder="HC-XXXX（可选）" />
            </div>
            <div class="grid-2" style="gap:12px">
              <div class="form-group">
                <label>部门ID <span style="color:red">*</span></label>
                <input type="number" v-model.number="createForm.deptId" />
              </div>
              <div class="form-group">
                <label>序列类型 <span style="color:red">*</span></label>
                <select v-model="createForm.seqType">
                  <option value="">选择序列</option>
                  <option value="Z">Z序列</option>
                  <option value="Y">Y序列</option>
                  <option value="J">J序列</option>
                </select>
              </div>
            </div>
            <div class="grid-2" style="gap:12px">
              <div class="form-group">
                <label>当前配额 <span style="color:red">*</span></label>
                <input type="number" v-model.number="createForm.currentQuota" min="0" />
              </div>
              <div class="form-group">
                <label>申请新配额 <span style="color:red">*</span></label>
                <input type="number" v-model.number="createForm.requestedQuota" min="0" />
              </div>
            </div>
          </form>
          <template v-if="createdId">
            <div class="alert alert-success">裁决工单已创建：{{ createdId }}</div>
          </template>
        </div>
        <div class="modal-footer">
          <button class="btn" @click="showCreate = false">取消</button>
          <button class="btn btn-primary" @click="submitCreate" :disabled="creating">
            {{ creating ? '提交中...' : '提交' }}
          </button>
        </div>
      </div>
    </div>

    <!-- 冷签 Modal -->
    <div v-if="showSign" class="modal-overlay" @click.self="showSign = false">
      <div class="modal-panel" style="width:460px">
        <div class="modal-header">
          <span>冷签超编裁决（L6）</span>
          <button class="modal-close" @click="showSign = false">&times;</button>
        </div>
        <div class="modal-body">
          <div class="alert alert-info" style="margin-bottom:16px">
            仅最后一位签名的L6账号需填写裁决意见。
          </div>
          <div class="form-group">
            <label>岗位编码</label>
            <input v-model="signForm.positionCode" placeholder="L6-XXX" />
          </div>
          <div class="form-group">
            <label>裁决意见（第三签时必填）</label>
            <div style="display:flex;gap:16px;flex-wrap:wrap">
              <label class="radio-label"><input type="radio" v-model="signForm.decision" value="APPROVED" /> 批准</label>
              <label class="radio-label"><input type="radio" v-model="signForm.decision" value="REJECTED" /> 驳回</label>
              <label class="radio-label"><input type="radio" v-model="signForm.decision" value="CONDITIONAL" /> 条件批准</label>
            </div>
          </div>
          <div v-if="signForm.decision === 'CONDITIONAL'" class="form-group">
            <label>条件期限 (yyyy-MM-dd)</label>
            <input v-model="signForm.conditionalDeadline" placeholder="2026-06-30" />
          </div>
        </div>
        <div class="modal-footer">
          <button class="btn" @click="showSign = false">取消</button>
          <button class="btn btn-primary" @click="submitSign" :disabled="signing">
            {{ signing ? '签名中...' : '确认签名' }}
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive } from 'vue'
import { toast } from '@/utils/toast'
import axios from 'axios'

const queryId = ref('')
const statusLoading = ref(false)
const statusData = ref<any>(null)

const showCreate = ref(false)
const creating = ref(false)
const createdId = ref('')
const createForm = reactive({
  hcRequestRef: '',
  deptId: null as number | null,
  seqType: '',
  currentQuota: 0,
  requestedQuota: 0,
})

const showSign = ref(false)
const signing = ref(false)
const signForm = reactive({
  positionCode: '',
  decision: '',
  conditionalDeadline: '',
})

async function fetchStatus() {
  if (!queryId.value.trim()) { toast.warning('请输入裁决工单ID'); return }
  statusLoading.value = true
  try {
    const res = await axios.get(`/api/l6/special/hc-override/${queryId.value}/status`)
    statusData.value = res.data.data
  } catch (e: any) {
    toast.error(e.response?.data?.msg || '查询失败')
    statusData.value = null
  } finally {
    statusLoading.value = false
  }
}

async function submitCreate() {
  if (!createForm.deptId || !createForm.seqType) {
    toast.warning('部门ID和序列类型为必填')
    return
  }
  creating.value = true
  try {
    const res = await axios.post('/api/l6/special/hc-override/create', createForm)
    createdId.value = res.data.data.overrideId
    toast.success('裁决工单已创建')
  } catch (e: any) {
    toast.error(e.response?.data?.msg || '创建失败')
  } finally {
    creating.value = false
  }
}

async function submitSign() {
  if (!signForm.positionCode) { toast.warning('岗位编码必填'); return }
  signing.value = true
  try {
    const res = await axios.post(`/api/l6/special/hc-override/${queryId.value}/sign`, {
      positionCode: signForm.positionCode,
      decision: signForm.decision || null,
      conditionalDeadline: signForm.conditionalDeadline || null,
    })
    const d = res.data.data
    toast.success(d.message || `已签名 ${d.signedCount}/3`)
    showSign.value = false
    fetchStatus()
  } catch (e: any) {
    toast.error(e.response?.data?.msg || '签名失败')
  } finally {
    signing.value = false
  }
}
</script>

<style scoped>
.page-container { padding: 0; }
.radio-label { display: flex; align-items: center; gap: 4px; cursor: pointer; }
</style>

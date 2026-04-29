<template>
  <!-- #37 L6制裁指令 -->
  <div class="page-container">
    <div class="card" style="padding:12px 16px;margin-bottom:16px">
      <div style="display:flex;align-items:center;justify-content:space-between">
        <div style="display:flex;align-items:center;gap:8px">
          <span style="font-weight:600;font-size:15px">L6制裁指令管理</span>
          <span class="badge-red">高权限操作</span>
          <span class="badge-orange">需三账号冷签 (≥15min间隔)</span>
        </div>
        <button class="btn btn-red" @click="showCreate = true">发起制裁令</button>
      </div>
    </div>

    <!-- 查询制裁令状态 -->
    <div class="card" style="margin-bottom:16px">
      <div class="card-header">查询制裁令状态</div>
      <div class="card-body">
        <div style="display:flex;gap:12px;margin-bottom:12px">
          <input v-model="queryId" placeholder="输入制裁令ID (SANCTION-xxxxxxxx)" style="flex:1" />
          <button class="btn" @click="fetchStatus" :disabled="statusLoading">
            {{ statusLoading ? '查询中...' : '查询' }}
          </button>
          <button v-if="statusData" class="btn btn-primary" @click="showSign = true">签名</button>
        </div>

        <template v-if="statusData">
          <div style="border-top:1px solid var(--border);margin:12px 0"></div>
          <div class="descriptions">
            <div class="desc-item"><span class="desc-label">制裁令ID</span><span class="desc-value">{{ statusData.sanction_id }}</span></div>
            <div class="desc-item">
              <span class="desc-label">状态</span>
              <span class="desc-value">
                <span :class="statusData.status === 'COMPLETED' ? 'badge-green' : statusData.status === 'REVOKED' ? 'badge-default' : 'badge-blue'">
                  {{ statusData.status }}
                </span>
              </span>
            </div>
            <div class="desc-item"><span class="desc-label">被制裁工号</span><span class="desc-value">{{ statusData.target_eid }}</span></div>
            <div class="desc-item"><span class="desc-label">发起人</span><span class="desc-value">{{ statusData.created_by }}</span></div>
            <div class="desc-item">
              <span class="desc-label">签名进度</span>
              <span class="desc-value">
                <div style="display:flex;align-items:center;gap:8px">
                  <div class="progress-bar" style="width:120px">
                    <div class="progress-fill" :style="{ width: Math.round((statusData.signedCount / 3) * 100) + '%' }"></div>
                  </div>
                  <span>{{ statusData.signedCount }}/3</span>
                </div>
              </span>
            </div>
            <div class="desc-item"><span class="desc-label">执行时间</span><span class="desc-value">{{ statusData.executed_at || '—' }}</span></div>
            <div class="desc-item" style="grid-column:span 2"><span class="desc-label">制裁原因</span><span class="desc-value">{{ statusData.reason }}</span></div>
          </div>
        </template>
      </div>
    </div>

    <!-- 发起制裁令 Modal -->
    <div v-if="showCreate" class="modal-overlay" @click.self="showCreate = false">
      <div class="modal-panel" style="width:480px">
        <div class="modal-header">
          <span>发起制裁令（#37）</span>
          <button class="modal-close" @click="showCreate = false">&times;</button>
        </div>
        <div class="modal-body">
          <div class="alert alert-warning" style="margin-bottom:16px">
            <strong>高风险操作提示</strong>
            <p>制裁令一旦通过三账号冷签，将立即冻结目标员工账号、撤销副职权限并强制下线。请确认信息无误后再发起。</p>
          </div>
          <form @submit.prevent="submitCreate">
            <div class="form-group">
              <label>被制裁员工工号 <span style="color:red">*</span></label>
              <input v-model="createForm.targetEid" placeholder="请输入员工工号" />
            </div>
            <div class="form-group">
              <label>违规原因 <span style="color:red">*</span></label>
              <textarea v-model="createForm.reason" rows="4" placeholder="请详细说明违规事实及依据"></textarea>
            </div>
          </form>
          <template v-if="createdId">
            <div class="alert alert-success">
              <strong>制裁令已创建：{{ createdId }}</strong>
              <p>请通知其他两位L6账号在15分钟间隔后依次完成冷签。</p>
            </div>
          </template>
        </div>
        <div class="modal-footer">
          <button class="btn" @click="showCreate = false">取消</button>
          <button class="btn btn-primary" @click="submitCreate" :disabled="creating">
            {{ creating ? '提交中...' : '确认发起' }}
          </button>
        </div>
      </div>
    </div>

    <!-- 签名 Modal -->
    <div v-if="showSign" class="modal-overlay" @click.self="showSign = false">
      <div class="modal-panel" style="width:420px">
        <div class="modal-header">
          <span>制裁令冷签（L6）</span>
          <button class="modal-close" @click="showSign = false">&times;</button>
        </div>
        <div class="modal-body">
          <div class="alert alert-info" style="margin-bottom:16px">
            冷签规则：同一账号不可重复签名；相邻两次签名间隔须 ≥ 15 分钟。
          </div>
          <div class="form-group">
            <label>制裁令ID</label>
            <input :value="queryId" disabled />
          </div>
          <div class="form-group">
            <label>当前账号岗位编码</label>
            <input v-model="signForm.positionCode" placeholder="L6-XXX" />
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
const createForm = reactive({ targetEid: '', reason: '' })

const showSign = ref(false)
const signing = ref(false)
const signForm = reactive({ positionCode: '' })

async function fetchStatus() {
  if (!queryId.value.trim()) { toast.warning('请输入制裁令ID'); return }
  statusLoading.value = true
  try {
    const res = await axios.get(`/api/l6/special/sanction/${queryId.value}/status`)
    statusData.value = res.data.data
  } catch (e: any) {
    toast.error(e.response?.data?.msg || '查询失败')
    statusData.value = null
  } finally {
    statusLoading.value = false
  }
}

async function submitCreate() {
  if (!createForm.targetEid || !createForm.reason) {
    toast.warning('被制裁工号和原因均为必填')
    return
  }
  creating.value = true
  try {
    const res = await axios.post('/api/l6/special/sanction/create', createForm)
    createdId.value = res.data.data.sanctionId
    toast.success('制裁令已创建，等待三账号冷签')
    createForm.targetEid = ''
    createForm.reason = ''
  } catch (e: any) {
    toast.error(e.response?.data?.msg || '创建失败')
  } finally {
    creating.value = false
  }
}

async function submitSign() {
  if (!queryId.value || !signForm.positionCode) {
    toast.warning('岗位编码必填')
    return
  }
  signing.value = true
  try {
    const res = await axios.post(`/api/l6/special/sanction/${queryId.value}/sign`, {
      positionCode: signForm.positionCode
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
</style>

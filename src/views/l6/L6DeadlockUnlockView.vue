<template>
  <!-- #40 L6 USDT死锁解除 -->
  <div class="page-container">
    <div class="card" style="padding:12px 16px;margin-bottom:16px">
      <div style="display:flex;align-items:center;justify-content:space-between">
        <div style="display:flex;align-items:center;gap:8px">
          <span style="font-weight:600;font-size:15px">USDT资金池死锁解除</span>
          <span class="badge-red">紧急操作</span>
          <span class="badge-orange">需三账号冷签</span>
        </div>
        <button class="btn btn-red" @click="showCreate = true">手动创建解锁工单</button>
      </div>
    </div>

    <!-- 查询解锁工单 -->
    <div class="card" style="margin-bottom:16px">
      <div class="card-header">查询解锁工单状态</div>
      <div class="card-body">
        <div style="display:flex;gap:12px;margin-bottom:12px">
          <input v-model="queryId" placeholder="输入解锁工单ID (DEADLOCK-xxxxxxxx)" style="flex:1" />
          <button class="btn" @click="fetchStatus" :disabled="statusLoading">
            {{ statusLoading ? '查询中...' : '查询' }}
          </button>
          <button v-if="statusData && statusData.status === 'PENDING_SIGN'" class="btn btn-primary" @click="showSign = true">签名</button>
        </div>

        <template v-if="statusData">
          <div style="border-top:1px solid var(--border);margin:12px 0"></div>
          <div class="descriptions">
            <div class="desc-item"><span class="desc-label">工单ID</span><span class="desc-value">{{ statusData.unlock_id }}</span></div>
            <div class="desc-item">
              <span class="desc-label">状态</span>
              <span class="desc-value">
                <span :class="statusData.status === 'COMPLETED' ? 'badge-green' : 'badge-orange'">{{ statusData.status }}</span>
              </span>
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
              <span class="desc-label">解锁方案</span>
              <span class="desc-value">
                <span v-if="statusData.unlock_plan" class="badge-blue">
                  {{ { PARTIAL_UNFREEZE: '部分解冻', PRIORITY_REORDER: '优先级重排', EMERGENCY_PAY: '紧急支付' }[statusData.unlock_plan as string] || statusData.unlock_plan }}
                </span>
                <span v-else>—</span>
              </span>
            </div>
            <div class="desc-item"><span class="desc-label">执行时间</span><span class="desc-value">{{ statusData.executed_at || '—' }}</span></div>
            <div class="desc-item"><span class="desc-label">创建时间</span><span class="desc-value">{{ statusData.created_at }}</span></div>
            <div class="desc-item" style="grid-column:span 2">
              <span class="desc-label">资金池快照</span>
              <span class="desc-value"><code>{{ JSON.stringify(statusData.pool_snapshot || {}) }}</code></span>
            </div>
          </div>
        </template>
      </div>
    </div>

    <!-- 手动创建解锁工单 Modal -->
    <div v-if="showCreate" class="modal-overlay" @click.self="showCreate = false">
      <div class="modal-panel" style="width:560px">
        <div class="modal-header">
          <span>手动创建USDT死锁解除工单（#40）</span>
          <button class="modal-close" @click="showCreate = false">&times;</button>
        </div>
        <div class="modal-body">
          <div class="alert alert-info" style="margin-bottom:16px">
            通常由系统自动触发（XXL-Job死锁检测）。手动创建时请提供完整资金池快照。
          </div>
          <div class="form-group">
            <label>资金池快照 (JSON格式)</label>
            <textarea
              v-model="snapshotJson"
              rows="8"
              placeholder='{"pool_usdt": 100000, "locked": 80000, "deadlock_orders": ["ORD-001"]}'
            ></textarea>
          </div>
          <template v-if="createdId">
            <div class="alert alert-success">解锁工单已创建：{{ createdId }}</div>
          </template>
        </div>
        <div class="modal-footer">
          <button class="btn" @click="showCreate = false">取消</button>
          <button class="btn btn-primary" @click="submitCreate" :disabled="creating">
            {{ creating ? '创建中...' : '创建工单' }}
          </button>
        </div>
      </div>
    </div>

    <!-- 冷签 Modal -->
    <div v-if="showSign" class="modal-overlay" @click.self="showSign = false">
      <div class="modal-panel" style="width:500px">
        <div class="modal-header">
          <span>冷签死锁解除工单（L6）</span>
          <button class="modal-close" @click="showSign = false">&times;</button>
        </div>
        <div class="modal-body">
          <div class="alert alert-warning" style="margin-bottom:16px">
            三账号各签一次（间隔≥15min）后，系统将自动执行解锁方案并写入 J1 资金池快照审计。
          </div>
          <div class="form-group">
            <label>岗位编码</label>
            <input v-model="signForm.positionCode" placeholder="L6-XXX" />
          </div>
          <div class="form-group">
            <label>解锁方案（第三签时必填）</label>
            <div style="display:flex;flex-direction:column;gap:8px">
              <label class="radio-label">
                <input type="radio" v-model="signForm.unlockPlan" value="PARTIAL_UNFREEZE" />
                <span><strong>部分解冻</strong> — 按比例释放锁定资金</span>
              </label>
              <label class="radio-label">
                <input type="radio" v-model="signForm.unlockPlan" value="PRIORITY_REORDER" />
                <span><strong>优先级重排</strong> — 调整待支付队列优先级</span>
              </label>
              <label class="radio-label">
                <input type="radio" v-model="signForm.unlockPlan" value="EMERGENCY_PAY" />
                <span><strong>紧急支付</strong> — 强制执行最高优先级支付</span>
              </label>
            </div>
          </div>
          <div v-if="signForm.unlockPlan" class="form-group">
            <label>方案参数 (JSON，可选)</label>
            <textarea
              v-model="signForm.planDetailJson"
              rows="3"
              placeholder='{"amount": 50000, "target_order": "ORD-001"}'
            ></textarea>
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
const snapshotJson = ref('')

const showSign = ref(false)
const signing = ref(false)
const signForm = reactive({
  positionCode: '',
  unlockPlan: '',
  planDetailJson: '',
})

async function fetchStatus() {
  if (!queryId.value.trim()) { toast.warning('请输入解锁工单ID'); return }
  statusLoading.value = true
  try {
    const res = await axios.get(`/api/l6/special/deadlock-unlock/${queryId.value}/status`)
    statusData.value = res.data.data
  } catch (e: any) {
    toast.error(e.response?.data?.msg || '查询失败')
    statusData.value = null
  } finally {
    statusLoading.value = false
  }
}

async function submitCreate() {
  let poolSnapshot: Record<string, any> = {}
  if (snapshotJson.value.trim()) {
    try {
      poolSnapshot = JSON.parse(snapshotJson.value)
    } catch {
      toast.error('快照JSON格式错误')
      return
    }
  }
  creating.value = true
  try {
    const res = await axios.post('/api/l6/special/deadlock-unlock/create', { poolSnapshot })
    createdId.value = res.data.data.unlockId
    toast.success('解锁工单已创建，等待三账号冷签')
    snapshotJson.value = ''
  } catch (e: any) {
    toast.error(e.response?.data?.msg || '创建失败')
  } finally {
    creating.value = false
  }
}

async function submitSign() {
  if (!signForm.positionCode) { toast.warning('岗位编码必填'); return }
  let planDetail: Record<string, any> | undefined
  if (signForm.planDetailJson.trim()) {
    try {
      planDetail = JSON.parse(signForm.planDetailJson)
    } catch {
      toast.error('方案参数JSON格式错误')
      return
    }
  }
  signing.value = true
  try {
    const res = await axios.post(`/api/l6/special/deadlock-unlock/${queryId.value}/sign`, {
      positionCode: signForm.positionCode,
      unlockPlan: signForm.unlockPlan || null,
      planDetail: planDetail || null,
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
.radio-label { display: flex; align-items: flex-start; gap: 6px; cursor: pointer; }
</style>

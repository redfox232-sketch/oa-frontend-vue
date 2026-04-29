<template>
  <div class="page-container">
    <div class="card">
      <div class="card-title">发起请假申请</div>
      <form @submit.prevent="handleSubmit" ref="formEl">
        <div class="form-grid">
          <div class="form-group">
            <label>请假类型 <span class="text-red">*</span></label>
            <select v-model="form.leaveType" required>
              <option value="" disabled>请选择请假类型</option>
              <option value="ANNUAL">年假</option>
              <option value="SICK">病假</option>
              <option value="PERSONAL">事假</option>
              <option value="MATERNITY">产假</option>
              <option value="MARRIAGE">婚假</option>
              <option value="BEREAVEMENT">丧假</option>
            </select>
          </div>
          <div class="form-group">
            <label>审批人 <span class="text-red">*</span></label>
            <select v-model="form.approver" required>
              <option value="" disabled>请选择审批人</option>
              <option value="mgr001">王经理</option>
              <option value="mgr002">李总监</option>
            </select>
          </div>
          <div class="form-group">
            <label>开始时间 <span class="text-red">*</span></label>
            <input type="date" v-model="form.startDate" required @change="calcDuration" />
          </div>
          <div class="form-group">
            <label>结束时间 <span class="text-red">*</span></label>
            <input type="date" v-model="form.endDate" required @change="calcDuration" />
          </div>
          <div class="form-group">
            <label>请假时长</label>
            <span class="badge-blue" style="font-size:14px;padding:6px 12px;display:inline-block;margin-top:4px">{{ duration }}</span>
          </div>
          <div class="form-group">
            <label>代理人</label>
            <select v-model="form.agent">
              <option value="">请假期间工作代理人（可选）</option>
              <option value="L001">张三</option>
              <option value="L002">李四</option>
              <option value="L003">王五</option>
            </select>
          </div>
        </div>
        <div class="form-group" style="margin-top:16px">
          <label>请假原因 <span class="text-red">*</span></label>
          <textarea v-model="form.reason" rows="4" placeholder="请填写请假原因" maxlength="500" required></textarea>
          <span style="font-size:11px;color:var(--text2);margin-top:4px">{{ form.reason.length }}/500</span>
        </div>
        <div class="form-group" style="margin-top:16px">
          <label>附件</label>
          <input type="file" multiple accept="image/*,.pdf" @change="handleUpload" />
          <span style="color:var(--text2);font-size:12px;margin-top:4px">病假需上传医院证明，最多3个附件</span>
        </div>

        <!-- 年假余额提示 -->
        <div v-if="form.leaveType === 'ANNUAL'" class="alert-info" style="margin-top:16px">
          <strong>年假余额提示</strong>
          <p style="margin:4px 0 0">您当前年假余额为 {{ annualBalance }} 天</p>
        </div>

        <div style="display:flex;gap:8px;margin-top:20px">
          <button type="submit" class="btn btn-primary" :disabled="submitting">
            {{ submitting ? '提交中...' : '提交申请' }}
          </button>
          <button type="button" class="btn" @click="handleSave">保存草稿</button>
          <button type="button" class="btn" @click="resetForm">重置</button>
        </div>
      </form>
    </div>

    <!-- 我的申请记录 -->
    <div class="card">
      <div class="card-title">我的请假记录</div>
      <div v-if="historyLoading" class="empty-state">加载中...</div>
      <table v-else>
        <thead>
          <tr>
            <th style="width:130px">申请编号</th>
            <th style="width:90px">请假类型</th>
            <th style="width:150px">开始时间</th>
            <th style="width:150px">结束时间</th>
            <th style="width:70px">天数</th>
            <th style="width:90px">审批人</th>
            <th style="width:90px">状态</th>
            <th style="width:100px">操作</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="record in paginatedHistory" :key="record.id">
            <td>{{ record.applyNo }}</td>
            <td>{{ record.leaveTypeName }}</td>
            <td>{{ record.startTime }}</td>
            <td>{{ record.endTime }}</td>
            <td>{{ record.days }}</td>
            <td>{{ record.approverName }}</td>
            <td><span :class="statusBadge[record.status]">{{ statusText[record.status] }}</span></td>
            <td>
              <div style="display:flex;align-items:center;gap:8px">
                <a @click="viewDetail(record)" style="cursor:pointer;color:var(--primary)">查看</a>
                <a v-if="record.status === 'PENDING'" @click="confirmWithdraw(record)" style="cursor:pointer;color:var(--gold)">撤回</a>
              </div>
            </td>
          </tr>
          <tr v-if="!historyData.length"><td colspan="8" class="empty-state">暂无数据</td></tr>
        </tbody>
      </table>
      <div v-if="historyData.length" class="pagination">
        <span class="page-info">共 {{ historyData.length }} 条</span>
        <button :disabled="histPage <= 1" @click="histPage--">&lt;</button>
        <button class="active">{{ histPage }}</button>
        <button :disabled="histPage >= histTotalPages" @click="histPage++">></button>
      </div>
    </div>

    <!-- 请假记录详情弹窗 -->
    <div v-if="detailVisible" class="modal-overlay" @click.self="detailVisible = false">
      <div class="modal-panel">
        <div class="modal-title">
          请假申请详情
          <span style="cursor:pointer;font-size:18px" @click="detailVisible = false">&times;</span>
        </div>
        <template v-if="detailRecord">
          <div class="descriptions" style="margin-bottom:16px">
            <div class="desc-item" style="grid-column:1/-1"><div class="desc-label">申请编号</div><div class="desc-value">{{ detailRecord.applyNo }}</div></div>
            <div class="desc-item"><div class="desc-label">请假类型</div><div class="desc-value">{{ detailRecord.leaveTypeName }}</div></div>
            <div class="desc-item"><div class="desc-label">天数</div><div class="desc-value">{{ detailRecord.days }} 天</div></div>
            <div class="desc-item"><div class="desc-label">开始时间</div><div class="desc-value">{{ detailRecord.startTime }}</div></div>
            <div class="desc-item"><div class="desc-label">结束时间</div><div class="desc-value">{{ detailRecord.endTime }}</div></div>
            <div class="desc-item"><div class="desc-label">审批人</div><div class="desc-value">{{ detailRecord.approverName }}</div></div>
            <div class="desc-item">
              <div class="desc-label">状态</div>
              <div class="desc-value"><span :class="statusBadge[detailRecord.status]">{{ statusText[detailRecord.status] }}</span></div>
            </div>
          </div>
          <div class="timeline">
            <div class="timeline-item">
              <div class="timeline-dot" style="background:var(--green)"></div>
              <div class="timeline-content">申请提交</div>
            </div>
            <div class="timeline-item">
              <div class="timeline-dot" :style="{ background: detailRecord.status==='APPROVED'?'var(--green)':detailRecord.status==='REJECTED'?'var(--red)':'var(--primary)' }"></div>
              <div class="timeline-content">
                {{ detailRecord.status==='APPROVED'?'审批通过':detailRecord.status==='REJECTED'?'审批拒绝':'等待审批（'+detailRecord.approverName+'）' }}
              </div>
            </div>
          </div>
          <div v-if="detailRecord.status==='PENDING'" style="text-align:right;margin-top:8px">
            <button class="btn" style="color:var(--gold)" @click="confirmWithdraw(detailRecord); detailVisible=false">撤回申请</button>
          </div>
        </template>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted } from 'vue'
import { toast } from '@/utils/toast'
import dayjs from 'dayjs'
import { applyLeave, getMyLeaveRecords, cancelLeave } from '@/api/workflow'

const submitting = ref(false)
const formEl = ref<HTMLFormElement>()
const detailVisible = ref(false)
const detailRecord = ref<any>(null)
const annualBalance = ref(8.5)
const histPage = ref(1)
const histPageSize = 5

const form = reactive({
  leaveType: '',
  startDate: '',
  endDate: '',
  approver: '',
  agent: '',
  reason: '',
})

const duration = computed(() => {
  if (!form.startDate || !form.endDate) return '—'
  const start = dayjs(form.startDate)
  const end = dayjs(form.endDate)
  const days = end.diff(start, 'day') + 1
  return `${days} 天`
})

const statusBadge: Record<string, string> = { PENDING: 'badge-blue', APPROVED: 'badge-green', REJECTED: 'badge-red', DRAFT: 'badge-gray', WITHDRAWN: 'badge-gray' }
const statusText: Record<string, string> = { PENDING: '审批中', APPROVED: '已批准', REJECTED: '已拒绝', DRAFT: '草稿', WITHDRAWN: '已撤回' }

const historyData = ref<any[]>([])
const historyLoading = ref(false)
const histTotalPages = computed(() => Math.ceil(historyData.value.length / histPageSize))
const paginatedHistory = computed(() => {
  const start = (histPage.value - 1) * histPageSize
  return historyData.value.slice(start, start + histPageSize)
})

async function fetchHistory() {
  historyLoading.value = true
  try {
    const res = await getMyLeaveRecords()
    historyData.value = Array.isArray(res) ? res : []
  } catch (e: any) { toast.error(`加载失败: ${e?.message || e}`) }
  finally { historyLoading.value = false }
}

function calcDuration() {}
function handleUpload(_e: Event) {}
function viewDetail(record: any) { detailRecord.value = record; detailVisible.value = true }
function confirmWithdraw(record: any) {
  if (confirm('确认撤回该申请？')) withdraw(record)
}
async function withdraw(record: any) {
  try {
    await cancelLeave(record.id)
    record.status = 'WITHDRAWN'
    toast.success('申请已撤回')
    fetchHistory()
  } catch { toast.error('撤回失败，请重试') }
}
function resetForm() {
  Object.assign(form, { leaveType: '', startDate: '', endDate: '', approver: '', agent: '', reason: '' })
}
async function handleSubmit() {
  if (!form.leaveType || !form.startDate || !form.endDate || !form.approver || form.reason.length < 10) {
    toast.error('请填写所有必填项，请假原因不少于10字')
    return
  }
  submitting.value = true
  try {
    const start = dayjs(form.startDate)
    const end = dayjs(form.endDate)
    const totalDays = end.diff(start, 'day') + 1
    await applyLeave({
      leaveType: form.leaveType as any,
      startDate: start.format('YYYY-MM-DD'),
      endDate: end.format('YYYY-MM-DD'),
      totalDays,
      reason: form.reason,
    })
    toast.success('请假申请已提交，等待审批')
    resetForm()
    fetchHistory()
  } catch {
    toast.error('提交失败，请稍后重试')
  } finally {
    submitting.value = false
  }
}
function handleSave() { toast.success('草稿已保存') }

onMounted(fetchHistory)
</script>

<style scoped>
.page-container { padding: 0; }
.timeline { display: flex; flex-direction: column; gap: 16px; padding-left: 8px; }
.timeline-item { display: flex; align-items: flex-start; gap: 12px; }
.timeline-dot { width: 10px; height: 10px; border-radius: 50%; margin-top: 5px; flex-shrink: 0; }
.timeline-content { font-size: 13px; color: var(--text3); }
.alert-info {
  background: var(--primary-light);
  color: var(--primary);
  border: 1px solid var(--primary-border);
  border-radius: var(--radius-md);
  padding: 12px 16px;
  font-size: 13px;
}
</style>

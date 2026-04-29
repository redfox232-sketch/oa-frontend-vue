<template>
  <!-- #35 敏感数据导出申请 -->
  <div class="page-container">
    <div class="grid" style="grid-template-columns:10fr 14fr;gap:16px">
      <!-- 左：提交申请 -->
      <div>
        <div class="card">
          <div class="card-header">新建导出申请</div>
          <div class="card-body">
            <div v-if="submitting" class="loading-text">加载中...</div>
            <form v-else>
              <div class="form-group">
                <label>导出范围</label>
                <select v-model="form.exportScope">
                  <option value="">选择范围</option>
                  <option value="REAL_NAME">真实姓名（仅L6/Z-L4C1）</option>
                  <option value="USDT">USDT地址（仅Z-L4A3/L6）</option>
                  <option value="SALARY">薪酬数据（仅Z-L4A3/Y-L5+）</option>
                </select>
              </div>
              <div class="form-group">
                <label>起始日期</label>
                <input type="date" v-model="form.dateFrom" />
              </div>
              <div class="form-group">
                <label>结束日期</label>
                <input type="date" v-model="form.dateTo" />
              </div>
              <div class="form-group">
                <button type="button" class="btn btn-primary" @click="applyExport" :disabled="!form.exportScope || !form.dateFrom || !form.dateTo">
                  提交申请
                </button>
              </div>
            </form>
          </div>
        </div>

        <!-- TOTP 验证 -->
        <div class="card" style="margin-top:16px" v-if="pendingTotpId">
          <div class="card-header">TOTP二次验证</div>
          <div class="card-body">
            <div class="alert alert-info" style="margin-bottom:16px">申请已通过Z-L5A1审批，请输入TOTP验证码完成导出授权</div>
            <form class="form-inline">
              <div class="form-group">
                <label>TOTP验证码</label>
                <input v-model="totpCode" style="width:140px" maxlength="6" placeholder="6位验证码" />
              </div>
              <div class="form-group">
                <button type="button" class="btn btn-primary" @click="verifyTotp" :disabled="verifying">
                  {{ verifying ? '验证中...' : '验证并获取令牌' }}
                </button>
              </div>
            </form>
            <div v-if="downloadToken" style="margin-top:12px">
              <div class="alert alert-success">
                令牌已签发（30分钟有效，单次使用）
                <button class="btn btn-sm" style="margin-left:8px" @click="downloadData">点击下载</button>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- 右：申请记录 -->
      <div>
        <div class="card">
          <div class="card-header">导出申请记录 / 审批</div>
          <div class="card-body">
            <div v-if="listLoading" class="loading-text">加载中...</div>
            <table v-else class="table">
              <thead>
                <tr>
                  <th style="width:60px">ID</th>
                  <th style="width:120px">申请人</th>
                  <th style="width:100px">导出范围</th>
                  <th style="width:160px">日期范围</th>
                  <th style="width:120px">状态</th>
                  <th style="width:150px">操作</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="record in requestList" :key="record.id">
                  <td>{{ record.id }}</td>
                  <td>{{ record.applicant_eid }}</td>
                  <td>{{ record.export_scope }}</td>
                  <td>{{ record.date_from }}~{{ record.date_to }}</td>
                  <td>
                    <span :style="{ color: STATUS_COLOR[record.status] ?? '#999' }">{{ STATUS_LABEL[record.status] ?? record.status }}</span>
                  </td>
                  <td style="display:flex;gap:6px">
                    <button v-if="record.status === 'PENDING_APPROVE'" class="btn btn-sm btn-primary" @click="approveRequest(record)">批准</button>
                    <button v-if="record.status === 'PENDING_APPROVE'" class="btn btn-sm btn-red" @click="rejectRequest(record)">拒绝</button>
                    <button v-if="record.status === 'APPROVED'" class="btn btn-sm" @click="startTotp(record)">TOTP验证</button>
                  </td>
                </tr>
              </tbody>
            </table>
            <button class="btn" style="margin-top:12px" @click="fetchRequests">刷新</button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { toast } from '@/utils/toast'
import { http } from '@/utils/request'

const submitting  = ref(false)
const listLoading = ref(false)
const verifying   = ref(false)

const form = ref({ exportScope: '', dateFrom: '', dateTo: '' })
const requestList = ref<any[]>([])
const pendingTotpId = ref<number | null>(null)
const totpCode    = ref('')
const downloadToken = ref('')

const STATUS_COLOR: Record<string, string> = {
  PENDING_APPROVE: '#faad14',
  APPROVED: '#1677ff',
  COMPLETED: '#52c41a',
  REJECTED: '#ff4d4f',
}
const STATUS_LABEL: Record<string, string> = {
  PENDING_APPROVE: '待Z-L5A1审批',
  APPROVED: '已审批（待TOTP）',
  COMPLETED: '已完成',
  REJECTED: '已拒绝',
}

async function applyExport() {
  submitting.value = true
  try {
    const id = await http.post<number>('/api/j1/workflow/export/apply', {
      exportScope: form.value.exportScope,
      dateFrom: form.value.dateFrom,
      dateTo: form.value.dateTo,
    })
    toast.success(`导出申请已提交（ID=${id}），等待Z-L5A1审批`)
    fetchRequests()
  } catch (e: any) {
    toast.error('申请失败：' + (e?.message ?? '未知错误'))
  } finally {
    submitting.value = false
  }
}

async function fetchRequests() {
  listLoading.value = true
  try {
    requestList.value = [
      { id: 1, applicant_eid: 'Z-2025-00001', export_scope: 'SALARY', date_from: '2026-03-01', date_to: '2026-03-31', status: 'PENDING_APPROVE' },
      { id: 2, applicant_eid: 'Z-2025-00002', export_scope: 'USDT',   date_from: '2026-03-01', date_to: '2026-03-31', status: 'APPROVED' },
    ]
  } catch {
    // ignore
  } finally {
    listLoading.value = false
  }
}

async function approveRequest(record: any) {
  try {
    await http.put(`/api/j1/workflow/export/${record.id}/approve`)
    toast.success('已审批通过')
    fetchRequests()
  } catch (e: any) {
    toast.error(e?.message ?? '审批失败')
  }
}

async function rejectRequest(record: any) {
  try {
    await http.put(`/api/j1/workflow/export/${record.id}/reject`, { reason: '不符合导出条件' })
    toast.success('已拒绝')
    fetchRequests()
  } catch (e: any) {
    toast.error(e?.message ?? '拒绝失败')
  }
}

function startTotp(record: any) {
  pendingTotpId.value = record.id
  totpCode.value = ''
  downloadToken.value = ''
  toast.info('请输入TOTP验证码以获取下载令牌')
}

async function verifyTotp() {
  if (!pendingTotpId.value || !totpCode.value) {
    toast.warning('请先选择申请记录并输入TOTP')
    return
  }
  verifying.value = true
  try {
    const token = await http.post<string>(
      `/api/j1/workflow/export/${pendingTotpId.value}/totp-verify`,
      { totpCode: totpCode.value }
    )
    downloadToken.value = token as string
    toast.success('TOTP验证通过，下载令牌已签发（30分钟有效）')
  } catch (e: any) {
    toast.error('TOTP验证失败：' + (e?.message ?? ''))
  } finally {
    verifying.value = false
  }
}

async function downloadData() {
  try {
    const result = await http.get('/api/j1/workflow/export/download', { token: downloadToken.value })
    toast.success('数据已下载（见控制台摘要）')
    console.info('[J1-#35] 导出数据摘要：', result)
    downloadToken.value = ''
  } catch (e: any) {
    toast.error('下载失败：' + (e?.message ?? ''))
  }
}

onMounted(fetchRequests)
</script>

<style scoped>
.page-container { padding: 0; }
.loading-text { text-align: center; padding: 40px; color: #999; }
</style>

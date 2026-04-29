<template>
  <div class="page-container">
    <div class="card">
      <div class="card-header">
        <span class="card-title">临时主管</span>
        <div style="display:flex;gap:8px">
          <button class="btn btn-primary btn-sm" @click="showCreate = true">新建委派</button>
          <button class="btn btn-sm" @click="fetchList">刷新</button>
        </div>
      </div>

      <!-- 筛选 -->
      <div class="form-inline" style="margin-bottom:12px">
        <div class="form-group">
          <label>状态</label>
          <select v-model="filterStatus" style="width:120px" @change="fetchList">
            <option value="">全部</option>
            <option value="ACTIVE">生效中</option>
            <option value="PENDING">待审批</option>
            <option value="EXPIRED">已过期</option>
            <option value="REVOKED">已撤销</option>
          </select>
        </div>
      </div>

      <div v-if="loading" class="loading-text">加载中...</div>
      <table v-else>
        <thead>
          <tr>
            <th style="width:60px">ID</th>
            <th>委派对象</th>
            <th>目标部门</th>
            <th style="width:100px">生效日期</th>
            <th style="width:100px">截止日期</th>
            <th>委派原因</th>
            <th style="width:80px">状态</th>
            <th style="width:200px">操作</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="row in tableData" :key="row.id">
            <td>{{ row.id }}</td>
            <td>{{ row.targetName }}</td>
            <td>{{ row.deptName }}</td>
            <td>{{ row.startDate }}</td>
            <td>{{ row.endDate }}</td>
            <td class="truncate" style="max-width:200px">{{ row.reason }}</td>
            <td>
              <span :class="'badge-' + statusBadge[row.status]">{{ statusText[row.status] }}</span>
            </td>
            <td>
              <div style="display:flex;gap:6px;flex-wrap:wrap">
                <button
                  v-if="row.status === 'PENDING'"
                  class="btn btn-green btn-sm"
                  @click="handleApprove(row)"
                >批准</button>
                <button
                  v-if="row.status === 'PENDING'"
                  class="btn btn-sm"
                  style="color:var(--red);border-color:var(--red)"
                  @click="handleReject(row)"
                >驳回</button>
                <button
                  v-if="row.status === 'ACTIVE'"
                  class="btn btn-sm"
                  @click="handleRenew(row)"
                >续期</button>
                <button
                  v-if="row.status === 'ACTIVE'"
                  class="btn btn-sm"
                  style="color:var(--red);border-color:var(--red)"
                  @click="handleRevoke(row)"
                >撤销</button>
                <span v-if="row.status === 'EXPIRED' || row.status === 'REVOKED'" style="color:#999">—</span>
              </div>
            </td>
          </tr>
          <tr v-if="tableData.length === 0">
            <td colspan="8" class="empty-state">暂无数据</td>
          </tr>
        </tbody>
      </table>
    </div>

    <!-- 新建委派弹窗 -->
    <div v-if="showCreate" class="modal-overlay" @click.self="showCreate = false">
      <div class="modal-panel">
        <div class="modal-title">
          新建临时主管委派
          <span style="cursor:pointer;font-size:18px" @click="showCreate = false">&times;</span>
        </div>
        <div class="form-group">
          <label>委派对象 <span class="text-red">*</span></label>
          <input v-model="form.targetName" placeholder="请输入员工花名或工号" />
        </div>
        <div class="form-group">
          <label>目标部门 <span class="text-red">*</span></label>
          <input v-model="form.deptName" placeholder="请输入部门名称" />
        </div>
        <div class="form-grid" style="grid-template-columns:1fr 1fr">
          <div class="form-group">
            <label>开始日期 <span class="text-red">*</span></label>
            <input type="date" v-model="form.startDate" />
          </div>
          <div class="form-group">
            <label>结束日期 <span class="text-red">*</span></label>
            <input type="date" v-model="form.endDate" />
          </div>
        </div>
        <div class="form-group">
          <label>委派原因 <span class="text-red">*</span></label>
          <textarea v-model="form.reason" rows="3" placeholder="请说明委派原因" maxlength="200"></textarea>
        </div>
        <div style="display:flex;gap:8px;justify-content:flex-end;margin-top:16px">
          <button class="btn" @click="showCreate = false">取消</button>
          <button class="btn btn-primary" @click="submitCreate" :disabled="submitting">
            {{ submitting ? '提交中...' : '提交' }}
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue'
import { http } from '@/utils/request'
import { toast } from '@/utils/toast'

interface Assignment {
  id: number
  targetName: string
  deptName: string
  startDate: string
  endDate: string
  reason: string
  status: string
}

const loading = ref(false)
const showCreate = ref(false)
const submitting = ref(false)
const filterStatus = ref('')
const tableData = ref<Assignment[]>([])

const statusBadge: Record<string, string> = { ACTIVE: 'green', PENDING: 'blue', EXPIRED: 'gray', REVOKED: 'red', REJECTED: 'red' }
const statusText: Record<string, string> = { ACTIVE: '生效中', PENDING: '待审批', EXPIRED: '已过期', REVOKED: '已撤销', REJECTED: '已驳回' }

const form = reactive({ targetName: '', deptName: '', startDate: '', endDate: '', reason: '' })

async function fetchList() {
  loading.value = true
  try {
    const url = filterStatus.value === 'ACTIVE' ? '/temp-leader/assignments/active' : '/temp-leader/assignments'
    const params: Record<string, unknown> = {}
    if (filterStatus.value && filterStatus.value !== 'ACTIVE') params.status = filterStatus.value
    const res = await http.get<any>(url, params)
    const list = Array.isArray(res) ? res : (res ? [res] : [])
    tableData.value = list
  } catch (e: any) {
    toast.error(`加载失败: ${e?.message || e}`)
  } finally {
    loading.value = false
  }
}

async function submitCreate() {
  if (!form.targetName || !form.deptName || !form.startDate || !form.endDate || !form.reason) {
    toast.error('请填写所有必填项')
    return
  }
  submitting.value = true
  try {
    await http.post('/temp-leader/assignments', { ...form })
    toast.success('委派申请已提交')
    showCreate.value = false
    Object.assign(form, { targetName: '', deptName: '', startDate: '', endDate: '', reason: '' })
    fetchList()
  } catch (e: any) {
    toast.error(`操作失败: ${e?.message || e}`)
    showCreate.value = false
  } finally {
    submitting.value = false
  }
}

async function handleApprove(row: Assignment) {
  if (!confirm(`确定批准 ${row.targetName} 的临时主管委派？`)) return
  try {
    await http.post(`/temp-leader/assignments/${row.id}/approve`)
    toast.success('已批准')
    row.status = 'ACTIVE'
  } catch (e: any) {
    toast.error(`操作失败: ${e?.message || e}`)
  }
}

async function handleReject(row: Assignment) {
  if (!confirm(`确定驳回 ${row.targetName} 的委派申请？`)) return
  try {
    await http.post(`/temp-leader/assignments/${row.id}/reject`)
    toast.success('已驳回')
    row.status = 'REJECTED'
  } catch (e: any) {
    toast.error(`操作失败: ${e?.message || e}`)
  }
}

async function handleRenew(row: Assignment) {
  if (!confirm(`确定续期 ${row.targetName} 的临时主管权限？`)) return
  try {
    await http.post(`/temp-leader/assignments/${row.id}/renew`)
    toast.success('续期成功')
    fetchList()
  } catch (e: any) {
    toast.error(`操作失败: ${e?.message || e}`)
  }
}

async function handleRevoke(row: Assignment) {
  if (!confirm(`确定撤销 ${row.targetName} 的临时主管权限？此操作不可恢复。`)) return
  try {
    await http.post(`/temp-leader/assignments/${row.id}/revoke`)
    toast.success('已撤销')
    row.status = 'REVOKED'
  } catch (e: any) {
    toast.error(`操作失败: ${e?.message || e}`)
  }
}

onMounted(fetchList)
</script>

<style scoped>
.page-container { padding: 0; }
.loading-text { text-align: center; padding: 32px; color: #999; }
.empty-state { text-align: center; color: #999; padding: 32px; }
.card-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px; }
.form-inline { display: flex; flex-wrap: wrap; gap: 12px; align-items: flex-end; }
.form-grid { display: grid; gap: 12px; }
.truncate { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
</style>

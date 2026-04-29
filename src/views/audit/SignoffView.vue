<template>
  <!-- #34 J1审计签批工单 -->
  <div class="page-container">
    <div class="card" style="margin-bottom:16px;padding:12px 16px">
      <div style="display:flex;align-items:center;justify-content:space-between">
        <div>
          <span style="font-weight:600;font-size:15px">我的待签批工单</span>
          <span class="badge-orange" style="margin-left:8px">72h SLA</span>
        </div>
        <button class="btn" @click="fetchList" :disabled="loading">{{ loading ? '加载中...' : '刷新' }}</button>
      </div>
    </div>

    <div v-if="loading" class="loading-text">加载中...</div>
    <table v-else-if="signoffList.length > 0" class="table">
      <thead>
        <tr>
          <th style="width:80px">工单ID</th>
          <th style="width:160px">操作类型</th>
          <th style="width:130px">被操作对象</th>
          <th style="width:120px">所需签批角色</th>
          <th style="width:140px">SLA截止</th>
          <th style="width:160px">创建时间</th>
          <th style="width:100px">操作</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="record in signoffList" :key="record.id">
          <td>{{ record.id }}</td>
          <td>{{ record.operation_type }}</td>
          <td>{{ record.target_eid }}</td>
          <td>{{ record.required_role }}</td>
          <td><span :class="'badge-' + slaColorClass(record.sla_deadline)">{{ slaLabel(record.sla_deadline) }}</span></td>
          <td>{{ formatTime(record.created_at) }}</td>
          <td><button class="btn btn-sm btn-primary" @click="openConfirm(record)">签批确认</button></td>
        </tr>
      </tbody>
    </table>
    <div v-else style="text-align:center;padding:60px;color:#999">暂无待签批工单</div>

    <!-- 签批确认 Modal -->
    <div v-if="showConfirm" class="modal-overlay" @click.self="showConfirm = false">
      <div class="modal-panel" style="width:480px">
        <div class="modal-header">
          <span>审计签批确认</span>
          <button class="btn-close" @click="showConfirm = false">&times;</button>
        </div>
        <div class="modal-body" v-if="selected">
          <table class="descriptions" style="margin-bottom:16px">
            <tr><th>工单ID</th><td>{{ selected.id }}</td></tr>
            <tr><th>操作类型</th><td>{{ selected.operation_type }}</td></tr>
            <tr><th>被操作对象</th><td>{{ selected.target_eid || '—' }}</td></tr>
            <tr><th>SLA截止</th><td>{{ selected.sla_deadline }}</td></tr>
          </table>
          <div class="form-group">
            <label>签批备注</label>
            <textarea v-model="confirmRemark" rows="3" placeholder="请填写签批意见（可选）"></textarea>
          </div>
        </div>
        <div class="modal-footer">
          <button class="btn" @click="showConfirm = false">取消</button>
          <button class="btn btn-primary" @click="submitConfirm" :disabled="submitting">
            {{ submitting ? '提交中...' : '确认签批' }}
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { toast } from '@/utils/toast'
import { http } from '@/utils/request'

const loading   = ref(false)
const submitting = ref(false)
const signoffList = ref<any[]>([])
const showConfirm = ref(false)
const selected    = ref<any>(null)
const confirmRemark = ref('')

async function fetchList() {
  loading.value = true
  try {
    const res = await http.get('/api/j1/workflow/signoff/pending')
    signoffList.value = Array.isArray(res) ? res : (res as any).data ?? []
  } catch (e: any) {
      toast.error(`加载失败: ${e?.message || e}`)
  } finally {
    loading.value = false
  }
}

function slaColorClass(deadline: string) {
  const ms = new Date(deadline).getTime() - Date.now()
  if (ms < 0) return 'red'
  if (ms < 4 * 3600_000) return 'orange'
  return 'green'
}

function slaLabel(deadline: string) {
  const ms = new Date(deadline).getTime() - Date.now()
  if (ms < 0) return '已超时'
  const h = Math.floor(ms / 3600_000)
  const m = Math.floor((ms % 3600_000) / 60_000)
  return `剩余 ${h}h ${m}m`
}

function formatTime(t: string) {
  if (!t) return ''
  return t.replace('T', ' ').substring(0, 16)
}

function openConfirm(record: any) {
  selected.value  = record
  confirmRemark.value = ''
  showConfirm.value = true
}

async function submitConfirm() {
  if (!selected.value) return
  submitting.value = true
  try {
    await http.put(`/api/j1/workflow/signoff/${selected.value.id}/confirm`, { remark: confirmRemark.value })
    toast.success('签批完成')
    showConfirm.value = false
    fetchList()
  } catch (e: any) {
    toast.error('签批失败：' + (e?.message ?? '未知错误'))
  } finally {
    submitting.value = false
  }
}

onMounted(fetchList)
</script>

<style scoped>
.page-container { padding: 0; }
.loading-text { text-align: center; padding: 40px; color: #999; }
</style>

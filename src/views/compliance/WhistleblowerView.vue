<template>
  <div class="page-container">
    <!-- 操作栏 -->
    <div class="card" style="margin-bottom:16px;padding:12px 16px">
      <div style="display:flex;align-items:center;justify-content:space-between">
        <div class="card-title" style="margin:0">举报通道</div>
        <button class="btn btn-primary" @click="showModal = true">匿名举报</button>
      </div>
    </div>

    <!-- 举报列表 -->
    <div class="card">
      <table>
        <thead>
          <tr>
            <th style="width:60px">ID</th>
            <th style="width:100px">举报类型</th>
            <th>描述摘要</th>
            <th style="width:80px">状态</th>
            <th style="width:120px">提交日期</th>
            <th style="width:140px">处理结果</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="row in list" :key="row.id">
            <td>{{ row.id }}</td>
            <td>{{ row.type }}</td>
            <td>{{ row.summary }}</td>
            <td>
              <span :class="statusBadge(row.status)">{{ row.statusLabel }}</span>
            </td>
            <td>{{ row.submitDate }}</td>
            <td>{{ row.result || '-' }}</td>
          </tr>
          <tr v-if="list.length === 0">
            <td colspan="6">
              <div class="empty-state">暂无举报记录</div>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <!-- 匿名举报弹窗 -->
    <div v-if="showModal" class="modal-overlay" @click.self="showModal = false">
      <div class="modal-panel" style="width:520px">
        <div class="modal-title">匿名举报</div>
        <div class="form-grid">
          <div class="form-group">
            <label>举报类型</label>
            <select v-model="form.type" style="width:100%">
              <option value="贪腐">贪腐</option>
              <option value="骚扰">骚扰</option>
              <option value="数据泄露">数据泄露</option>
              <option value="违规操作">违规操作</option>
              <option value="其他">其他</option>
            </select>
          </div>
          <div class="form-group" style="grid-column:1/-1">
            <label>详细描述</label>
            <textarea v-model="form.description" rows="4" placeholder="请详细描述举报内容..." style="width:100%"></textarea>
          </div>
        </div>
        <div class="modal-footer">
          <button class="btn" @click="showModal = false">取消</button>
          <button class="btn btn-primary" @click="handleSubmit">提交举报</button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive } from 'vue'
import { getWhistleblowerReports, createWhistleblowerReport } from '@/api/security'
import { toast } from '@/utils/toast'

interface ReportRow {
  id: number
  type: string
  summary: string
  status: 'PENDING' | 'INVESTIGATING' | 'CLOSED'
  statusLabel: string
  submitDate: string
  result: string
}

const showModal = ref(false)
const form = reactive({ type: '贪腐', description: '' })

/* ---- 数据 ---- */
const list = ref<ReportRow[]>([])

const statusBadge = (status: string) => {
  const map: Record<string, string> = { PENDING: 'badge-orange', INVESTIGATING: 'badge-blue', CLOSED: 'badge-green' }
  return map[status] || 'badge-gray'
}

const handleSubmit = async () => {
  if (!form.description.trim()) {
    toast.warning('请填写详细描述')
    return
  }
  try {
    await createWhistleblowerReport({ type: form.type, description: form.description })
    toast.success('举报已提交')
  } catch (e: any) {
    toast.error(`提交失败: ${e?.message || e}`)
  }
  showModal.value = false
  form.type = '贪腐'
  form.description = ''
}

/* ---- 初始化 ---- */
const fetchList = async () => {
  try {
    const res = await getWhistleblowerReports()
    if (res && Array.isArray(res)) {
      list.value = res
    }
  } catch (e: any) {
    toast.error(`加载失败: ${e?.message || e}`)
  }
}
fetchList()
</script>

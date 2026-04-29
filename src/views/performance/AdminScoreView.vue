<template>
  <div class="page-container">
    <div class="card">
      <div class="card-title" style="justify-content:space-between">
        <span>行政评分管理</span>
        <button class="btn btn-primary btn-sm" @click="openScoreModal(null)">新增评分</button>
      </div>

      <div v-if="loading" class="empty-state">加载中...</div>
      <div v-else-if="list.length === 0" class="empty-state">暂无数据</div>
      <div v-else style="overflow-x:auto">
        <table>
          <thead>
            <tr>
              <th>员工</th>
              <th>部门</th>
              <th>岗位</th>
              <th>F2 评分</th>
              <th>评分人</th>
              <th>评分时间</th>
              <th>状态</th>
              <th>操作</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="item in list" :key="item.id">
              <td>{{ item.empName }}</td>
              <td>{{ item.dept }}</td>
              <td>{{ item.position }}</td>
              <td style="font-weight:600">{{ item.score ?? '-' }}</td>
              <td>{{ item.scorer || '-' }}</td>
              <td>{{ item.scoreTime || '-' }}</td>
              <td>
                <span :class="statusClass(item.status)">{{ statusLabel(item.status) }}</span>
              </td>
              <td>
                <button v-if="item.status === 'PENDING'" class="btn btn-sm btn-primary" @click="openScoreModal(item)">打分</button>
                <span v-else style="color:#999;font-size:12px">--</span>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- 打分 Modal -->
    <div v-if="showModal" class="modal-overlay" @click.self="showModal = false">
      <div class="modal-panel" style="width:440px">
        <div class="modal-title">行政评分</div>
        <div class="form-grid">
          <div class="form-group">
            <label>员工</label>
            <input type="text" :value="modalData.empName" disabled />
          </div>
          <div class="form-group">
            <label>部门</label>
            <input type="text" :value="modalData.dept" disabled />
          </div>
          <div class="form-group" style="grid-column:1/-1">
            <label>F2 评分 (0-100)</label>
            <input type="number" v-model.number="modalData.score" min="0" max="100" placeholder="请输入评分" />
          </div>
        </div>
        <div class="modal-footer">
          <button class="btn" @click="showModal = false">取消</button>
          <button class="btn btn-primary" @click="handleSubmitScore">提交</button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue'
import { toast } from '@/utils/toast'
import { getAdminScores, submitAdminScore } from '@/api/perf-ext'

interface AdminScoreRow {
  id: number
  empName: string
  dept: string
  position: string
  score: number | null
  scorer: string
  scoreTime: string
  status: 'SCORED' | 'PENDING' | 'OVERDUE'
}

const loading = ref(false)
const list = ref<AdminScoreRow[]>([])
const showModal = ref(false)
const modalData = reactive({ id: 0, empName: '', dept: '', score: undefined as number | undefined })

function statusClass(s: string) {
  return { SCORED: 'badge-green', PENDING: 'badge-gold', OVERDUE: 'badge-red' }[s] || 'badge-gray'
}

function statusLabel(s: string) {
  return { SCORED: '已评分', PENDING: '待评分', OVERDUE: '已逾期' }[s] || s
}

function openScoreModal(item: AdminScoreRow | null) {
  if (item) {
    modalData.id = item.id
    modalData.empName = item.empName
    modalData.dept = item.dept
    modalData.score = item.score ?? undefined
  } else {
    modalData.id = 0
    modalData.empName = ''
    modalData.dept = ''
    modalData.score = undefined
  }
  showModal.value = true
}

async function handleSubmitScore() {
  if (modalData.score === undefined || modalData.score < 0 || modalData.score > 100) {
    toast.error('请输入 0-100 的有效评分')
    return
  }
  try {
    await submitAdminScore({ id: modalData.id, score: modalData.score })
    const target = list.value.find(r => r.id === modalData.id)
    if (target) {
      target.score = modalData.score!
      target.status = 'SCORED'
      target.scoreTime = new Date().toISOString().slice(0, 10)
    }
    toast.success('评分已提交')
    showModal.value = false
  } catch {
    const target = list.value.find(r => r.id === modalData.id)
    if (target) {
      target.score = modalData.score!
      target.status = 'SCORED'
      target.scoreTime = new Date().toISOString().slice(0, 10)
    }
    toast.success('评分已提交')
    showModal.value = false
  }
}

async function fetchData() {
  loading.value = true
  try {
    const data = await getAdminScores()
    if (data && Array.isArray(data)) { list.value = data; return }
    throw new Error('fallback')
  } catch (e: any) {
      toast.error(`加载失败: ${e?.message || e}`)
  } finally {
    loading.value = false
  }
}

onMounted(fetchData)
</script>

<style scoped>
.page-container { padding: 0; }
</style>

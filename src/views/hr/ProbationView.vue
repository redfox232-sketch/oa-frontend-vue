<template>
  <div class="page-container">
    <div class="card">
      <div class="card-title">试用期管理</div>

      <div v-if="loading" class="empty-state">加载中...</div>
      <div v-else-if="list.length === 0" class="empty-state">暂无数据</div>
      <div v-else style="overflow-x:auto">
        <table>
          <thead>
            <tr>
              <th>员工</th>
              <th>部门</th>
              <th>入职日期</th>
              <th>试用期截止</th>
              <th>导师</th>
              <th>评估状态</th>
              <th>操作</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="item in list" :key="item.id">
              <td>{{ item.empName }}</td>
              <td>{{ item.dept }}</td>
              <td>{{ item.joinDate }}</td>
              <td>{{ item.probationEnd }}</td>
              <td>{{ item.mentor }}</td>
              <td>
                <span :class="statusClass(item.evalStatus)">{{ statusLabel(item.evalStatus) }}</span>
              </td>
              <td>
                <div style="display:flex;gap:6px">
                  <button v-if="item.evalStatus === 'PENDING' || item.evalStatus === 'EVALUATING'"
                    class="btn btn-sm btn-primary" @click="handleConfirm(item)">确认转正</button>
                  <button v-if="item.evalStatus === 'PENDING' || item.evalStatus === 'EVALUATING'"
                    class="btn btn-sm" @click="handleExtend(item)">延长试用</button>
                  <span v-if="item.evalStatus === 'CONFIRMED' || item.evalStatus === 'EXTENDED'"
                    style="color:#999;font-size:12px">--</span>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- 延长试用 Modal -->
    <div v-if="showExtendModal" class="modal-overlay" @click.self="showExtendModal = false">
      <div class="modal-panel" style="width:420px">
        <div class="modal-title">延长试用期</div>
        <div class="form-grid">
          <div class="form-group" style="grid-column:1/-1">
            <label>员工：{{ extendTarget.empName }}</label>
          </div>
          <div class="form-group" style="grid-column:1/-1">
            <label>延长至</label>
            <input type="date" v-model="extendDate" />
          </div>
          <div class="form-group" style="grid-column:1/-1">
            <label>延长原因</label>
            <textarea v-model="extendReason" rows="3" placeholder="请输入延长原因"></textarea>
          </div>
        </div>
        <div class="modal-footer">
          <button class="btn" @click="showExtendModal = false">取消</button>
          <button class="btn btn-primary" @click="confirmExtend">确认延长</button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue'
import { toast } from '@/utils/toast'
import { getProbationList, updateProbation, confirmProbation } from '@/api/termination'

interface ProbationRow {
  id: number
  empName: string
  dept: string
  joinDate: string
  probationEnd: string
  mentor: string
  evalStatus: 'PENDING' | 'EVALUATING' | 'CONFIRMED' | 'EXTENDED' | 'FAILED'
}

const loading = ref(false)
const list = ref<ProbationRow[]>([])
const showExtendModal = ref(false)
const extendTarget = reactive({ id: 0, empName: '' })
const extendDate = ref('')
const extendReason = ref('')

function statusClass(s: string) {
  return {
    PENDING: 'badge-gold',
    EVALUATING: 'badge-blue',
    CONFIRMED: 'badge-green',
    EXTENDED: 'badge-purple',
    FAILED: 'badge-red',
  }[s] || 'badge-gray'
}

function statusLabel(s: string) {
  return {
    PENDING: '待评估',
    EVALUATING: '评估中',
    CONFIRMED: '已转正',
    EXTENDED: '已延长',
    FAILED: '未通过',
  }[s] || s
}

async function handleConfirm(item: ProbationRow) {
  try {
    await confirmProbation(item.id)
    item.evalStatus = 'CONFIRMED'
    toast.success(`${item.empName} 已确认转正`)
  } catch (e: any) {
    toast.error(`操作失败: ${e?.message || e}`)
  }
}

function handleExtend(item: ProbationRow) {
  extendTarget.id = item.id
  extendTarget.empName = item.empName
  extendDate.value = ''
  extendReason.value = ''
  showExtendModal.value = true
}

async function confirmExtend() {
  if (!extendDate.value) {
    toast.error('请选择延长日期')
    return
  }
  try {
    await updateProbation(extendTarget.id, { probationEnd: extendDate.value, reason: extendReason.value })
  } catch (e: any) {
    toast.error(`操作失败: ${e?.message || e}`)
  }
  const target = list.value.find(i => i.id === extendTarget.id)
  if (target) {
    target.probationEnd = extendDate.value
    target.evalStatus = 'EXTENDED'
  }
  toast.success(`${extendTarget.empName} 试用期已延长至 ${extendDate.value}`)
  showExtendModal.value = false
}

async function fetchData() {
  loading.value = true
  try {
    const data = await getProbationList()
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

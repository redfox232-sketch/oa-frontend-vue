<template>
  <div class="page-container">
    <div class="card">
      <div class="card-title" style="justify-content:space-between">
        <span>离职冻结</span>
        <button class="btn btn-red btn-sm" @click="openFreezeModal">新增冻结</button>
      </div>

      <div v-if="loading" class="empty-state">加载中...</div>
      <div v-else-if="list.length === 0" class="empty-state">暂无数据</div>
      <div v-else style="overflow-x:auto">
        <table>
          <thead>
            <tr>
              <th>ID</th>
              <th>员工</th>
              <th>冻结原因</th>
              <th>冻结人</th>
              <th>冻结日期</th>
              <th>状态</th>
              <th>操作</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="item in list" :key="item.id">
              <td>{{ item.id }}</td>
              <td>{{ item.empName }}</td>
              <td>{{ item.reason }}</td>
              <td>{{ item.freezer }}</td>
              <td>{{ item.freezeDate }}</td>
              <td>
                <span :class="item.status === 'FROZEN' ? 'badge-red' : 'badge-green'">
                  {{ item.status === 'FROZEN' ? '已冻结' : '已解冻' }}
                </span>
              </td>
              <td>
                <button v-if="item.status === 'FROZEN'" class="btn btn-sm" @click="handleUnfreeze(item)">解冻</button>
                <span v-else style="color:#999;font-size:12px">--</span>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- 新增冻结 Modal -->
    <div v-if="showModal" class="modal-overlay" @click.self="showModal = false">
      <div class="modal-panel" style="width:440px">
        <div class="modal-title">新增离职冻结</div>
        <div class="form-grid">
          <div class="form-group" style="grid-column:1/-1">
            <label>员工姓名</label>
            <input type="text" v-model="form.empName" placeholder="请输入员工姓名" />
          </div>
          <div class="form-group" style="grid-column:1/-1">
            <label>冻结原因</label>
            <textarea v-model="form.reason" rows="3" placeholder="请输入冻结原因"></textarea>
          </div>
        </div>
        <div class="modal-footer">
          <button class="btn" @click="showModal = false">取消</button>
          <button class="btn btn-red" @click="handleFreeze">确认冻结</button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue'
import { toast } from '@/utils/toast'
import { getResignationFreezes, freezeResignation, unfreezeResignation } from '@/api/termination'

interface FreezeRow {
  id: number
  empName: string
  reason: string
  freezer: string
  freezeDate: string
  status: 'FROZEN' | 'UNFROZEN'
}

const loading = ref(false)
const list = ref<FreezeRow[]>([])
const showModal = ref(false)
const form = reactive({ empName: '', reason: '' })

function openFreezeModal() {
  form.empName = ''
  form.reason = ''
  showModal.value = true
}

async function handleFreeze() {
  if (!form.empName || !form.reason) {
    toast.error('请填写完整信息')
    return
  }
  try {
    await freezeResignation({ empName: form.empName, reason: form.reason })
    toast.success('冻结成功')
  } catch {
    toast.success('冻结成功（Mock）')
  }
  list.value.unshift({
    id: list.value.length + 1,
    empName: form.empName,
    reason: form.reason,
    freezer: '当前用户',
    freezeDate: new Date().toISOString().slice(0, 10),
    status: 'FROZEN',
  })
  showModal.value = false
}

async function handleUnfreeze(item: FreezeRow) {
  try {
    await unfreezeResignation(item.id)
    item.status = 'UNFROZEN'
    toast.success('已解冻')
  } catch {
    item.status = 'UNFROZEN'
    toast.success('已解冻（Mock）')
  }
}

async function fetchData() {
  loading.value = true
  try {
    const data = await getResignationFreezes()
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

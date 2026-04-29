<template>
  <div class="page-container">
    <div style="margin-bottom:16px;display:flex;justify-content:space-between;align-items:center">
      <div>
        <h2 style="font-size:18px;font-weight:700;color:var(--text);margin:0">审批链配置</h2>
        <p style="font-size:13px;color:var(--text2);margin:4px 0 0">管理各业务类型的审批链流程</p>
      </div>
      <button class="btn btn-primary" @click="openCreate">+ 新建审批链</button>
    </div>

    <div class="card">
      <div v-if="loading" class="empty-state">加载中...</div>
      <table v-else>
        <thead>
          <tr>
            <th style="width:60px">ID</th>
            <th>链名称</th>
            <th style="width:120px">业务类型</th>
            <th style="width:90px">步骤数量</th>
            <th style="width:90px">状态</th>
            <th style="width:160px">创建时间</th>
            <th style="width:140px">操作</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="item in paginatedData" :key="item.id">
            <td>{{ item.id }}</td>
            <td>{{ item.name }}</td>
            <td>{{ bizTypeText[item.bizType] || item.bizType }}</td>
            <td>{{ (item.steps ?? []).length }}</td>
            <td>
              <span :class="item.enabled ? 'badge-green' : 'badge-gray'">{{ item.enabled ? '启用' : '停用' }}</span>
            </td>
            <td>{{ item.createTime }}</td>
            <td>
              <div style="display:flex;gap:8px">
                <a style="cursor:pointer;color:var(--primary)" @click="openEdit(item)">编辑</a>
                <a style="cursor:pointer;color:var(--red)" @click="handleDelete(item)">删除</a>
              </div>
            </td>
          </tr>
          <tr v-if="!list.length">
            <td colspan="7" class="empty-state">暂无数据</td>
          </tr>
        </tbody>
      </table>
      <div v-if="list.length" class="pagination">
        <span class="page-info">共 {{ list.length }} 条</span>
        <button :disabled="currentPage <= 1" @click="currentPage--">&lt;</button>
        <button class="active">{{ currentPage }}</button>
        <button :disabled="currentPage >= totalPages" @click="currentPage++">></button>
      </div>
    </div>

    <!-- 新建/编辑弹窗 -->
    <div v-if="modalVisible" class="modal-overlay" @click.self="modalVisible = false">
      <div class="modal-panel" style="max-width:600px">
        <div class="modal-title">
          {{ isEdit ? '编辑审批链' : '新建审批链' }}
          <span style="cursor:pointer;font-size:18px" @click="modalVisible = false">&times;</span>
        </div>
        <div class="form-grid">
          <div class="form-group">
            <label>链名称</label>
            <input v-model="form.name" placeholder="请输入审批链名称" />
          </div>
          <div class="form-group">
            <label>业务类型</label>
            <select v-model="form.bizType">
              <option value="">请选择</option>
              <option value="LEAVE">请假</option>
              <option value="EXPENSE">报销</option>
              <option value="OVERTIME">加班</option>
              <option value="HC">HC流转</option>
              <option value="TRIP">出差</option>
            </select>
          </div>
        </div>
        <div style="margin-top:16px">
          <label style="font-weight:600;font-size:13px;color:var(--text)">审批步骤</label>
          <div v-for="(step, idx) in form.steps" :key="idx" style="display:flex;gap:8px;align-items:center;margin-top:8px">
            <span style="font-size:12px;color:var(--text2);width:50px;flex-shrink:0">步骤 {{ idx + 1 }}</span>
            <input v-model="step.name" placeholder="步骤名称" style="flex:1" />
            <select v-model="step.type" style="width:120px">
              <option value="APPROVE">审批</option>
              <option value="COUNTERSIGN">会签</option>
              <option value="NOTIFY">知会</option>
            </select>
            <input v-model="step.approver" placeholder="审批人" style="width:100px" />
            <button class="btn btn-sm btn-red" @click="removeStep(idx)" :disabled="form.steps.length <= 1">移除</button>
          </div>
          <button class="btn btn-sm" style="margin-top:8px" @click="addStep">+ 添加步骤</button>
        </div>
        <div class="modal-footer">
          <button class="btn" @click="modalVisible = false">取消</button>
          <button class="btn btn-primary" @click="handleSave" :disabled="saving">
            {{ saving ? '保存中...' : '确认' }}
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted } from 'vue'
import { toast } from '@/utils/toast'
import { getApprovalChains, createApprovalChain, updateApprovalChain, deleteApprovalChain } from '@/api/approval-chain'

interface Step {
  name: string
  type: string
  approver: string
}

interface ChainItem {
  id: number
  name: string
  bizType: string
  steps: Step[]
  enabled: boolean
  createTime: string
}

const loading = ref(false)
const modalVisible = ref(false)
const saving = ref(false)
const isEdit = ref(false)
const editId = ref<number | null>(null)
const currentPage = ref(1)
const pageSize = 10

const bizTypeText: Record<string, string> = {
  LEAVE: '请假', EXPENSE: '报销', OVERTIME: '加班', HC: 'HC流转', TRIP: '出差',
}

const list = ref<ChainItem[]>([])

const totalPages = computed(() => Math.ceil(list.value.length / pageSize))
const paginatedData = computed(() => {
  const start = (currentPage.value - 1) * pageSize
  return list.value.slice(start, start + pageSize)
})

const form = reactive<{ name: string; bizType: string; steps: Step[] }>({
  name: '',
  bizType: '',
  steps: [{ name: '', type: 'APPROVE', approver: '' }],
})

function addStep() {
  form.steps.push({ name: '', type: 'APPROVE', approver: '' })
}

function removeStep(idx: number) {
  if (form.steps.length > 1) form.steps.splice(idx, 1)
}

function openCreate() {
  isEdit.value = false
  editId.value = null
  form.name = ''
  form.bizType = ''
  form.steps = [{ name: '', type: 'APPROVE', approver: '' }]
  modalVisible.value = true
}

function openEdit(item: ChainItem) {
  isEdit.value = true
  editId.value = item.id
  form.name = item.name
  form.bizType = item.bizType
  form.steps = (item.steps ?? []).map((s: any) => ({ ...s }))
  modalVisible.value = true
}

async function handleSave() {
  if (!form.name.trim()) { toast.error('请输入链名称'); return }
  if (!form.bizType) { toast.error('请选择业务类型'); return }
  if (form.steps.some(s => !s.name.trim())) { toast.error('步骤名称不能为空'); return }
  saving.value = true
  try {
    const payload = { name: form.name, bizType: form.bizType, steps: form.steps }
    if (isEdit.value && editId.value) {
      await updateApprovalChain(editId.value, payload)
      const idx = list.value.findIndex(i => i.id === editId.value)
      if (idx !== -1) Object.assign(list.value[idx], payload)
      toast.success('更新成功')
    } else {
      await createApprovalChain(payload)
      toast.success('创建成功')
      await fetchList()
    }
    modalVisible.value = false
  } catch {
    toast.error('保存失败')
  } finally {
    saving.value = false
  }
}

async function handleDelete(item: ChainItem) {
  if (!confirm(`确认删除审批链「${item.name}」？`)) return
  try {
    await deleteApprovalChain(item.id)
    list.value = list.value.filter(i => i.id !== item.id)
    toast.success('删除成功')
  } catch {
    toast.error('删除失败')
  }
}

async function fetchList() {
  loading.value = true
  try {
    const data = await getApprovalChains()
    list.value = data as unknown as ChainItem[]
  } catch (e: any) {
      toast.error(`加载失败: ${e?.message || e}`)
  } finally {
    loading.value = false
  }
}

onMounted(fetchList)
</script>

<style scoped>
.page-container { padding: 0; }
</style>

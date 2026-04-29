<template>
  <div class="page-container">
    <div style="margin-bottom:16px;display:flex;justify-content:space-between;align-items:center">
      <div>
        <h2 style="font-size:18px;font-weight:700;color:var(--text);margin:0">审批链模板库</h2>
        <p style="font-size:13px;color:var(--text2);margin:4px 0 0">从模板库快速创建审批链，提升配置效率</p>
      </div>
      <button class="btn btn-primary" @click="openCreate">+ 新建模板</button>
    </div>

    <div v-if="loading" class="empty-state" style="padding:60px 0">加载中...</div>

    <div v-else-if="!list.length" class="empty-state" style="padding:60px 0">暂无模板</div>

    <div v-else class="template-grid">
      <div v-for="item in list" :key="item.id" class="card template-card">
        <div class="card-title" style="margin-bottom:8px">{{ item.name }}</div>
        <p style="font-size:13px;color:var(--text2);margin:0 0 12px;min-height:36px">{{ item.description }}</p>
        <div style="display:flex;gap:16px;margin-bottom:12px">
          <div class="template-stat">
            <span class="template-stat-val">{{ item.stepCount }}</span>
            <span class="template-stat-label">步骤</span>
          </div>
          <div class="template-stat">
            <span class="template-stat-val">{{ item.useCount }}</span>
            <span class="template-stat-label">使用次数</span>
          </div>
        </div>
        <div style="display:flex;gap:8px;justify-content:flex-end">
          <button class="btn btn-sm btn-primary" @click="handleUse(item)">使用</button>
          <button class="btn btn-sm" @click="openEdit(item)">编辑</button>
        </div>
      </div>
    </div>

    <!-- 新建/编辑模板弹窗 -->
    <div v-if="modalVisible" class="modal-overlay" @click.self="modalVisible = false">
      <div class="modal-panel" style="max-width:560px">
        <div class="modal-title">
          {{ isEdit ? '编辑模板' : '新建模板' }}
          <span style="cursor:pointer;font-size:18px" @click="modalVisible = false">&times;</span>
        </div>
        <div class="form-grid">
          <div class="form-group" style="grid-column:1/-1">
            <label>模板名称</label>
            <input v-model="form.name" placeholder="请输入模板名称" />
          </div>
          <div class="form-group" style="grid-column:1/-1">
            <label>描述</label>
            <textarea v-model="form.description" rows="2" placeholder="请输入模板描述"></textarea>
          </div>
        </div>
        <div style="margin-top:16px">
          <label style="font-weight:600;font-size:13px;color:var(--text)">审批步骤</label>
          <div v-for="(step, idx) in form.steps" :key="idx" style="display:flex;gap:8px;align-items:center;margin-top:8px">
            <span style="font-size:12px;color:var(--text2);width:50px;flex-shrink:0">步骤 {{ idx + 1 }}</span>
            <input v-model="step.name" placeholder="步骤名称" style="flex:1" />
            <select v-model="step.type" style="width:110px">
              <option value="APPROVE">审批</option>
              <option value="COUNTERSIGN">会签</option>
              <option value="NOTIFY">知会</option>
            </select>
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
import { ref, reactive, onMounted } from 'vue'
import { toast } from '@/utils/toast'
import { getChainTemplates, createChainTemplate } from '@/api/approval-chain'

interface Step {
  name: string
  type: string
}

interface TemplateItem {
  id: number
  name: string
  description: string
  stepCount: number
  useCount: number
  steps: Step[]
}

const loading = ref(false)
const modalVisible = ref(false)
const saving = ref(false)
const isEdit = ref(false)
const editId = ref<number | null>(null)

const list = ref<TemplateItem[]>([])

const form = reactive<{ name: string; description: string; steps: Step[] }>({
  name: '',
  description: '',
  steps: [{ name: '', type: 'APPROVE' }],
})

function addStep() {
  form.steps.push({ name: '', type: 'APPROVE' })
}

function removeStep(idx: number) {
  if (form.steps.length > 1) form.steps.splice(idx, 1)
}

function openCreate() {
  isEdit.value = false
  editId.value = null
  form.name = ''
  form.description = ''
  form.steps = [{ name: '', type: 'APPROVE' }]
  modalVisible.value = true
}

function openEdit(item: TemplateItem) {
  isEdit.value = true
  editId.value = item.id
  form.name = item.name
  form.description = item.description
  form.steps = item.steps.map(s => ({ ...s }))
  modalVisible.value = true
}

function handleUse(item: TemplateItem) {
  toast.success(`已应用模板「${item.name}」，请前往审批链配置完善详情`)
}

async function handleSave() {
  if (!form.name.trim()) { toast.error('请输入模板名称'); return }
  if (form.steps.some(s => !s.name.trim())) { toast.error('步骤名称不能为空'); return }
  saving.value = true
  try {
    await createChainTemplate({ name: form.name, description: form.description, steps: form.steps })
    toast.success(isEdit.value ? '更新成功' : '创建成功')
    modalVisible.value = false
    await fetchList()
  } catch {
    toast.error('保存失败')
  } finally {
    saving.value = false
  }
}

async function fetchList() {
  loading.value = true
  try {
    const data = await getChainTemplates()
    list.value = data as unknown as TemplateItem[]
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
.template-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 16px;
}
.template-card {
  display: flex;
  flex-direction: column;
}
.template-stat {
  display: flex;
  flex-direction: column;
  align-items: center;
}
.template-stat-val {
  font-size: 20px;
  font-weight: 700;
  color: var(--text);
}
.template-stat-label {
  font-size: 11px;
  color: var(--text2);
  margin-top: 2px;
}
@media (max-width: 900px) {
  .template-grid {
    grid-template-columns: repeat(2, 1fr);
  }
}
@media (max-width: 600px) {
  .template-grid {
    grid-template-columns: 1fr;
  }
}
</style>

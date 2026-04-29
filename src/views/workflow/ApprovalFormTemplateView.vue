<template>
  <div class="page-container">
    <div style="margin-bottom:16px;display:flex;justify-content:space-between;align-items:center">
      <div>
        <h2 style="font-size:18px;font-weight:700;color:var(--text);margin:0">审批表单模板</h2>
        <p style="font-size:13px;color:var(--text2);margin:4px 0 0">管理各业务审批的表单字段模板</p>
      </div>
      <button class="btn btn-primary" @click="openCreate">+ 新建模板</button>
    </div>

    <div class="card">
      <div v-if="loading" class="empty-state">加载中...</div>
      <table v-else>
        <thead>
          <tr>
            <th style="width:60px">ID</th>
            <th>模板名称</th>
            <th style="width:120px">业务类型</th>
            <th style="width:90px">字段数量</th>
            <th style="width:160px">最后修改时间</th>
            <th style="width:140px">操作</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="item in paginatedData" :key="item.id">
            <td>{{ item.id }}</td>
            <td>{{ item.name }}</td>
            <td>{{ bizTypeText[item.bizType] || item.bizType }}</td>
            <td>{{ item.fieldCount }}</td>
            <td>{{ item.updateTime }}</td>
            <td>
              <div style="display:flex;gap:8px">
                <a style="cursor:pointer;color:var(--primary)" @click="openEdit(item)">编辑</a>
                <a style="cursor:pointer;color:var(--text2)" @click="viewDetail(item)">查看</a>
              </div>
            </td>
          </tr>
          <tr v-if="!list.length">
            <td colspan="6" class="empty-state">暂无数据</td>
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
      <div class="modal-panel" style="max-width:560px">
        <div class="modal-title">
          {{ isEdit ? '编辑模板' : '新建模板' }}
          <span style="cursor:pointer;font-size:18px" @click="modalVisible = false">&times;</span>
        </div>
        <div class="form-grid">
          <div class="form-group">
            <label>模板名称</label>
            <input v-model="form.name" placeholder="请输入模板名称" />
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
          <label style="font-weight:600;font-size:13px;color:var(--text)">表单字段</label>
          <div v-for="(field, idx) in form.fields" :key="idx" style="display:flex;gap:8px;align-items:center;margin-top:8px">
            <input v-model="field.label" placeholder="字段名称" style="flex:1" />
            <select v-model="field.type" style="width:120px">
              <option value="TEXT">文本</option>
              <option value="NUMBER">数字</option>
              <option value="DATE">日期</option>
              <option value="SELECT">下拉</option>
              <option value="TEXTAREA">多行文本</option>
            </select>
            <label style="display:flex;align-items:center;gap:4px;font-size:12px;white-space:nowrap">
              <input type="checkbox" v-model="field.required" /> 必填
            </label>
            <button class="btn btn-sm btn-red" @click="removeField(idx)" :disabled="form.fields.length <= 1">移除</button>
          </div>
          <button class="btn btn-sm" style="margin-top:8px" @click="addField">+ 添加字段</button>
        </div>
        <div class="modal-footer">
          <button class="btn" @click="modalVisible = false">取消</button>
          <button class="btn btn-primary" @click="handleSave" :disabled="saving">
            {{ saving ? '保存中...' : '确认' }}
          </button>
        </div>
      </div>
    </div>

    <!-- 查看详情弹窗 -->
    <div v-if="detailVisible" class="modal-overlay" @click.self="detailVisible = false">
      <div class="modal-panel" style="max-width:520px">
        <div class="modal-title">
          模板详情
          <span style="cursor:pointer;font-size:18px" @click="detailVisible = false">&times;</span>
        </div>
        <template v-if="detailItem">
          <div class="descriptions">
            <div class="desc-item"><div class="desc-label">模板名称</div><div class="desc-value">{{ detailItem.name }}</div></div>
            <div class="desc-item"><div class="desc-label">业务类型</div><div class="desc-value">{{ bizTypeText[detailItem.bizType] || detailItem.bizType }}</div></div>
            <div class="desc-item"><div class="desc-label">字段数量</div><div class="desc-value">{{ detailItem.fieldCount }}</div></div>
            <div class="desc-item"><div class="desc-label">最后修改</div><div class="desc-value">{{ detailItem.updateTime }}</div></div>
          </div>
          <div style="margin-top:16px">
            <label style="font-weight:600;font-size:13px;color:var(--text)">字段列表</label>
            <table style="margin-top:8px">
              <thead>
                <tr>
                  <th>字段名称</th>
                  <th style="width:100px">类型</th>
                  <th style="width:70px">必填</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="(f, idx) in detailItem.fields" :key="idx">
                  <td>{{ f.label }}</td>
                  <td>{{ fieldTypeText[f.type] || f.type }}</td>
                  <td>{{ f.required ? '是' : '否' }}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </template>
        <div class="modal-footer">
          <button class="btn" @click="detailVisible = false">关闭</button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted } from 'vue'
import { toast } from '@/utils/toast'
import { getFormTemplates, createFormTemplate, updateFormTemplate } from '@/api/approval-chain'

interface Field {
  label: string
  type: string
  required: boolean
}

interface TemplateItem {
  id: number
  name: string
  bizType: string
  fieldCount: number
  fields: Field[]
  updateTime: string
}

const loading = ref(false)
const modalVisible = ref(false)
const detailVisible = ref(false)
const saving = ref(false)
const isEdit = ref(false)
const editId = ref<number | null>(null)
const currentPage = ref(1)
const pageSize = 10
const detailItem = ref<TemplateItem | null>(null)

const bizTypeText: Record<string, string> = {
  LEAVE: '请假', EXPENSE: '报销', OVERTIME: '加班', HC: 'HC流转', TRIP: '出差',
}
const fieldTypeText: Record<string, string> = {
  TEXT: '文本', NUMBER: '数字', DATE: '日期', SELECT: '下拉', TEXTAREA: '多行文本',
}

const list = ref<TemplateItem[]>([])

const totalPages = computed(() => Math.ceil(list.value.length / pageSize))
const paginatedData = computed(() => {
  const start = (currentPage.value - 1) * pageSize
  return list.value.slice(start, start + pageSize)
})

const form = reactive<{ name: string; bizType: string; fields: Field[] }>({
  name: '',
  bizType: '',
  fields: [{ label: '', type: 'TEXT', required: false }],
})

function addField() {
  form.fields.push({ label: '', type: 'TEXT', required: false })
}

function removeField(idx: number) {
  if (form.fields.length > 1) form.fields.splice(idx, 1)
}

function openCreate() {
  isEdit.value = false
  editId.value = null
  form.name = ''
  form.bizType = ''
  form.fields = [{ label: '', type: 'TEXT', required: false }]
  modalVisible.value = true
}

function openEdit(item: TemplateItem) {
  isEdit.value = true
  editId.value = item.id
  form.name = item.name
  form.bizType = item.bizType
  form.fields = item.fields.map(f => ({ ...f }))
  modalVisible.value = true
}

function viewDetail(item: TemplateItem) {
  detailItem.value = item
  detailVisible.value = true
}

async function handleSave() {
  if (!form.name.trim()) { toast.error('请输入模板名称'); return }
  if (!form.bizType) { toast.error('请选择业务类型'); return }
  if (form.fields.some(f => !f.label.trim())) { toast.error('字段名称不能为空'); return }
  saving.value = true
  try {
    const payload = { name: form.name, bizType: form.bizType, fields: form.fields }
    if (isEdit.value && editId.value) {
      await updateFormTemplate(editId.value, payload)
      const idx = list.value.findIndex(i => i.id === editId.value)
      if (idx !== -1) {
        list.value[idx].name = form.name
        list.value[idx].bizType = form.bizType
        list.value[idx].fields = form.fields.map(f => ({ ...f }))
        list.value[idx].fieldCount = form.fields.length
      }
      toast.success('更新成功')
    } else {
      await createFormTemplate(payload)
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

async function fetchList() {
  loading.value = true
  try {
    const data = await getFormTemplates()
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
</style>

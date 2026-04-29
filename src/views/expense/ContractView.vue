<template>
  <div class="page-container">
    <div class="card">
      <div class="card-title">合同管理</div>
      <div class="tabs">
        <div class="tab" :class="{ active: activeTab === 'templates' }" @click="activeTab = 'templates'">合同模板</div>
        <div class="tab" :class="{ active: activeTab === 'gensign' }" @click="activeTab = 'gensign'">生成/签署</div>
      </div>

      <!-- ─── Tab1 合同模板 ──────────────────────────────────────── -->
      <div v-if="activeTab === 'templates'">
        <div style="display:flex;justify-content:flex-end;margin-bottom:12px">
          <button class="btn btn-primary" @click="openTplAdd">+ 新建模板</button>
        </div>
        <div v-if="tplLoading" class="empty-state">加载中...</div>
        <table v-else>
          <thead>
            <tr>
              <th style="width:60px">ID</th>
              <th style="width:160px">模板名称</th>
              <th style="width:100px">类型</th>
              <th style="width:90px">有效天数</th>
              <th style="width:155px">创建时间</th>
              <th style="width:80px">操作</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="record in paginatedTemplates" :key="record.id">
              <td>{{ record.id }}</td>
              <td>{{ record.name }}</td>
              <td><span class="badge-blue">{{ record.type }}</span></td>
              <td>{{ record.validDays }}</td>
              <td>{{ record.createdAt }}</td>
              <td><a @click="openTplEdit(record)" style="cursor:pointer;color:var(--primary)">编辑</a></td>
            </tr>
            <tr v-if="!templates.length"><td colspan="6" class="empty-state">暂无数据</td></tr>
          </tbody>
        </table>
        <div v-if="templates.length" class="pagination">
          <span class="page-info">共 {{ templates.length }} 条</span>
          <button :disabled="tplPage <= 1" @click="tplPage--">&lt;</button>
          <button class="active">{{ tplPage }}</button>
          <button :disabled="tplPage >= tplTotalPages" @click="tplPage++">></button>
        </div>
      </div>

      <!-- ─── Tab2 生成/签署 ─────────────────────────────────────── -->
      <div v-if="activeTab === 'gensign'" class="grid-2col">
        <div class="card" style="margin-bottom:0">
          <div class="card-title">生成合同</div>
          <form @submit.prevent="handleGenerate">
            <div class="form-group">
              <label>模板ID</label>
              <input type="number" v-model.number="genForm.templateId" min="1" placeholder="请输入模板ID" />
            </div>
            <div class="form-group">
              <label>员工工号</label>
              <input v-model="genForm.empNo" placeholder="员工工号" />
            </div>
            <div class="form-group">
              <label>参数(JSON)</label>
              <textarea v-model="genForm.params" rows="4" placeholder='{"name": "张三", "position": "研发工程师"}'></textarea>
            </div>
            <button type="submit" class="btn btn-primary" :disabled="generating">
              {{ generating ? '生成中...' : '生成合同' }}
            </button>
          </form>
        </div>
        <div class="card" style="margin-bottom:0">
          <div class="card-title">签署合同</div>
          <form @submit.prevent="handleSign">
            <div class="form-group">
              <label>合同ID</label>
              <input type="number" v-model.number="signForm.contractId" min="1" placeholder="请输入合同ID" />
            </div>
            <div class="form-group">
              <label>签署人工号</label>
              <input v-model="signForm.signerId" placeholder="签署人工号" />
            </div>
            <button type="submit" class="btn btn-primary" :disabled="signing">
              {{ signing ? '签署中...' : '签署合同' }}
            </button>
          </form>
        </div>
      </div>
    </div>

    <!-- 新建/编辑模板弹窗 -->
    <div v-if="tplModalVisible" class="modal-overlay" @click.self="tplModalVisible = false">
      <div class="modal-panel">
        <div class="modal-title">
          {{ isTplEdit ? '编辑模板' : '新建模板' }}
          <span style="cursor:pointer;font-size:18px" @click="tplModalVisible = false">&times;</span>
        </div>
        <form @submit.prevent="handleTplSave">
          <div class="form-group">
            <label>模板名称 <span class="text-red">*</span></label>
            <input v-model="tplForm.name" placeholder="合同模板名称" required />
          </div>
          <div class="form-group">
            <label>合同类型 <span class="text-red">*</span></label>
            <select v-model="tplForm.type" required>
              <option value="" disabled>请选择类型</option>
              <option value="劳动合同">劳动合同</option>
              <option value="保密协议">保密协议</option>
              <option value="采购合同">采购合同</option>
              <option value="服务协议">服务协议</option>
            </select>
          </div>
          <div class="form-group">
            <label>有效天数 <span class="text-red">*</span></label>
            <input type="number" v-model.number="tplForm.validDays" min="1" placeholder="合同有效天数" required />
          </div>
          <div class="form-group">
            <label>模板内容 <span class="text-red">*</span></label>
            <textarea v-model="tplForm.content" rows="6" placeholder="合同正文，支持 {变量} 占位符" required></textarea>
          </div>
          <div class="modal-footer">
            <button type="button" class="btn" @click="tplModalVisible = false">取消</button>
            <button type="submit" class="btn btn-primary" :disabled="tplSaving">
              {{ tplSaving ? '保存中...' : '保存' }}
            </button>
          </div>
        </form>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted } from 'vue'
import { toast } from '@/utils/toast'
import { listContractTemplates, createContractTemplate, updateContractTemplate, generateContract, signContract } from '@/api/expense'

const activeTab = ref('templates')

// ─── 合同模板 ────────────────────────────────────────────────────────────────
const tplLoading = ref(false)
const tplSaving = ref(false)
const tplModalVisible = ref(false)
const isTplEdit = ref(false)
const templates = ref<any[]>([])
const tplPage = ref(1)
const tplPageSize = 10
const tplForm = reactive({ id: 0, name: '', type: '' as string, content: '', validDays: 365 })

const tplTotalPages = computed(() => Math.ceil(templates.value.length / tplPageSize))
const paginatedTemplates = computed(() => {
  const start = (tplPage.value - 1) * tplPageSize
  return templates.value.slice(start, start + tplPageSize)
})

async function fetchTemplates() {
  tplLoading.value = true
  try {
    const res = await listContractTemplates({ page: 1, size: 20 })
    templates.value = (res as any)?.records ?? []
  } catch (e: any) { toast.error(`加载失败: ${e?.message || e}`) }
  finally { tplLoading.value = false }
}
function openTplAdd() { isTplEdit.value = false; Object.assign(tplForm, { id: 0, name: '', type: '', content: '', validDays: 365 }); tplModalVisible.value = true }
function openTplEdit(record: any) { isTplEdit.value = true; Object.assign(tplForm, record); tplModalVisible.value = true }
async function handleTplSave() {
  if (!tplForm.name || !tplForm.type || !tplForm.content) {
    toast.error('请填写所有必填项')
    return
  }
  tplSaving.value = true
  try {
    if (isTplEdit.value) {
      await updateContractTemplate(tplForm.id, tplForm)
    } else {
      await createContractTemplate(tplForm)
    }
    toast.success(isTplEdit.value ? '模板更新成功' : '模板创建成功')
    tplModalVisible.value = false
    fetchTemplates()
  } catch {
    toast.error('操作失败，请重试')
  } finally { tplSaving.value = false }
}

// ─── 生成/签署 ───────────────────────────────────────────────────────────────
const generating = ref(false)
const signing = ref(false)
const genForm = reactive({ templateId: null as number | null, empNo: '', params: '' })
const signForm = reactive({ contractId: null as number | null, signerId: '' })

async function handleGenerate() {
  if (!genForm.templateId) { toast.warning('请输入模板ID'); return }
  if (!genForm.empNo) { toast.warning('请输入员工工号'); return }
  generating.value = true
  let parsedParams: any = {}
  try { parsedParams = genForm.params ? JSON.parse(genForm.params) : {} } catch { toast.error('参数JSON格式错误'); generating.value = false; return }
  try {
    await generateContract({ templateId: genForm.templateId, empNo: genForm.empNo, params: parsedParams })
    toast.success('合同生成成功')
    Object.assign(genForm, { templateId: null, empNo: '', params: '' })
  } catch {
    toast.error('合同生成失败，请重试')
  } finally { generating.value = false }
}
async function handleSign() {
  if (!signForm.contractId) { toast.warning('请输入合同ID'); return }
  if (!signForm.signerId) { toast.warning('请输入签署人工号'); return }
  signing.value = true
  try {
    await signContract({ contractId: signForm.contractId, signerId: signForm.signerId })
    toast.success('合同签署成功')
    Object.assign(signForm, { contractId: null, signerId: '' })
  } catch {
    toast.error('合同签署失败，请重试')
  } finally { signing.value = false }
}

onMounted(fetchTemplates)
</script>

<style scoped>
.page-container { padding: 0; }
.grid-2col { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; }
</style>

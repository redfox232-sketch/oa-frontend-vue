<template>
  <div class="page-container">
    <div class="card search-card">
      <form class="form-inline" @submit.prevent="fetchList">
        <div class="form-group">
          <label>姓名/工号</label>
          <input type="text" v-model="searchForm.keyword" placeholder="姓名或工号" style="width: 180px" />
        </div>
        <div class="form-group">
          <label>状态</label>
          <select v-model="searchForm.status" style="width: 140px">
            <option :value="undefined" disabled selected>入职状态</option>
            <option value="PENDING">待入职</option>
            <option value="ONBOARDING">入职中</option>
            <option value="DONE">已完成</option>
          </select>
        </div>
        <div class="form-group">
          <label>入职日期（起）</label>
          <input type="date" v-model="searchForm.dateFrom" />
        </div>
        <div class="form-group">
          <label>入职日期（止）</label>
          <input type="date" v-model="searchForm.dateTo" />
        </div>
        <div class="form-group">
          <div style="display:flex;gap:8px">
            <button class="btn btn-primary" type="button" @click="fetchList">查询</button>
            <button class="btn" type="button" @click="resetSearch">重置</button>
          </div>
        </div>
      </form>
    </div>

    <div class="card" style="margin-top: 16px">
      <div class="card-header">
        <span class="card-title">入职管理</span>
        <button class="btn btn-primary" @click="openAdd">新建入职</button>
      </div>

      <div v-if="loading" class="loading-text">加载中...</div>
      <table v-else class="data-table">
        <thead>
          <tr>
            <th v-for="col in columns" :key="col.key" :style="col.width ? { width: col.width + 'px' } : {}">{{ col.title }}</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="record in tableData" :key="record.id">
            <td>{{ record.name }}</td>
            <td>{{ record.hireDate }}</td>
            <td>{{ record.deptName }}</td>
            <td>{{ record.position }}</td>
            <td>
              <span :class="'badge-' + statusBadgeClass[record.status]">{{ statusText[record.status] }}</span>
            </td>
            <td>
              <div class="progress-bar" style="width:100px">
                <div class="progress-bar-fill" :style="{ width: record.checklistPct + '%' }"></div>
              </div>
              <span style="font-size:12px;color:#666;margin-left:4px">{{ record.checklistPct }}%</span>
            </td>
            <td>{{ record.hrName }}</td>
            <td>
              <div style="display:flex;gap:8px;align-items:center">
                <a @click="openDetail(record)">查看</a>
                <a @click="openChecklist(record)">办理</a>
              </div>
            </td>
          </tr>
          <tr v-if="tableData.length === 0">
            <td :colspan="columns.length" style="text-align:center;color:#999;padding:32px">暂无数据</td>
          </tr>
        </tbody>
      </table>
    </div>

    <!-- 入职详情弹窗 -->
    <div v-if="detailVisible" class="modal-overlay" @click.self="detailVisible = false">
      <div class="modal-panel" style="width:560px">
        <div class="modal-header">
          <span>入职详情 - {{ detailRecord?.name }}</span>
          <button class="btn-close" @click="detailVisible = false">&times;</button>
        </div>
        <div class="modal-body" v-if="detailRecord">
          <table class="descriptions" style="margin-bottom:16px">
            <tr><th>姓名</th><td>{{ detailRecord.name }}</td><th>状态</th><td><span :class="'badge-' + statusBadgeClass[detailRecord.status]">{{ statusText[detailRecord.status] }}</span></td></tr>
            <tr><th>计划入职</th><td>{{ detailRecord.hireDate }}</td><th>部门</th><td>{{ detailRecord.deptName }}</td></tr>
            <tr><th>职位</th><td colspan="3">{{ detailRecord.position }}</td></tr>
            <tr><th>负责HR</th><td>{{ detailRecord.hrName }}</td><th>办理进度</th><td>{{ detailRecord.checklistPct }}%</td></tr>
          </table>

          <div class="progress-bar" style="margin-bottom:16px">
            <div class="progress-bar-fill" :style="{ width: detailRecord.checklistPct + '%' }"></div>
          </div>

          <div class="steps-vertical">
            <div class="step-item" :class="detailRecord.checklistPct >= 25 ? 'step-finish' : 'step-wait'">
              <div class="step-dot"></div>
              <div class="step-content">
                <div class="step-title">签署劳动合同</div>
                <div class="step-desc">HR准备合同，员工签字</div>
              </div>
            </div>
            <div class="step-item" :class="detailRecord.checklistPct >= 50 ? 'step-finish' : detailRecord.checklistPct >= 25 ? 'step-process' : 'step-wait'">
              <div class="step-dot"></div>
              <div class="step-content">
                <div class="step-title">账号开通</div>
                <div class="step-desc">IT开通系统账号及邮箱</div>
              </div>
            </div>
            <div class="step-item" :class="detailRecord.checklistPct >= 75 ? 'step-finish' : detailRecord.checklistPct >= 50 ? 'step-process' : 'step-wait'">
              <div class="step-dot"></div>
              <div class="step-content">
                <div class="step-title">设备领用</div>
                <div class="step-desc">领取电脑及办公设备</div>
              </div>
            </div>
            <div class="step-item" :class="detailRecord.checklistPct >= 100 ? 'step-finish' : detailRecord.checklistPct >= 75 ? 'step-process' : 'step-wait'">
              <div class="step-dot"></div>
              <div class="step-content">
                <div class="step-title">入职培训</div>
                <div class="step-desc">参加公司文化及制度培训</div>
              </div>
            </div>
            <div class="step-item" :class="detailRecord.checklistPct >= 100 ? 'step-finish' : 'step-wait'">
              <div class="step-dot"></div>
              <div class="step-content">
                <div class="step-title">完成入职</div>
                <div class="step-desc">所有手续办理完成</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- 入职办理弹窗 -->
    <div v-if="checklistVisible" class="modal-overlay" @click.self="checklistVisible = false">
      <div class="modal-panel" style="width:600px">
        <div class="modal-header">
          <span>入职办理 - {{ currentRecord?.name }}</span>
          <button class="btn-close" @click="checklistVisible = false">&times;</button>
        </div>
        <div class="modal-body">
          <div class="steps-vertical">
            <div v-for="(step, i) in onboardingSteps" :key="i"
              class="step-item"
              :class="'step-' + step.status">
              <div class="step-dot"></div>
              <div class="step-content">
                <div class="step-title">{{ step.title }}</div>
                <div class="step-desc">{{ step.desc }}</div>
              </div>
            </div>
          </div>
          <div style="margin-top: 16px; text-align: right">
            <button class="btn btn-primary" @click="nextStep" :disabled="currentStep >= onboardingSteps.length - 1">
              完成当前步骤
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- 新建入职弹窗 -->
    <div v-if="addVisible" class="modal-overlay" @click.self="addVisible = false">
      <div class="modal-panel" style="width:520px">
        <div class="modal-header">
          <span>新建入职</span>
          <button class="btn-close" @click="addVisible = false">&times;</button>
        </div>
        <div class="modal-body">
          <form @submit.prevent="handleSave">
            <div class="form-group">
              <label>姓名 <span class="required">*</span></label>
              <input type="text" v-model="form.name" />
            </div>
            <div class="form-group">
              <label>计划入职日期 <span class="required">*</span></label>
              <input type="date" v-model="form.hireDate" />
            </div>
            <div class="form-group">
              <label>部门</label>
              <select v-model="form.deptId">
                <option :value="undefined" disabled>请选择</option>
                <option :value="1">技术部</option>
                <option :value="2">产品部</option>
                <option :value="3">运营部</option>
              </select>
            </div>
            <div class="form-group">
              <label>职位</label>
              <input type="text" v-model="form.position" />
            </div>
            <div class="form-group">
              <label>联系邮箱</label>
              <input type="text" v-model="form.email" />
            </div>
          </form>
        </div>
        <div class="modal-footer">
          <button class="btn" @click="addVisible = false">取消</button>
          <button class="btn btn-primary" @click="handleSave" :disabled="saving">
            {{ saving ? '提交中...' : '确定' }}
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue'
import { toast } from '@/utils/toast'
import { getOnboardingList } from '@/api/hr'

const loading = ref(false)
const saving = ref(false)
const addVisible = ref(false)
const checklistVisible = ref(false)
const detailVisible = ref(false)
const detailRecord = ref<any>(null)
const currentRecord = ref<any>(null)
const currentStep = ref(0)

const searchForm = reactive({ keyword: '', status: undefined as undefined | string, dateFrom: '', dateTo: '' })
const form = reactive({ name: '', hireDate: '' as string, deptId: undefined as undefined | number, position: '', email: '' })

const statusBadgeClass: Record<string, string> = { PENDING: 'blue', ONBOARDING: 'gold', DONE: 'green' }
const statusText: Record<string, string> = { PENDING: '待入职', ONBOARDING: '入职中', DONE: '已完成' }

const onboardingSteps = ref([
  { title: '签署劳动合同', desc: 'HR准备合同，员工签字', status: 'finish' },
  { title: '账号开通', desc: 'IT开通系统账号及邮箱', status: 'process' },
  { title: '设备领用', desc: '领取电脑及办公设备', status: 'wait' },
  { title: '入职培训', desc: '参加公司文化及制度培训', status: 'wait' },
  { title: '完成入职', desc: '所有手续办理完成', status: 'wait' },
])

const columns = [
  { title: '姓名', dataIndex: 'name', key: 'name', width: 100 },
  { title: '计划入职日期', dataIndex: 'hireDate', key: 'hireDate', width: 130 },
  { title: '部门', dataIndex: 'deptName', key: 'deptName' },
  { title: '职位', dataIndex: 'position', key: 'position' },
  { title: '状态', key: 'status', width: 90 },
  { title: '办理进度', key: 'checklist', width: 140 },
  { title: '负责HR', dataIndex: 'hrName', key: 'hrName', width: 100 },
  { title: '操作', key: 'action', width: 120 },
]

const tableData = ref<any[]>([])

async function fetchList() {
  loading.value = true
  try {
    const res = await getOnboardingList({
      status: searchForm.status ?? undefined,
      page: 1,
      size: 20,
    })
    if (res && (res as any).records) {
      tableData.value = (res as any).records.map((e: any) => ({
        id: e.id,
        name: e.candidateName ?? e.name ?? '',
        hireDate: e.expectedJoinDate ?? e.hireDate ?? '',
        deptName: e.deptName ?? '',
        position: e.position ?? e.jobTitle ?? '',
        status: e.status ?? 'PENDING',
        checklistPct: e.checklistPct ?? 0,
        hrName: e.hrName ?? '',
      }))
    }
  } catch (e: any) {
      toast.error(`加载失败: ${e?.message || e}`)
  } finally {
    loading.value = false
  }
}
function resetSearch() { Object.assign(searchForm, { keyword: '', status: undefined, dateFrom: '', dateTo: '' }) }
function openAdd() { addVisible.value = true }
function openDetail(record: any) { detailRecord.value = record; detailVisible.value = true }
function openChecklist(record: any) { currentRecord.value = record; currentStep.value = 1; checklistVisible.value = true }
function nextStep() {
  if (currentStep.value < onboardingSteps.value.length - 1) {
    onboardingSteps.value[currentStep.value].status = 'finish'
    currentStep.value++
    onboardingSteps.value[currentStep.value].status = 'process'
    toast.success('步骤完成')
  }
}
async function handleSave() {
  // 手动表单验证
  if (!form.name) { toast.warning('请输入姓名'); return }
  if (!form.hireDate) { toast.warning('请选择入职日期'); return }

  saving.value = true
  setTimeout(() => {
    saving.value = false
    addVisible.value = false
    toast.success('入职申请已创建')
  }, 800)
}

onMounted(fetchList)
</script>

<style scoped>
.page-container {
  padding: 0;
}

.form-inline {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  align-items: flex-end;
}

.progress-bar {
  height: 8px;
  background: #f0f0f0;
  border-radius: 4px;
  overflow: hidden;
  display: inline-block;
  width: 100%;
}

.progress-bar-fill {
  height: 100%;
  background: #1677ff;
  border-radius: 4px;
  transition: width 0.3s;
}

.steps-vertical {
  display: flex;
  flex-direction: column;
  gap: 0;
}

.step-item {
  display: flex;
  gap: 12px;
  padding: 12px 0;
  position: relative;
}

.step-item:not(:last-child)::before {
  content: '';
  position: absolute;
  left: 7px;
  top: 32px;
  bottom: 0;
  width: 2px;
  background: #e8e8e8;
}

.step-dot {
  width: 16px;
  height: 16px;
  border-radius: 50%;
  border: 2px solid #d9d9d9;
  background: #fff;
  flex-shrink: 0;
  margin-top: 2px;
}

.step-finish .step-dot {
  background: #52c41a;
  border-color: #52c41a;
}

.step-finish:not(:last-child)::before {
  background: #52c41a;
}

.step-process .step-dot {
  border-color: #1677ff;
  background: #1677ff;
}

.step-wait .step-dot {
  border-color: #d9d9d9;
  background: #fff;
}

.step-content {
  flex: 1;
}

.step-title {
  font-weight: 600;
  font-size: 14px;
  color: #333;
}

.step-desc {
  font-size: 12px;
  color: #999;
  margin-top: 2px;
}
</style>

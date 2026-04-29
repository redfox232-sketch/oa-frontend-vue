<template>
  <div class="page-container">
    <div class="card search-card">
      <form class="form-inline" @submit.prevent="fetchList">
        <div class="form-group">
          <label>姓名</label>
          <input type="text" v-model="searchForm.name" placeholder="请输入姓名" />
        </div>
        <div class="form-group">
          <label>部门</label>
          <select v-model="searchForm.deptId" style="width: 160px">
            <option :value="undefined" disabled selected>选择部门</option>
            <option v-for="d in depts" :key="d.id" :value="d.id">{{ d.name }}</option>
          </select>
        </div>
        <div class="form-group">
          <label>状态</label>
          <select v-model="searchForm.status" style="width: 120px">
            <option :value="undefined" disabled selected>在职状态</option>
            <option value="ACTIVE">在职</option>
            <option value="RESIGNED">离职</option>
            <option value="PROBATION">试用期</option>
          </select>
        </div>
        <div class="form-group">
          <div style="display:flex;gap:8px">
            <button class="btn btn-primary" type="button" @click="fetchList">查询</button>
            <button class="btn" type="button" @click="resetSearch">重置</button>
          </div>
        </div>
      </form>
    </div>

    <div class="card table-card" style="margin-top: 16px">
      <div class="card-header">
        <span class="card-title">员工档案</span>
        <div style="display:flex;gap:8px">
          <button class="btn btn-primary" @click="openAdd">新增员工</button>
          <button class="btn">导出</button>
        </div>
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
            <td>{{ record.empNo }}</td>
            <td>{{ record.flowerName }}</td>
            <td>{{ record.deptName }}</td>
            <td>{{ record.positionCode }}</td>
            <td>{{ record.sequenceType }}</td>
            <td>{{ record.entryDate }}</td>
            <td>{{ record.phoneMasked }}</td>
            <td>
              <span :class="'badge-' + statusBadgeClass[employeeStatusLabel(record.status)]">
                {{ statusText[employeeStatusLabel(record.status)] }}
              </span>
            </td>
            <td>
              <div style="display:flex;gap:8px;align-items:center">
                <a @click="openDetail(record)">查看</a>
                <a @click="openEdit(record)">编辑</a>
                <a v-if="record.status === 0" style="color: #ff4d4f"
                  @click="confirmResign(record)">离职</a>
              </div>
            </td>
          </tr>
          <tr v-if="tableData.length === 0">
            <td :colspan="columns.length" style="text-align:center;color:#999;padding:32px">暂无数据</td>
          </tr>
        </tbody>
      </table>
      <div class="pagination-bar">
        <span>共 {{ pagination.total }} 条</span>
        <div style="display:flex;gap:4px;align-items:center">
          <button class="btn btn-sm" :disabled="pagination.current <= 1" @click="gotoPage(pagination.current - 1)">上一页</button>
          <span style="padding:0 8px">{{ pagination.current }} / {{ totalPages }}</span>
          <button class="btn btn-sm" :disabled="pagination.current >= totalPages" @click="gotoPage(pagination.current + 1)">下一页</button>
        </div>
      </div>
    </div>

    <!-- 新增/编辑弹窗 -->
    <div v-if="modalVisible" class="modal-overlay" @click.self="modalVisible = false">
      <div class="modal-panel" style="width:680px">
        <div class="modal-header">
          <span>{{ isEdit ? '编辑员工' : '新增员工' }}</span>
          <button class="btn-close" @click="modalVisible = false">&times;</button>
        </div>
        <div class="modal-body">
          <form @submit.prevent="handleSave">
            <div class="form-grid-2">
              <div class="form-group">
                <label>姓名</label>
                <input type="text" v-model="form.name" />
              </div>
              <div class="form-group">
                <label>花名</label>
                <input type="text" v-model="form.flowerName" />
              </div>
              <div class="form-group">
                <label>工号 <span class="required">*</span></label>
                <input type="text" v-model="form.employeeNo" />
              </div>
              <div class="form-group">
                <label>部门 <span class="required">*</span></label>
                <select v-model="form.deptId">
                  <option :value="undefined" disabled>请选择</option>
                  <option v-for="d in depts" :key="d.id" :value="d.id">{{ d.name }}</option>
                </select>
              </div>
              <div class="form-group">
                <label>职位</label>
                <input type="text" v-model="form.position" />
              </div>
              <div class="form-group">
                <label>入职日期</label>
                <input type="date" v-model="form.hireDate" />
              </div>
              <div class="form-group">
                <label>手机号</label>
                <input type="text" v-model="form.phone" />
              </div>
              <div class="form-group">
                <label>邮箱</label>
                <input type="text" v-model="form.email" />
              </div>
            </div>
          </form>
        </div>
        <div class="modal-footer">
          <button class="btn" @click="modalVisible = false">取消</button>
          <button class="btn btn-primary" @click="handleSave" :disabled="saving">
            {{ saving ? '保存中...' : '确定' }}
          </button>
        </div>
      </div>
    </div>

    <!-- 员工详情侧栏 -->
    <div v-if="detailVisible" class="drawer-overlay" @click.self="detailVisible = false">
      <div class="drawer-panel">
        <div class="drawer-header">
          <span>员工档案详情</span>
          <button class="btn-close" @click="detailVisible = false">&times;</button>
        </div>
        <div class="drawer-body" v-if="detailRecord">
          <div style="text-align:center;margin-bottom:24px">
            <div class="avatar-circle" style="width:72px;height:72px;font-size:28px;margin:0 auto">
              {{ detailRecord.flowerName?.charAt(0) }}
            </div>
            <div style="font-size:18px;font-weight:700;margin-top:8px">{{ detailRecord.flowerName }}</div>
            <div style="color:#999">{{ detailRecord.empNo }} · {{ detailRecord.positionCode }}</div>
            <span :class="'badge-' + statusBadgeClass[employeeStatusLabel(detailRecord.status)]" style="margin-top:8px;display:inline-block">
              {{ statusText[employeeStatusLabel(detailRecord.status)] }}
            </span>
          </div>
          <table class="descriptions">
            <tr><th>工号</th><td>{{ detailRecord.empNo }}</td></tr>
            <tr><th>部门</th><td>{{ detailRecord.deptName }}</td></tr>
            <tr><th>岗位码</th><td>{{ detailRecord.positionCode }}</td></tr>
            <tr><th>序列</th><td>{{ detailRecord.sequenceType }}</td></tr>
            <tr><th>入职日期</th><td>{{ detailRecord.entryDate }}</td></tr>
            <tr><th>手机号</th><td>{{ detailRecord.phoneMasked }}</td></tr>
          </table>
          <div class="divider-line">工龄</div>
          <div class="kpi">
            <span class="kpi-value">{{ calcTenure(detailRecord.entryDate) }}</span>
            <span class="kpi-suffix">天</span>
          </div>
          <div class="divider-line">操作</div>
          <div style="display:flex;gap:8px">
            <button class="btn btn-primary" @click="openEdit(detailRecord); detailVisible=false">编辑信息</button>
            <button class="btn btn-red" v-if="detailRecord.status === 0" @click="detailVisible=false">发起离职</button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted } from 'vue'
import { toast } from '@/utils/toast'
import { getEmployeePage, updateEmployee, offboardEmployee } from '@/api/hr'
import type { HrEmployee } from '@/api/hr'

const loading = ref(false)
const saving = ref(false)
const modalVisible = ref(false)
const detailVisible = ref(false)
const detailRecord = ref<any>(null)
const isEdit = ref(false)

const searchForm = reactive({ name: '', deptId: undefined, status: undefined })

const depts = ref([
  { id: 1, name: '技术部' }, { id: 2, name: '产品部' }, { id: 3, name: '运营部' },
  { id: 4, name: '财务部' }, { id: 5, name: '人力资源部' }, { id: 6, name: '市场部' },
])

// 将后端 0/1 状态映射到 UI 字符串
const statusText: Record<string, string> = { ACTIVE: '在职', RESIGNED: '已离职', PROBATION: '试用期' }
const statusBadgeClass: Record<string, string> = { ACTIVE: 'green', RESIGNED: 'default', PROBATION: 'gold' }

const pagination = reactive({ current: 1, pageSize: 10, total: 0 })
const totalPages = computed(() => Math.max(1, Math.ceil(pagination.total / pagination.pageSize)))

const columns = [
  { title: '工号', dataIndex: 'empNo', key: 'empNo', width: 100 },
  { title: '花名', dataIndex: 'flowerName', key: 'flowerName', width: 100 },
  { title: '部门', dataIndex: 'deptName', key: 'deptName' },
  { title: '岗位码', dataIndex: 'positionCode', key: 'positionCode', width: 120 },
  { title: '序列', dataIndex: 'sequenceType', key: 'sequenceType', width: 70 },
  { title: '入职日期', dataIndex: 'entryDate', key: 'entryDate', width: 120 },
  { title: '手机', dataIndex: 'phoneMasked', key: 'phoneMasked', width: 130 },
  { title: '状态', key: 'status', width: 90 },
  { title: '操作', key: 'action', width: 160 },
]

const tableData = ref<HrEmployee[]>([])

const form = reactive<any>({ flowerName: '', empNo: '', deptId: undefined, positionCode: '', sequenceType: 'Y', entryDate: null })

async function fetchList() {
  loading.value = true
  try {
    const res = await getEmployeePage({
      page: pagination.current,
      size: pagination.pageSize,
      deptId: searchForm.deptId,
      keyword: searchForm.name || undefined,
      status: searchForm.status === 'ACTIVE' ? 0 : searchForm.status === 'RESIGNED' ? 1 : undefined,
    })
    tableData.value = res.records
    pagination.total = res.total
  } catch (e: any) {
      toast.error(`加载失败: ${e?.message || e}`)
  } finally {
    loading.value = false
  }
}

function employeeStatusLabel(s: number): string {
  return s === 0 ? 'ACTIVE' : 'RESIGNED'
}

function resetSearch() { Object.assign(searchForm, { name: '', deptId: undefined, status: undefined }); fetchList() }
function gotoPage(page: number) { pagination.current = page; fetchList() }
function openAdd() { isEdit.value = false; Object.assign(form, { flowerName: '', empNo: '', deptId: undefined, positionCode: '', sequenceType: 'Y', entryDate: null }); modalVisible.value = true }
function openEdit(record: any) { isEdit.value = true; Object.assign(form, { ...record }); modalVisible.value = true }
function openDetail(record: any) { detailRecord.value = record; detailVisible.value = true }
function calcTenure(entryDate: string) { return Math.floor((Date.now() - new Date(entryDate).getTime()) / 86400000) }

function confirmResign(record: any) {
  if (confirm(`确定要离职该员工 ${record.flowerName}？`)) {
    resign(record)
  }
}

async function resign(record: any) {
  try {
    await offboardEmployee(record.id, new Date().toISOString().slice(0, 10))
    toast.success(`已办理 ${record.flowerName} 的离职手续`)
    fetchList()
  } catch {
    toast.error('离职操作失败')
  }
}

async function handleSave() {
  // 手动表单验证
  if (!form.empNo) { toast.warning('请输入工号'); return }
  if (!form.deptId) { toast.warning('请选择部门'); return }

  saving.value = true
  try {
    if (isEdit.value && detailRecord.value?.id) {
      await updateEmployee(detailRecord.value.id, form)
      toast.success('修改成功')
    } else {
      // 新增由系统管理员在后端处理，前端仅提示
      toast.info('新增员工请联系系统管理员开通账号')
    }
    modalVisible.value = false
    fetchList()
  } catch {
    toast.error('操作失败')
  } finally {
    saving.value = false
  }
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

.form-grid-2 {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 16px;
}

.pagination-bar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 12px 0;
  font-size: 13px;
  color: #666;
}

.btn-sm {
  padding: 2px 10px;
  font-size: 12px;
}

.divider-line {
  border-bottom: 1px solid #e8e8e8;
  text-align: center;
  margin: 16px 0;
  line-height: 0;
  font-size: 13px;
  color: #999;
}

.divider-line::after {
  content: attr(data-text);
}

.kpi {
  padding: 8px 0;
}

.kpi-value {
  font-size: 28px;
  font-weight: 700;
  color: #1677ff;
}

.kpi-suffix {
  font-size: 14px;
  color: #666;
  margin-left: 4px;
}

.avatar-circle {
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 50%;
  background: #1677ff;
  color: #fff;
  font-weight: 600;
}

.drawer-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0,0,0,0.3);
  z-index: 1000;
  display: flex;
  justify-content: flex-end;
}

.drawer-panel {
  width: 480px;
  background: #fff;
  height: 100%;
  box-shadow: -4px 0 12px rgba(0,0,0,0.1);
  display: flex;
  flex-direction: column;
}

.drawer-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 16px 24px;
  border-bottom: 1px solid #e8e8e8;
  font-size: 16px;
  font-weight: 600;
}

.drawer-body {
  padding: 24px;
  flex: 1;
  overflow-y: auto;
}
</style>

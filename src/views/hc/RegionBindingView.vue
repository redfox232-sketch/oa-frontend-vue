<template>
  <div class="page-container">
    <!-- 我的区域 -->
    <div class="card" style="margin-bottom: 12px">
      <div class="card-title">Z区域绑定 — 我的区域</div>
      <div v-if="myRegionsLoading" class="empty-state">加载中...</div>
      <div v-else-if="myRegions.length === 0" class="empty-state">暂无绑定区域</div>
      <div v-else class="region-tags">
        <span v-for="r in myRegions" :key="r.regionCode" class="region-tag">
          {{ r.regionName }}（{{ r.regionCode }}）
          <span class="region-tag-close" @click="confirmUnbind(r)">&times;</span>
        </span>
      </div>
    </div>

    <!-- 搜索 & 操作 -->
    <div class="card">
      <div class="card-title" style="justify-content: space-between">
        <span>区域绑定列表</span>
        <div style="display: flex; gap: 8px">
          <input type="text" v-model="searchEmpNo" placeholder="搜索员工工号" style="width: 160px" @keyup.enter="fetchBindings" />
          <button class="btn btn-primary" @click="fetchBindings">查询</button>
          <button class="btn btn-primary" @click="openBindModal">+ 新增绑定</button>
        </div>
      </div>

      <div class="table-wrap">
        <div v-if="listLoading" class="table-loading">加载中...</div>
        <table v-else>
          <thead>
            <tr>
              <th style="width: 60px">序号</th>
              <th style="width: 100px">员工工号</th>
              <th style="width: 100px">员工姓名</th>
              <th style="width: 120px">区域代码</th>
              <th>区域名称</th>
              <th style="width: 100px">绑定状态</th>
              <th style="width: 155px">绑定时间</th>
              <th style="width: 100px">操作人</th>
              <th style="width: 90px">操作</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="(record, idx) in paginatedData" :key="record.id">
              <td>{{ (currentPage - 1) * pageSize + idx + 1 }}</td>
              <td>{{ record.empNo }}</td>
              <td>{{ record.empName }}</td>
              <td>{{ record.regionCode }}</td>
              <td>{{ record.regionName }}</td>
              <td>
                <span :class="record.active ? 'badge-green' : 'badge-gray'">{{ record.active ? '已绑定' : '已解绑' }}</span>
              </td>
              <td>{{ record.bindTime }}</td>
              <td>{{ record.operator }}</td>
              <td>
                <a v-if="record.active" @click="confirmUnbindByEmp(record)" style="color: var(--red); cursor: pointer">解绑</a>
                <span v-else style="color: #ccc">—</span>
              </td>
            </tr>
            <tr v-if="filteredData.length === 0">
              <td colspan="9" class="empty-state">暂无数据</td>
            </tr>
          </tbody>
        </table>
        <div v-if="filteredData.length > 0" class="pagination">
          <span class="page-info">共 {{ filteredData.length }} 条</span>
          <button :disabled="currentPage <= 1" @click="currentPage--">&lt;</button>
          <button class="active">{{ currentPage }}</button>
          <button :disabled="currentPage >= totalPages" @click="currentPage++">&gt;</button>
        </div>
      </div>
    </div>

    <!-- 绑定弹窗 -->
    <div v-if="bindVisible" class="modal-overlay" @click.self="bindVisible = false">
      <div class="modal-panel" style="max-width: 480px">
        <div class="modal-header">
          <span class="modal-title">新增区域绑定</span>
          <button class="modal-close" @click="bindVisible = false">&times;</button>
        </div>
        <div class="modal-body">
          <form @submit.prevent="handleBind">
            <div class="form-group">
              <label>员工工号 <span class="required">*</span></label>
              <input type="text" v-model="bindForm.empNo" placeholder="输入员工工号" />
            </div>
            <div class="form-group">
              <label>区域代码 <span class="required">*</span></label>
              <select v-model="bindForm.regionCode" style="width: 100%">
                <option value="">请选择区域</option>
                <option v-for="opt in regionOptions" :key="opt.code" :value="opt.code">{{ opt.name }}（{{ opt.code }}）</option>
              </select>
            </div>
            <div class="form-group">
              <label>备注</label>
              <input type="text" v-model="bindForm.remark" placeholder="可选备注" />
            </div>
          </form>
        </div>
        <div class="modal-footer">
          <button class="btn" @click="bindVisible = false">取消</button>
          <button class="btn btn-primary" @click="handleBind" :disabled="bindSaving">{{ bindSaving ? '绑定中...' : '确认绑定' }}</button>
        </div>
      </div>
    </div>

    <!-- 解绑确认弹窗 -->
    <div v-if="unbindVisible" class="modal-overlay" @click.self="unbindVisible = false">
      <div class="modal-panel" style="max-width: 420px">
        <div class="modal-header">
          <span class="modal-title">确认解绑</span>
          <button class="modal-close" @click="unbindVisible = false">&times;</button>
        </div>
        <div class="modal-body">
          <p>确认解绑员工 <strong>{{ unbindTarget?.empNo }}</strong> 的区域 <strong>{{ unbindTarget?.regionName }}</strong> ？</p>
          <p style="font-size: 12px; color: var(--text2)">解绑后该员工将无法访问该区域相关数据，如需恢复请重新绑定。</p>
        </div>
        <div class="modal-footer">
          <button class="btn" @click="unbindVisible = false">取消</button>
          <button class="btn btn-red" @click="handleUnbind" :disabled="unbindSaving">{{ unbindSaving ? '解绑中...' : '确认解绑' }}</button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted } from 'vue'
import { http } from '@/utils/request'
import { toast } from '@/utils/toast'

interface RegionInfo { regionCode: string; regionName: string }
interface BindingRecord {
  id: number; empNo: string; empName: string
  regionCode: string; regionName: string
  active: boolean; bindTime: string; operator: string
}

const myRegionsLoading = ref(false)
const listLoading = ref(false)
const bindSaving = ref(false)
const unbindSaving = ref(false)
const bindVisible = ref(false)
const unbindVisible = ref(false)
const searchEmpNo = ref('')
const currentPage = ref(1)
const pageSize = 10

const myRegions = ref<RegionInfo[]>([])
const bindingList = ref<BindingRecord[]>([])
const unbindTarget = ref<BindingRecord | null>(null)
const bindForm = reactive({ empNo: '', regionCode: '', remark: '' })

const regionOptions = [
  { code: 'Z-APAC', name: '亚太区' },
  { code: 'Z-EMEA', name: '欧洲中东非洲区' },
  { code: 'Z-NA', name: '北美区' },
  { code: 'Z-LATAM', name: '拉丁美洲区' },
  { code: 'Z-CN-EAST', name: '中国东区' },
  { code: 'Z-CN-SOUTH', name: '中国南区' },
]


const filteredData = computed(() => {
  if (!searchEmpNo.value) return bindingList.value
  return bindingList.value.filter(r => r.empNo.includes(searchEmpNo.value) || r.empName.includes(searchEmpNo.value))
})
const totalPages = computed(() => Math.max(1, Math.ceil(filteredData.value.length / pageSize)))
const paginatedData = computed(() => {
  const start = (currentPage.value - 1) * pageSize
  return filteredData.value.slice(start, start + pageSize)
})

async function fetchMyRegions() {
  myRegionsLoading.value = true
  try {
    const res = await http.get<RegionInfo[]>('/region-binding/my-regions') as any
    const list = Array.isArray(res) ? res : (res?.regionIds ?? res?.regions ?? res?.records ?? [])
    myRegions.value = Array.isArray(list) ? list : []
  } catch (e: any) {
    toast.error(`加载失败: ${e?.message || e}`)
  } finally { myRegionsLoading.value = false }
}

async function fetchBindings() {
  listLoading.value = true
  currentPage.value = 1
  try {
    const url = searchEmpNo.value ? `/region-binding/${searchEmpNo.value}` : '/region-binding/my-regions'
    const res = await http.get<BindingRecord[]>(url) as any
    const list = Array.isArray(res) ? res : (res?.records ?? res?.bindings ?? res?.regionIds ?? [])
    bindingList.value = Array.isArray(list) ? list : []
  } catch (e: any) { toast.error(`加载失败: ${e?.message || e}`) }
  finally { listLoading.value = false }
}

function openBindModal() {
  Object.assign(bindForm, { empNo: '', regionCode: '', remark: '' })
  bindVisible.value = true
}

async function handleBind() {
  if (!bindForm.empNo) { toast.error('请输入员工工号'); return }
  if (!bindForm.regionCode) { toast.error('请选择区域'); return }
  bindSaving.value = true
  try {
    await http.post('/region-binding/bind', { ...bindForm })
    toast.success('区域绑定成功')
    bindVisible.value = false
    fetchBindings()
    fetchMyRegions()
  } catch (e: any) {
    toast.error(`绑定失败: ${e?.message || e}`)
  } finally { bindSaving.value = false }
}

function confirmUnbind(region: RegionInfo) {
  unbindTarget.value = { id: 0, empNo: 'me', empName: '我', regionCode: region.regionCode, regionName: region.regionName, active: true, bindTime: '', operator: '' }
  unbindVisible.value = true
}

function confirmUnbindByEmp(record: BindingRecord) {
  unbindTarget.value = record
  unbindVisible.value = true
}

async function handleUnbind() {
  if (!unbindTarget.value) return
  unbindSaving.value = true
  try {
    await http.post(`/region-binding/unbind/${unbindTarget.value.empNo}`, { regionCode: unbindTarget.value.regionCode })
    toast.success('解绑成功')
    unbindVisible.value = false
    fetchBindings()
    fetchMyRegions()
  } catch (e: any) {
    toast.error(`解绑失败: ${e?.message || e}`)
  } finally { unbindSaving.value = false }
}

onMounted(() => {
  fetchMyRegions()
  fetchBindings()
})
</script>

<style scoped>
.page-container { padding: 0; }

.region-tags { display: flex; flex-wrap: wrap; gap: 8px; }
.region-tag {
  display: inline-flex; align-items: center; gap: 6px;
  padding: 4px 12px; border-radius: 4px;
  background: var(--primary-light, #e6f4ff); color: var(--primary, #1677ff);
  font-size: 13px; font-weight: 500;
}
.region-tag-close {
  cursor: pointer; font-size: 16px; line-height: 1;
  color: var(--primary, #1677ff); opacity: 0.6;
}
.region-tag-close:hover { opacity: 1; }

.table-wrap { overflow-x: auto; }
.table-loading { text-align: center; padding: 32px 0; color: #999; }
.empty-state { text-align: center; padding: 24px 0; color: #999; }
.required { color: #ff4d4f; }
</style>

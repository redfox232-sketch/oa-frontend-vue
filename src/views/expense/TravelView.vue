<template>
  <div class="page-container">
    <div class="card" style="margin-bottom:16px">
      <form class="filter-bar" @submit.prevent="fetchList">
        <div class="form-group">
          <label>状态</label>
          <select v-model="searchForm.status" style="width:140px">
            <option value="">全部</option>
            <option value="PENDING">PENDING</option>
            <option value="APPROVED">APPROVED</option>
            <option value="REJECTED">REJECTED</option>
          </select>
        </div>
        <div class="form-group" style="justify-content:flex-end">
          <div style="display:flex;gap:8px">
            <button type="submit" class="btn btn-primary">查询</button>
            <button type="button" class="btn" @click="resetSearch">重置</button>
          </div>
        </div>
      </form>
    </div>

    <div class="card">
      <div class="card-title" style="justify-content:space-between">
        差旅申请
        <button class="btn btn-primary" @click="openAdd">+ 新建申请</button>
      </div>
      <div v-if="loading" class="empty-state">加载中...</div>
      <table v-else>
        <thead>
          <tr>
            <th style="width:60px">ID</th>
            <th style="width:100px">目的地</th>
            <th style="width:110px">开始日期</th>
            <th style="width:110px">结束日期</th>
            <th>事由</th>
            <th style="width:100px">申请人工号</th>
            <th style="width:100px">状态</th>
            <th style="width:155px">创建时间</th>
            <th style="width:200px">操作</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="record in paginatedData" :key="record.id">
            <td>{{ record.id }}</td>
            <td>{{ record.destination }}</td>
            <td>{{ record.startDate }}</td>
            <td>{{ record.endDate }}</td>
            <td class="truncate" style="max-width:180px" :title="record.purpose">{{ record.purpose }}</td>
            <td>{{ record.empNo }}</td>
            <td><span :class="statusBadge[record.status]">{{ record.status }}</span></td>
            <td>{{ record.createdAt }}</td>
            <td>
              <div style="display:flex;align-items:center;gap:8px">
                <a @click="openDetail(record)" style="cursor:pointer;color:var(--primary)">详情</a>
                <template v-if="record.status === 'PENDING'">
                  <a @click="handleApprove(record)" style="cursor:pointer;color:var(--green)">审批通过</a>
                  <a @click="handleReject(record)" style="cursor:pointer;color:var(--red)">驳回</a>
                </template>
              </div>
            </td>
          </tr>
          <tr v-if="!tableData.length"><td colspan="9" class="empty-state">暂无数据</td></tr>
        </tbody>
      </table>
      <div v-if="tableData.length" class="pagination">
        <span class="page-info">共 {{ tableData.length }} 条</span>
        <button :disabled="currentPage <= 1" @click="currentPage--">&lt;</button>
        <button class="active">{{ currentPage }}</button>
        <button :disabled="currentPage >= totalPages" @click="currentPage++">></button>
      </div>
    </div>

    <!-- 新建申请弹窗 -->
    <div v-if="addVisible" class="modal-overlay" @click.self="addVisible = false">
      <div class="modal-panel">
        <div class="modal-title">
          新建差旅申请
          <span style="cursor:pointer;font-size:18px" @click="addVisible = false">&times;</span>
        </div>
        <form @submit.prevent="handleAdd">
          <div class="form-group">
            <label>目的地 <span class="text-red">*</span></label>
            <input v-model="addForm.destination" placeholder="如：上海" required />
          </div>
          <div class="form-group">
            <label>开始日期 <span class="text-red">*</span></label>
            <input type="date" v-model="addForm.startDate" required />
          </div>
          <div class="form-group">
            <label>结束日期 <span class="text-red">*</span></label>
            <input type="date" v-model="addForm.endDate" required />
          </div>
          <div class="form-group">
            <label>事由 <span class="text-red">*</span></label>
            <textarea v-model="addForm.purpose" rows="3" placeholder="出差事由" required></textarea>
          </div>
          <div class="form-group">
            <label>申请人工号 <span class="text-red">*</span></label>
            <input v-model="addForm.empNo" placeholder="员工工号" required />
          </div>
          <div class="modal-footer">
            <button type="button" class="btn" @click="addVisible = false">取消</button>
            <button type="submit" class="btn btn-primary" :disabled="saving">
              {{ saving ? '提交中...' : '提交' }}
            </button>
          </div>
        </form>
      </div>
    </div>

    <!-- 详情弹窗 -->
    <div v-if="detailVisible" class="modal-overlay" @click.self="detailVisible = false">
      <div class="modal-panel" style="max-width:600px">
        <div class="modal-title">
          差旅申请详情
          <span style="cursor:pointer;font-size:18px" @click="detailVisible = false">&times;</span>
        </div>
        <div class="descriptions" v-if="currentRecord">
          <div class="desc-item"><div class="desc-label">ID</div><div class="desc-value">{{ currentRecord.id }}</div></div>
          <div class="desc-item"><div class="desc-label">申请人工号</div><div class="desc-value">{{ currentRecord.empNo }}</div></div>
          <div class="desc-item"><div class="desc-label">目的地</div><div class="desc-value">{{ currentRecord.destination }}</div></div>
          <div class="desc-item">
            <div class="desc-label">状态</div>
            <div class="desc-value"><span :class="statusBadge[currentRecord.status]">{{ currentRecord.status }}</span></div>
          </div>
          <div class="desc-item"><div class="desc-label">开始日期</div><div class="desc-value">{{ currentRecord.startDate }}</div></div>
          <div class="desc-item"><div class="desc-label">结束日期</div><div class="desc-value">{{ currentRecord.endDate }}</div></div>
          <div class="desc-item" style="grid-column:1/-1"><div class="desc-label">事由</div><div class="desc-value">{{ currentRecord.purpose }}</div></div>
          <div class="desc-item" style="grid-column:1/-1"><div class="desc-label">创建时间</div><div class="desc-value">{{ currentRecord.createdAt }}</div></div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted } from 'vue'
import { toast } from '@/utils/toast'
import { listTravelApply, createTravelApply, getTravelDetail, approveTravel, rejectTravel } from '@/api/expense'

const loading = ref(false)
const saving = ref(false)
const addVisible = ref(false)
const detailVisible = ref(false)
const currentRecord = ref<any>(null)
const currentPage = ref(1)
const pageSize = 10

const searchForm = reactive({ status: '' as string })
const addForm = reactive({ destination: '', startDate: '', endDate: '', purpose: '', empNo: '' })

const statusBadge: Record<string, string> = { PENDING: 'badge-gold', APPROVED: 'badge-green', REJECTED: 'badge-red' }

const tableData = ref<any[]>([])
const totalPages = computed(() => Math.ceil(tableData.value.length / pageSize))
const paginatedData = computed(() => {
  const start = (currentPage.value - 1) * pageSize
  return tableData.value.slice(start, start + pageSize)
})

async function fetchList() {
  loading.value = true
  try {
    const res = await listTravelApply({ page: 1, size: 20, ...searchForm })
    tableData.value = (res as any)?.records ?? []
  } catch (e: any) { toast.error(`加载失败: ${e?.message || e}`) }
  finally { loading.value = false }
}
function resetSearch() { Object.assign(searchForm, { status: '' }); fetchList() }
function openAdd() { Object.assign(addForm, { destination: '', startDate: '', endDate: '', purpose: '', empNo: '' }); addVisible.value = true }
async function openDetail(record: any) {
  try {
    const res = await getTravelDetail(record.id)
    currentRecord.value = res ?? record
  } catch { currentRecord.value = record }
  detailVisible.value = true
}
async function handleAdd() {
  if (!addForm.destination || !addForm.startDate || !addForm.endDate || !addForm.purpose || !addForm.empNo) {
    toast.error('请填写所有必填项')
    return
  }
  saving.value = true
  try {
    await createTravelApply({ ...addForm })
    toast.success('申请提交成功')
    addVisible.value = false
    fetchList()
  } catch {
    toast.error('提交失败，请检查网络或重试')
  } finally { saving.value = false }
}
async function handleApprove(record: any) {
  try {
    await approveTravel(record.id)
    record.status = 'APPROVED'
    toast.success('已审批通过')
  } catch { toast.error('审批失败，请重试') }
}
async function handleReject(record: any) {
  try {
    await rejectTravel(record.id)
    record.status = 'REJECTED'
    toast.success('已驳回')
  } catch { toast.error('驳回失败，请重试') }
}

onMounted(fetchList)
</script>

<style scoped>
.page-container { padding: 0; }
.filter-bar { display: flex; flex-wrap: wrap; gap: 12px; align-items: flex-end; }
</style>

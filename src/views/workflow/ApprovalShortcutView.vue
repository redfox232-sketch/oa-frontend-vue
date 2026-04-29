<template>
  <div class="page-container">
    <div class="card" style="margin-bottom: 12px">
      <div class="card-title">审批快捷入口</div>

      <!-- Tabs -->
      <div class="tabs">
        <div class="tab" :class="{ active: activeTab === 'pending' }" @click="switchTab('pending')">
          待我审批
          <span v-if="pendingCount > 0" class="badge-red" style="margin-left: 4px; font-size: 10px">{{ pendingCount }}</span>
        </div>
        <div class="tab" :class="{ active: activeTab === 'submitted' }" @click="switchTab('submitted')">我提交的</div>
        <div class="tab" :class="{ active: activeTab === 'all' }" @click="switchTab('all')">全部</div>
      </div>

      <!-- 快捷操作卡片 -->
      <div v-if="activeTab === 'pending'" class="shortcut-grid">
        <div v-for="sc in shortcuts" :key="sc.key" class="shortcut-card" @click="filterByType(sc.key)">
          <div class="shortcut-icon" :style="{ background: sc.bgColor, color: sc.color }" v-html="sc.icon"></div>
          <div class="shortcut-info">
            <div class="shortcut-name">{{ sc.name }}</div>
            <div class="shortcut-count">{{ sc.count }} 条待审</div>
          </div>
        </div>
      </div>

      <!-- 搜索栏 -->
      <div style="display: flex; gap: 12px; margin: 16px 0; align-items: center; flex-wrap: wrap">
        <input type="text" v-model="searchKey" placeholder="搜索标题/申请人" style="width: 200px" @keyup.enter="fetchCurrentTab" />
        <select v-model="typeFilter" style="width: 120px">
          <option value="">全部类型</option>
          <option value="LEAVE">请假</option>
          <option value="EXPENSE">报销</option>
          <option value="HC">HC申请</option>
          <option value="TRANSFER">调岗</option>
          <option value="OVERTIME">加班</option>
        </select>
        <button class="btn btn-primary" @click="fetchCurrentTab">查询</button>
        <button class="btn" @click="resetSearch">重置</button>
      </div>

      <!-- 表格 -->
      <div class="table-wrap">
        <div v-if="loading" class="table-loading">加载中...</div>
        <table v-else>
          <thead>
            <tr>
              <th style="width: 60px">序号</th>
              <th style="width: 120px">申请编号</th>
              <th>标题</th>
              <th style="width: 90px">类型</th>
              <th style="width: 90px">申请人</th>
              <th style="width: 100px">部门</th>
              <th style="width: 90px">状态</th>
              <th style="width: 155px">提交时间</th>
              <th style="width: 140px">操作</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="(record, idx) in paginatedData" :key="record.id">
              <td>{{ (currentPage - 1) * pageSize + idx + 1 }}</td>
              <td>{{ record.businessKey }}</td>
              <td class="truncate" style="max-width: 200px" :title="record.title">{{ record.title }}</td>
              <td><span :class="typeBadge[record.bizType] || 'badge-gray'">{{ typeLabel[record.bizType] || record.bizType }}</span></td>
              <td>{{ record.applicantName }}</td>
              <td>{{ record.deptName }}</td>
              <td><span :class="statusBadge[record.status]">{{ statusLabel[record.status] }}</span></td>
              <td>{{ record.createTime }}</td>
              <td>
                <div style="display: flex; gap: 8px; align-items: center">
                  <a @click="openDetail(record)" style="color: var(--primary); cursor: pointer">查看</a>
                  <template v-if="activeTab === 'pending' && record.status === 'PENDING'">
                    <a @click="handleApprove(record)" style="color: var(--green); cursor: pointer">通过</a>
                    <a @click="handleReject(record)" style="color: var(--red); cursor: pointer">驳回</a>
                  </template>
                </div>
              </td>
            </tr>
            <tr v-if="currentList.length === 0">
              <td colspan="9" class="empty-state">暂无数据</td>
            </tr>
          </tbody>
        </table>
        <div v-if="currentList.length > 0" class="pagination">
          <span class="page-info">共 {{ currentList.length }} 条</span>
          <button :disabled="currentPage <= 1" @click="currentPage--">&lt;</button>
          <button class="active">{{ currentPage }}</button>
          <button :disabled="currentPage >= totalPages" @click="currentPage++">&gt;</button>
        </div>
      </div>
    </div>

    <!-- 详情弹窗 -->
    <div v-if="detailVisible" class="modal-overlay" @click.self="detailVisible = false">
      <div class="modal-panel" style="max-width: 600px">
        <div class="modal-header">
          <span class="modal-title">审批详情</span>
          <button class="modal-close" @click="detailVisible = false">&times;</button>
        </div>
        <div class="modal-body" v-if="currentRecord">
          <div class="descriptions">
            <div class="desc-item"><div class="desc-label">申请编号</div><div class="desc-value">{{ currentRecord.businessKey }}</div></div>
            <div class="desc-item"><div class="desc-label">类型</div><div class="desc-value">{{ typeLabel[currentRecord.bizType] }}</div></div>
            <div class="desc-item"><div class="desc-label">申请人</div><div class="desc-value">{{ currentRecord.applicantName }}</div></div>
            <div class="desc-item"><div class="desc-label">部门</div><div class="desc-value">{{ currentRecord.deptName }}</div></div>
            <div class="desc-item"><div class="desc-label">提交时间</div><div class="desc-value">{{ currentRecord.createTime }}</div></div>
            <div class="desc-item"><div class="desc-label">状态</div><div class="desc-value"><span :class="statusBadge[currentRecord.status]">{{ statusLabel[currentRecord.status] }}</span></div></div>
            <div class="desc-item" style="grid-column: 1/-1"><div class="desc-label">标题</div><div class="desc-value">{{ currentRecord.title }}</div></div>
          </div>
        </div>
        <div class="modal-footer">
          <button class="btn" @click="detailVisible = false">关闭</button>
          <template v-if="activeTab === 'pending' && currentRecord?.status === 'PENDING'">
            <button class="btn btn-primary" @click="handleApprove(currentRecord!); detailVisible = false">通过</button>
            <button class="btn btn-red" @click="handleReject(currentRecord!); detailVisible = false">驳回</button>
          </template>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { http } from '@/utils/request'
import { toast } from '@/utils/toast'

interface ApprovalItem {
  id: number; businessKey: string; title: string; bizType: string
  applicantName: string; deptName: string; status: string; createTime: string
}

const activeTab = ref('pending')
const loading = ref(false)
const detailVisible = ref(false)
const searchKey = ref('')
const typeFilter = ref('')
const currentPage = ref(1)
const pageSize = 10

const pendingList = ref<ApprovalItem[]>([])
const submittedList = ref<ApprovalItem[]>([])
const allList = ref<ApprovalItem[]>([])
const currentRecord = ref<ApprovalItem | null>(null)

const typeLabel: Record<string, string> = { LEAVE: '请假', EXPENSE: '报销', HC: 'HC申请', TRANSFER: '调岗', OVERTIME: '加班' }
const typeBadge: Record<string, string> = { LEAVE: 'badge-blue', EXPENSE: 'badge-purple', HC: 'badge-green', TRANSFER: 'badge-gold', OVERTIME: 'badge-gray' }
const statusLabel: Record<string, string> = { PENDING: '待审批', APPROVED: '已通过', REJECTED: '已驳回' }
const statusBadge: Record<string, string> = { PENDING: 'badge-gold', APPROVED: 'badge-green', REJECTED: 'badge-red' }

const shortcuts = computed(() => {
  const map: Record<string, number> = {}
  pendingList.value.forEach(r => { map[r.bizType] = (map[r.bizType] || 0) + 1 })
  return [
    { key: 'LEAVE', name: '请假审批', icon: '&#128197;', count: map['LEAVE'] || 0, bgColor: '#e6f4ff', color: '#1677ff' },
    { key: 'EXPENSE', name: '报销审批', icon: '&#128176;', count: map['EXPENSE'] || 0, bgColor: '#f9f0ff', color: '#722ed1' },
    { key: 'HC', name: 'HC审批', icon: '&#128101;', count: map['HC'] || 0, bgColor: '#f6ffed', color: '#389e0d' },
    { key: 'TRANSFER', name: '调岗审批', icon: '&#128260;', count: map['TRANSFER'] || 0, bgColor: '#fff7e6', color: '#d48806' },
    { key: 'OVERTIME', name: '加班审批', icon: '&#9200;', count: map['OVERTIME'] || 0, bgColor: '#f0f0f0', color: '#666' },
  ]
})

const pendingCount = computed(() => pendingList.value.length)

const currentList = computed(() => {
  let list = activeTab.value === 'pending' ? pendingList.value : activeTab.value === 'submitted' ? submittedList.value : allList.value
  if (searchKey.value) list = list.filter(r => r.title.includes(searchKey.value) || r.applicantName.includes(searchKey.value))
  if (typeFilter.value) list = list.filter(r => r.bizType === typeFilter.value)
  return list
})

const totalPages = computed(() => Math.max(1, Math.ceil(currentList.value.length / pageSize)))
const paginatedData = computed(() => {
  const start = (currentPage.value - 1) * pageSize
  return currentList.value.slice(start, start + pageSize)
})

function switchTab(tab: string) { activeTab.value = tab; currentPage.value = 1; fetchCurrentTab() }
function filterByType(type: string) { typeFilter.value = type; currentPage.value = 1 }
function resetSearch() { searchKey.value = ''; typeFilter.value = ''; currentPage.value = 1 }
function openDetail(record: ApprovalItem) { currentRecord.value = record; detailVisible.value = true }

async function fetchCurrentTab() {
  loading.value = true
  currentPage.value = 1
  try {
    if (activeTab.value === 'pending') {
      const res = await http.get<ApprovalItem[]>('/workflow/approval-shortcut/my-pending')
      pendingList.value = Array.isArray(res) ? res : []
    } else if (activeTab.value === 'submitted') {
      const res = await http.get<ApprovalItem[]>('/workflow/approval-shortcut/my-submitted')
      submittedList.value = Array.isArray(res) ? res : []
    } else {
      const res = await http.get<ApprovalItem[]>('/workflow/approval-shortcut/list')
      allList.value = Array.isArray(res) ? res : []
    }
  } catch (e: any) {
    toast.error(`加载失败: ${e?.message || e}`)
  } finally { loading.value = false }
}

async function handleApprove(record: ApprovalItem) {
  try {
    await http.post(`/workflow/approval-shortcut/${record.id}/approve`)
    record.status = 'APPROVED'
    toast.success(`${record.businessKey} 审批通过`)
  } catch (e: any) {
    toast.error(`审批失败: ${e?.message || e}`)
  }
}

async function handleReject(record: ApprovalItem) {
  try {
    await http.post(`/workflow/approval-shortcut/${record.id}/reject`)
    record.status = 'REJECTED'
    toast.success(`${record.businessKey} 已驳回`)
  } catch (e: any) {
    toast.error(`驳回失败: ${e?.message || e}`)
  }
}

onMounted(fetchCurrentTab)
</script>

<style scoped>
.page-container { padding: 0; }

.tabs { display: flex; border-bottom: 1px solid var(--border); margin-bottom: 16px; }
.tab {
  padding: 8px 16px; cursor: pointer; font-size: 14px;
  color: var(--text-secondary, #666); border-bottom: 2px solid transparent;
  transition: color 0.2s, border-color 0.2s; user-select: none;
}
.tab:hover { color: var(--primary, #1677ff); }
.tab.active { color: var(--primary, #1677ff); border-bottom-color: var(--primary, #1677ff); font-weight: 500; }

.shortcut-grid { display: grid; grid-template-columns: repeat(5, 1fr); gap: 12px; margin-bottom: 8px; }
.shortcut-card {
  display: flex; align-items: center; gap: 10px; padding: 12px;
  border: 1px solid var(--border); border-radius: var(--radius-md, 8px);
  cursor: pointer; transition: border-color 0.2s, box-shadow 0.2s;
}
.shortcut-card:hover { border-color: var(--primary, #1677ff); box-shadow: 0 2px 8px rgba(0, 0, 0, 0.06); }
.shortcut-icon {
  width: 36px; height: 36px; border-radius: 8px; flex-shrink: 0;
  display: flex; align-items: center; justify-content: center; font-size: 18px;
}
.shortcut-name { font-size: 13px; font-weight: 500; }
.shortcut-count { font-size: 12px; color: var(--text2, #999); margin-top: 2px; }

.table-wrap { overflow-x: auto; }
.table-loading { text-align: center; padding: 32px 0; color: #999; }
.empty-state { text-align: center; padding: 24px 0; color: #999; }
.truncate { display: inline-block; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; vertical-align: middle; }

@media (max-width: 768px) {
  .shortcut-grid { grid-template-columns: repeat(2, 1fr); }
}
</style>

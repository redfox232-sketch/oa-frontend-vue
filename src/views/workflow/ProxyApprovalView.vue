<template>
  <div class="page-container">
    <div style="margin-bottom:16px;display:flex;justify-content:space-between;align-items:center">
      <div>
        <h2 style="font-size:18px;font-weight:700;color:var(--text);margin:0">代理审批</h2>
        <p style="font-size:13px;color:var(--text2);margin:4px 0 0">设置审批代理人，在出差或请假期间由代理人处理审批</p>
      </div>
      <button class="btn btn-primary" @click="openCreate">+ 新建代理</button>
    </div>

    <div class="card">
      <div v-if="loading" class="empty-state">加载中...</div>
      <table v-else>
        <thead>
          <tr>
            <th style="width:60px">ID</th>
            <th>委托人</th>
            <th>代理人</th>
            <th style="width:120px">开始日期</th>
            <th style="width:120px">结束日期</th>
            <th>业务范围</th>
            <th style="width:90px">状态</th>
            <th style="width:100px">操作</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="item in paginatedData" :key="item.id">
            <td>{{ item.id }}</td>
            <td>{{ item.delegator }}</td>
            <td>{{ item.proxy }}</td>
            <td>{{ item.startDate }}</td>
            <td>{{ item.endDate }}</td>
            <td>
              <span v-for="biz in item.bizScope" :key="biz" class="badge-blue" style="margin-right:4px">{{ bizTypeText[biz] || biz }}</span>
            </td>
            <td>
              <span :class="statusBadge[item.status]">{{ statusText[item.status] }}</span>
            </td>
            <td>
              <a v-if="item.status === 'ACTIVE'" style="cursor:pointer;color:var(--red)" @click="handleRevoke(item)">撤销</a>
              <span v-else style="color:var(--text2);font-size:12px">--</span>
            </td>
          </tr>
          <tr v-if="!list.length">
            <td colspan="8" class="empty-state">暂无数据</td>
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

    <!-- 新建代理弹窗 -->
    <div v-if="modalVisible" class="modal-overlay" @click.self="modalVisible = false">
      <div class="modal-panel" style="max-width:520px">
        <div class="modal-title">
          新建审批代理
          <span style="cursor:pointer;font-size:18px" @click="modalVisible = false">&times;</span>
        </div>
        <div class="form-grid">
          <div class="form-group">
            <label>委托人</label>
            <input v-model="form.delegator" placeholder="请输入委托人姓名" />
          </div>
          <div class="form-group">
            <label>代理人</label>
            <input v-model="form.proxy" placeholder="请输入代理人姓名" />
          </div>
          <div class="form-group">
            <label>开始日期</label>
            <input type="date" v-model="form.startDate" />
          </div>
          <div class="form-group">
            <label>结束日期</label>
            <input type="date" v-model="form.endDate" />
          </div>
        </div>
        <div style="margin-top:12px">
          <div class="form-group">
            <label>业务范围</label>
            <div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:4px">
              <label v-for="opt in bizOptions" :key="opt.value" style="display:flex;align-items:center;gap:4px;font-size:13px">
                <input type="checkbox" :value="opt.value" v-model="form.bizScope" /> {{ opt.label }}
              </label>
            </div>
          </div>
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
import { getProxyApprovals, createProxyApproval, revokeProxy } from '@/api/approval-chain'

interface ProxyItem {
  id: number
  delegator: string
  proxy: string
  startDate: string
  endDate: string
  bizScope: string[]
  status: 'ACTIVE' | 'EXPIRED' | 'REVOKED'
}

const loading = ref(false)
const modalVisible = ref(false)
const saving = ref(false)
const currentPage = ref(1)
const pageSize = 10

const bizTypeText: Record<string, string> = {
  LEAVE: '请假', EXPENSE: '报销', OVERTIME: '加班', HC: 'HC流转', TRIP: '出差', ALL: '全部',
}
const statusBadge: Record<string, string> = {
  ACTIVE: 'badge-green', EXPIRED: 'badge-gray', REVOKED: 'badge-red',
}
const statusText: Record<string, string> = {
  ACTIVE: '生效中', EXPIRED: '已过期', REVOKED: '已撤销',
}
const bizOptions = [
  { value: 'LEAVE', label: '请假' },
  { value: 'EXPENSE', label: '报销' },
  { value: 'OVERTIME', label: '加班' },
  { value: 'HC', label: 'HC流转' },
  { value: 'TRIP', label: '出差' },
]

const list = ref<ProxyItem[]>([])

const totalPages = computed(() => Math.ceil(list.value.length / pageSize))
const paginatedData = computed(() => {
  const start = (currentPage.value - 1) * pageSize
  return list.value.slice(start, start + pageSize)
})

const form = reactive({
  delegator: '',
  proxy: '',
  startDate: '',
  endDate: '',
  bizScope: [] as string[],
})

function openCreate() {
  form.delegator = ''
  form.proxy = ''
  form.startDate = ''
  form.endDate = ''
  form.bizScope = []
  modalVisible.value = true
}

async function handleSave() {
  if (!form.delegator.trim()) { toast.error('请输入委托人'); return }
  if (!form.proxy.trim()) { toast.error('请输入代理人'); return }
  if (!form.startDate || !form.endDate) { toast.error('请选择日期范围'); return }
  if (form.startDate > form.endDate) { toast.error('开始日期不能晚于结束日期'); return }
  if (!form.bizScope.length) { toast.error('请选择业务范围'); return }
  saving.value = true
  try {
    await createProxyApproval({ ...form })
    toast.success('创建成功')
    modalVisible.value = false
    await fetchList()
  } catch {
    toast.error('创建失败')
  } finally {
    saving.value = false
  }
}

async function handleRevoke(item: ProxyItem) {
  if (!confirm(`确认撤销「${item.delegator}」的审批代理？`)) return
  try {
    await revokeProxy(item.id)
    item.status = 'REVOKED'
    toast.success('已撤销')
  } catch {
    toast.error('撤销失败')
  }
}

async function fetchList() {
  loading.value = true
  try {
    const data = await getProxyApprovals()
    list.value = data as unknown as ProxyItem[]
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

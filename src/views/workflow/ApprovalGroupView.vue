<template>
  <div class="page-container">
    <div style="margin-bottom:16px;display:flex;justify-content:space-between;align-items:center">
      <div>
        <h2 style="font-size:18px;font-weight:700;color:var(--text);margin:0">审批组管理</h2>
        <p style="font-size:13px;color:var(--text2);margin:4px 0 0">管理审批人员分组及其负责业务</p>
      </div>
      <button class="btn btn-primary" @click="openCreate">+ 新建审批组</button>
    </div>

    <div class="card">
      <div v-if="loading" class="empty-state">加载中...</div>
      <table v-else>
        <thead>
          <tr>
            <th style="width:60px">ID</th>
            <th>组名称</th>
            <th style="width:90px">成员数量</th>
            <th>负责业务</th>
            <th style="width:90px">状态</th>
            <th style="width:140px">操作</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="item in paginatedData" :key="item.id">
            <td>{{ item.id }}</td>
            <td>{{ item.name }}</td>
            <td>{{ item.memberCount }}</td>
            <td>
              <span v-for="biz in item.bizTypes" :key="biz" class="badge-blue" style="margin-right:4px">{{ bizTypeText[biz] || biz }}</span>
            </td>
            <td>
              <span :class="item.enabled ? 'badge-green' : 'badge-gray'">{{ item.enabled ? '启用' : '停用' }}</span>
            </td>
            <td>
              <div style="display:flex;gap:8px">
                <a style="cursor:pointer;color:var(--primary)" @click="viewDetail(item)">查看</a>
                <a style="cursor:pointer;color:var(--primary)" @click="openEdit(item)">编辑</a>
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
      <div class="modal-panel" style="max-width:520px">
        <div class="modal-title">
          {{ isEdit ? '编辑审批组' : '新建审批组' }}
          <span style="cursor:pointer;font-size:18px" @click="modalVisible = false">&times;</span>
        </div>
        <div class="form-grid">
          <div class="form-group">
            <label>组名称</label>
            <input v-model="form.name" placeholder="请输入组名称" />
          </div>
          <div class="form-group">
            <label>负责业务</label>
            <div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:4px">
              <label v-for="opt in bizOptions" :key="opt.value" style="display:flex;align-items:center;gap:4px;font-size:13px">
                <input type="checkbox" :value="opt.value" v-model="form.bizTypes" /> {{ opt.label }}
              </label>
            </div>
          </div>
        </div>
        <div style="margin-top:16px">
          <label style="font-weight:600;font-size:13px;color:var(--text)">成员列表</label>
          <div v-for="(member, idx) in form.members" :key="idx" style="display:flex;gap:8px;align-items:center;margin-top:8px">
            <input v-model="member.name" placeholder="成员姓名" style="flex:1" />
            <input v-model="member.role" placeholder="职务" style="width:120px" />
            <button class="btn btn-sm btn-red" @click="removeMember(idx)" :disabled="form.members.length <= 1">移除</button>
          </div>
          <button class="btn btn-sm" style="margin-top:8px" @click="addMember">+ 添加成员</button>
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
      <div class="modal-panel" style="max-width:480px">
        <div class="modal-title">
          审批组详情
          <span style="cursor:pointer;font-size:18px" @click="detailVisible = false">&times;</span>
        </div>
        <template v-if="detailItem">
          <div class="descriptions">
            <div class="desc-item"><div class="desc-label">组名称</div><div class="desc-value">{{ detailItem.name }}</div></div>
            <div class="desc-item"><div class="desc-label">成员数量</div><div class="desc-value">{{ detailItem.memberCount }} 人</div></div>
            <div class="desc-item" style="grid-column:1/-1">
              <div class="desc-label">负责业务</div>
              <div class="desc-value">
                <span v-for="biz in detailItem.bizTypes" :key="biz" class="badge-blue" style="margin-right:4px">{{ bizTypeText[biz] || biz }}</span>
              </div>
            </div>
            <div class="desc-item"><div class="desc-label">状态</div><div class="desc-value"><span :class="detailItem.enabled ? 'badge-green' : 'badge-gray'">{{ detailItem.enabled ? '启用' : '停用' }}</span></div></div>
          </div>
          <div style="margin-top:16px">
            <label style="font-weight:600;font-size:13px;color:var(--text)">成员</label>
            <table style="margin-top:8px">
              <thead>
                <tr><th>姓名</th><th>职务</th></tr>
              </thead>
              <tbody>
                <tr v-for="(m, idx) in detailItem.members" :key="idx">
                  <td>{{ m.name }}</td>
                  <td>{{ m.role }}</td>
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
import { getApprovalGroups, createApprovalGroup } from '@/api/approval-chain'

interface Member {
  name: string
  role: string
}

interface GroupItem {
  id: number
  name: string
  memberCount: number
  members: Member[]
  bizTypes: string[]
  enabled: boolean
}

const loading = ref(false)
const modalVisible = ref(false)
const detailVisible = ref(false)
const saving = ref(false)
const isEdit = ref(false)
const editId = ref<number | null>(null)
const currentPage = ref(1)
const pageSize = 10
const detailItem = ref<GroupItem | null>(null)

const bizTypeText: Record<string, string> = {
  LEAVE: '请假', EXPENSE: '报销', OVERTIME: '加班', HC: 'HC流转', TRIP: '出差',
}
const bizOptions = [
  { value: 'LEAVE', label: '请假' },
  { value: 'EXPENSE', label: '报销' },
  { value: 'OVERTIME', label: '加班' },
  { value: 'HC', label: 'HC流转' },
  { value: 'TRIP', label: '出差' },
]

const list = ref<GroupItem[]>([])

const totalPages = computed(() => Math.ceil(list.value.length / pageSize))
const paginatedData = computed(() => {
  const start = (currentPage.value - 1) * pageSize
  return list.value.slice(start, start + pageSize)
})

const form = reactive<{ name: string; bizTypes: string[]; members: Member[] }>({
  name: '',
  bizTypes: [],
  members: [{ name: '', role: '' }],
})

function addMember() {
  form.members.push({ name: '', role: '' })
}

function removeMember(idx: number) {
  if (form.members.length > 1) form.members.splice(idx, 1)
}

function openCreate() {
  isEdit.value = false
  editId.value = null
  form.name = ''
  form.bizTypes = []
  form.members = [{ name: '', role: '' }]
  modalVisible.value = true
}

function openEdit(item: GroupItem) {
  isEdit.value = true
  editId.value = item.id
  form.name = item.name
  form.bizTypes = [...item.bizTypes]
  form.members = item.members.map(m => ({ ...m }))
  modalVisible.value = true
}

function viewDetail(item: GroupItem) {
  detailItem.value = item
  detailVisible.value = true
}

async function handleSave() {
  if (!form.name.trim()) { toast.error('请输入组名称'); return }
  if (!form.bizTypes.length) { toast.error('请选择负责业务'); return }
  if (form.members.some(m => !m.name.trim())) { toast.error('成员姓名不能为空'); return }
  saving.value = true
  try {
    const payload = { name: form.name, bizTypes: form.bizTypes, members: form.members }
    await createApprovalGroup(payload)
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
    const data = await getApprovalGroups()
    list.value = data as unknown as GroupItem[]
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

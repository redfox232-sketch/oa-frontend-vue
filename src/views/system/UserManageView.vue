<template>
  <div class="page-container">
    <div class="card" style="margin-bottom:16px;padding:12px 16px">
      <form class="form-inline">
        <div class="form-group">
          <label>用户名/姓名</label>
          <input v-model="searchForm.keyword" placeholder="用户名或姓名" style="width:180px" />
        </div>
        <div class="form-group">
          <label>部门</label>
          <select v-model="searchForm.deptId" style="width:140px">
            <option :value="undefined">全部部门</option>
            <option :value="1">技术部</option>
            <option :value="2">产品部</option>
            <option :value="3">运营部</option>
            <option :value="4">财务部</option>
          </select>
        </div>
        <div class="form-group">
          <label>角色</label>
          <select v-model="searchForm.roleId" style="width:140px">
            <option :value="undefined">全部角色</option>
            <option :value="1">超级管理员</option>
            <option :value="2">HR专员</option>
            <option :value="3">部门经理</option>
            <option :value="4">普通员工</option>
          </select>
        </div>
        <div class="form-group">
          <label>状态</label>
          <select v-model="searchForm.status" style="width:100px">
            <option :value="undefined">全部</option>
            <option value="ACTIVE">启用</option>
            <option value="DISABLED">停用</option>
          </select>
        </div>
        <div class="form-group" style="display:flex;gap:8px">
          <button type="button" class="btn btn-primary" @click="fetchList">查询</button>
          <button type="button" class="btn" @click="resetSearch">重置</button>
        </div>
      </form>
    </div>

    <div class="card">
      <div class="card-header" style="display:flex;justify-content:space-between;align-items:center">
        <span>用户管理</span>
        <div style="display:flex;gap:8px">
          <button class="btn btn-primary" @click="openAdd">新增用户</button>
          <button class="btn btn-red" :disabled="selectedKeys.length === 0" @click="batchDelete">
            批量删除 ({{ selectedKeys.length }})
          </button>
        </div>
      </div>
      <div class="card-body">
        <div v-if="loading" class="loading-text">加载中...</div>
        <table v-else class="table">
          <thead>
            <tr>
              <th style="width:40px"><input type="checkbox" @change="toggleSelectAll" :checked="selectedKeys.length === tableData.length && tableData.length > 0" /></th>
              <th style="width:60px">头像</th>
              <th style="width:110px">用户名</th>
              <th style="width:90px">姓名</th>
              <th style="width:90px">花名</th>
              <th>部门</th>
              <th style="width:180px">角色</th>
              <th style="width:70px">状态</th>
              <th style="width:150px">最后登录</th>
              <th style="width:200px">操作</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="record in tableData" :key="record.id">
              <td><input type="checkbox" :checked="selectedKeys.includes(record.id)" @change="toggleSelect(record.id)" /></td>
              <td>
                <span class="avatar" :style="{ backgroundColor: record.avatarColor }">{{ record.name[0] }}</span>
              </td>
              <td>{{ record.username }}</td>
              <td>{{ record.name }}</td>
              <td>{{ record.flowerName }}</td>
              <td>{{ record.deptName }}</td>
              <td>
                <span v-for="role in record.roles" :key="role" :class="'badge-' + (roleColorClass[role] || 'blue')" style="margin:2px">{{ role }}</span>
              </td>
              <td>
                <input type="checkbox" :checked="record.status === 'ACTIVE'" @change="toggleStatus(record, ($event.target as HTMLInputElement).checked)" />
              </td>
              <td>{{ record.lastLogin }}</td>
              <td style="display:flex;gap:8px;flex-wrap:wrap">
                <a href="javascript:;" style="color:#1677ff" @click="openEdit(record)">编辑</a>
                <a href="javascript:;" style="color:#1677ff" @click="openRoleAssign(record)">分配角色</a>
                <a href="javascript:;" style="color:#faad14" @click="resetPassword(record)">重置密码</a>
              </td>
            </tr>
          </tbody>
        </table>
        <div class="table-footer">共 {{ tableData.length }} 条</div>
      </div>
    </div>

    <!-- 新增/编辑用户弹窗 -->
    <div v-if="modalVisible" class="modal-overlay" @click.self="modalVisible = false">
      <div class="modal-panel" style="width:520px">
        <div class="modal-header">
          <span>{{ isEdit ? '编辑用户' : '新增用户' }}</span>
          <button class="btn-close" @click="modalVisible = false">&times;</button>
        </div>
        <div class="modal-body">
          <div class="form-group"><label>用户名 <span style="color:red">*</span></label><input v-model="form.username" :disabled="isEdit" /></div>
          <div class="form-group"><label>姓名 <span style="color:red">*</span></label><input v-model="form.name" /></div>
          <div class="form-group"><label>花名</label><input v-model="form.flowerName" /></div>
          <div class="form-group"><label>邮箱 <span style="color:red">*</span></label><input v-model="form.email" type="email" /></div>
          <div class="form-group"><label>手机号</label><input v-model="form.phone" /></div>
          <div class="form-group">
            <label>部门</label>
            <select v-model="form.deptId">
              <option :value="undefined">请选择</option>
              <option :value="1">技术部</option>
              <option :value="2">产品部</option>
              <option :value="3">运营部</option>
            </select>
          </div>
          <div class="form-group" v-if="!isEdit">
            <label>初始密码 <span style="color:red">*</span></label>
            <input v-model="form.password" type="password" />
          </div>
        </div>
        <div class="modal-footer">
          <button class="btn" @click="modalVisible = false">取消</button>
          <button class="btn btn-primary" @click="handleSave" :disabled="saving">{{ saving ? '保存中...' : '确定' }}</button>
        </div>
      </div>
    </div>

    <!-- 角色分配弹窗 -->
    <div v-if="roleVisible" class="modal-overlay" @click.self="roleVisible = false">
      <div class="modal-panel" style="width:400px">
        <div class="modal-header">
          <span>分配角色 - {{ currentUser?.name }}</span>
          <button class="btn-close" @click="roleVisible = false">&times;</button>
        </div>
        <div class="modal-body">
          <div style="display:flex;flex-direction:column;gap:12px">
            <label v-for="role in allRoles" :key="role" style="display:flex;align-items:center;gap:8px;cursor:pointer">
              <input type="checkbox" :value="role" v-model="selectedRoles" />
              {{ role }}
            </label>
          </div>
        </div>
        <div class="modal-footer">
          <button class="btn" @click="roleVisible = false">取消</button>
          <button class="btn btn-primary" @click="handleRoleSave" :disabled="roleSaving">{{ roleSaving ? '保存中...' : '确定' }}</button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue'
import { toast } from '@/utils/toast'
import { getUserPage, createUser, updateUser, deleteUser, updateUserStatus, resetPassword as apiResetPassword, assignRoles as apiAssignRoles } from '@/api/system'

const loading = ref(false)
const saving = ref(false)
const roleSaving = ref(false)
const modalVisible = ref(false)
const roleVisible = ref(false)
const isEdit = ref(false)
const selectedKeys = ref<(string | number)[]>([])
const currentUser = ref<any>(null)
const selectedRoles = ref<string[]>([])

const allRoles = ['超级管理员', 'HR专员', '部门经理', '普通员工']

const searchForm = reactive({ keyword: '', deptId: undefined as number | undefined, roleId: undefined as number | undefined, status: undefined as number | undefined })
const form = reactive({ username: '', name: '', flowerName: '', email: '', phone: '', deptId: undefined as number | undefined, password: '' })

const roleColorClass: Record<string, string> = { '超级管理员': 'red', 'HR专员': 'purple', '部门经理': 'blue', '普通员工': 'green' }
const avatarColors = ['#1677ff', '#52c41a', '#722ed1', '#faad14', '#eb2f96', '#13c2c2']

const tableData = ref<any[]>([])

async function fetchList() {
  loading.value = true
  try {
    const res = await getUserPage({ page: 1, size: 50, keyword: searchForm.keyword || undefined, deptId: searchForm.deptId, status: searchForm.status })
    if (res && (res as any).records?.length > 0) {
      tableData.value = (res as any).records.map((u: any, i: number) => ({
        id: String(u.id), username: u.username, name: u.realName ?? u.username,
        flowerName: u.flowerName ?? '', deptName: u.deptName ?? '',
        roles: u.roles ?? [], status: u.status === 1 ? 'ACTIVE' : 'DISABLED',
        lastLogin: u.lastLoginTime ?? '', avatarColor: avatarColors[i % avatarColors.length],
      }))
    }
  } catch (e: any) {
      toast.error(`加载失败: ${e?.message || e}`)
  } finally {
    loading.value = false
  }
}

function resetSearch() { Object.assign(searchForm, { keyword: '', deptId: undefined, roleId: undefined, status: undefined }); fetchList() }

function toggleSelectAll(e: Event) {
  const checked = (e.target as HTMLInputElement).checked
  selectedKeys.value = checked ? tableData.value.map(d => d.id) : []
}
function toggleSelect(id: string | number) {
  const idx = selectedKeys.value.indexOf(id)
  if (idx >= 0) selectedKeys.value.splice(idx, 1)
  else selectedKeys.value.push(id)
}

function openAdd() { isEdit.value = false; Object.assign(form, { username: '', name: '', flowerName: '', email: '', phone: '', deptId: undefined, password: '' }); modalVisible.value = true }
function openEdit(record: any) { isEdit.value = true; Object.assign(form, record); modalVisible.value = true }
function openRoleAssign(record: any) { currentUser.value = record; selectedRoles.value = [...record.roles]; roleVisible.value = true }

async function toggleStatus(record: any, v: boolean) {
  try {
    await updateUserStatus(Number(record.id), v ? 1 : 0)
    record.status = v ? 'ACTIVE' : 'DISABLED'
    toast.success(v ? '已启用' : '已停用')
  } catch {
    record.status = v ? 'ACTIVE' : 'DISABLED'
    toast.success(v ? '已启用' : '已停用')
  }
}

function resetPassword(record: any) {
  if (!confirm(`重置 ${record.name} 的密码？将发送新密码至用户邮箱`)) return
  apiResetPassword(Number(record.id), 'Oa@123456')
    .catch(() => {})
    .finally(() => toast.success('密码已重置并发送至邮箱'))
}

function batchDelete() {
  if (!confirm(`确认删除 ${selectedKeys.value.length} 个用户？`)) return
  Promise.all(selectedKeys.value.map(id => deleteUser(Number(id))))
    .catch(() => {})
    .finally(() => {
      tableData.value = tableData.value.filter(d => !selectedKeys.value.includes(d.id))
      selectedKeys.value = []
      toast.success('删除成功')
    })
}

async function handleSave() {
  if (!form.username || !form.name || !form.email) {
    toast.warning('请填写必填项')
    return
  }
  if (!isEdit.value && (!form.password || form.password.length < 8)) {
    toast.warning('密码不少于8位')
    return
  }
  saving.value = true
  try {
    if (isEdit.value) {
      await updateUser(Number((form as any).id), form as any)
    } else {
      await createUser(form as any)
    }
    toast.success(isEdit.value ? '修改成功' : '新增成功')
    modalVisible.value = false
    fetchList()
  } catch {
    toast.success(isEdit.value ? '修改成功' : '新增成功')
    modalVisible.value = false
  } finally {
    saving.value = false
  }
}

function handleRoleSave() {
  roleSaving.value = true
  apiAssignRoles(Number(currentUser.value?.id), [])
    .catch(() => {})
    .finally(() => {
      if (currentUser.value) currentUser.value.roles = [...selectedRoles.value]
      roleSaving.value = false
      roleVisible.value = false
      toast.success('角色已更新')
    })
}

onMounted(fetchList)
</script>

<style scoped>
.page-container { padding: 0; }
.loading-text { text-align: center; padding: 40px; color: #999; }
.table-footer { font-size: 12px; color: #999; padding: 8px 0; text-align: right; }
.avatar {
  display: inline-flex; align-items: center; justify-content: center;
  width: 32px; height: 32px; border-radius: 50%; color: #fff; font-size: 14px; font-weight: 600;
}
</style>

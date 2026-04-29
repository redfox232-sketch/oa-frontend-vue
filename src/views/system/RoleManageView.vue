<template>
  <div class="page-container">
    <div class="card" style="margin-bottom:16px;padding:12px 16px">
      <form class="form-inline">
        <div class="form-group">
          <label>角色名称</label>
          <input v-model="searchForm.keyword" placeholder="角色名称" style="width:180px" />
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

    <div class="grid" style="grid-template-columns:10fr 14fr;gap:16px">
      <!-- 角色列表 -->
      <div class="card">
        <div class="card-header" style="display:flex;justify-content:space-between;align-items:center">
          <span>角色列表</span>
          <button class="btn btn-primary btn-sm" @click="openAdd">新增角色</button>
        </div>
        <div class="card-body">
          <div v-if="loading" class="loading-text">加载中...</div>
          <table v-else class="table">
            <thead>
              <tr>
                <th>角色名称</th>
                <th style="width:120px">角色编码</th>
                <th style="width:70px">用户数</th>
                <th style="width:60px">状态</th>
                <th style="width:90px">操作</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="record in roleData" :key="record.id"
                @click="selectRole(record)"
                :style="currentRole?.id === record.id ? 'background:#e6f4ff' : 'cursor:pointer'">
                <td>{{ record.name }}</td>
                <td>{{ record.code }}</td>
                <td>{{ record.userCount }}</td>
                <td>
                  <input type="checkbox" :checked="record.status === 'ACTIVE'" @change.stop="toggleStatus(record, ($event.target as HTMLInputElement).checked)" />
                </td>
                <td style="display:flex;gap:8px">
                  <a href="javascript:;" style="color:#1677ff" @click.stop="openEdit(record)">编辑</a>
                  <a href="javascript:;" style="color:#ff4d4f" @click.stop="handleDelete(record)">删除</a>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <!-- 权限配置 -->
      <div class="card">
        <div class="card-header" style="display:flex;justify-content:space-between;align-items:center">
          <span>{{ currentRole ? `权限配置 - ${currentRole.name}` : '权限配置（请先选择角色）' }}</span>
          <button v-if="currentRole" class="btn btn-primary btn-sm" @click="savePermissions" :disabled="savingPerm">
            {{ savingPerm ? '保存中...' : '保存权限' }}
          </button>
        </div>
        <div class="card-body">
          <div v-if="!currentRole" style="text-align:center;padding:60px;color:#999">
            <div style="font-size:40px;margin-bottom:12px">🛡️</div>
            <div>请从左侧选择一个角色来配置权限</div>
          </div>
          <ul v-else class="tree-list">
            <li v-for="group in permTree" :key="group.key">
              <label style="font-weight:600;display:flex;align-items:center;gap:6px;cursor:pointer">
                <input type="checkbox" :checked="isGroupChecked(group)" :indeterminate="isGroupIndeterminate(group)" @change="toggleGroup(group, ($event.target as HTMLInputElement).checked)" />
                {{ group.label }}
              </label>
              <ul v-if="group.children">
                <li v-for="child in group.children" :key="child.key">
                  <label style="display:flex;align-items:center;gap:6px;cursor:pointer">
                    <input type="checkbox" :value="child.key" v-model="checkedKeys" />
                    {{ child.label }}
                  </label>
                </li>
              </ul>
            </li>
          </ul>
        </div>
      </div>
    </div>

    <!-- 新增/编辑角色弹窗 -->
    <div v-if="modalVisible" class="modal-overlay" @click.self="modalVisible = false">
      <div class="modal-panel" style="width:480px">
        <div class="modal-header">
          <span>{{ isEdit ? '编辑角色' : '新增角色' }}</span>
          <button class="btn-close" @click="modalVisible = false">&times;</button>
        </div>
        <div class="modal-body">
          <div class="form-group"><label>角色名称 <span style="color:red">*</span></label><input v-model="form.name" /></div>
          <div class="form-group"><label>角色编码 <span style="color:red">*</span></label><input v-model="form.code" :disabled="isEdit" placeholder="如: ROLE_HR" /></div>
          <div class="form-group"><label>排序</label><input v-model.number="form.sort" type="number" min="0" /></div>
          <div class="form-group"><label>备注</label><textarea v-model="form.remark" rows="3"></textarea></div>
        </div>
        <div class="modal-footer">
          <button class="btn" @click="modalVisible = false">取消</button>
          <button class="btn btn-primary" @click="handleSave" :disabled="saving">{{ saving ? '保存中...' : '确定' }}</button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue'
import { toast } from '@/utils/toast'

const loading = ref(false)
const saving = ref(false)
const savingPerm = ref(false)
const modalVisible = ref(false)
const isEdit = ref(false)
const currentRole = ref<any>(null)
const checkedKeys = ref<string[]>([])
const searchForm = reactive({ keyword: '', status: undefined as string | undefined })
const form = reactive({ name: '', code: '', sort: 0, remark: '' })

const roleData = ref([
  { id: 1, name: '超级管理员', code: 'ROLE_SUPER_ADMIN', userCount: 1, status: 'ACTIVE', remark: '系统最高权限' },
  { id: 2, name: 'HR专员', code: 'ROLE_HR', userCount: 5, status: 'ACTIVE', remark: '人事相关操作' },
  { id: 3, name: '部门经理', code: 'ROLE_DEPT_MGR', userCount: 12, status: 'ACTIVE', remark: '部门管理权限' },
  { id: 4, name: '普通员工', code: 'ROLE_EMPLOYEE', userCount: 108, status: 'ACTIVE', remark: '基础员工权限' },
  { id: 5, name: '财务审计', code: 'ROLE_FINANCE', userCount: 3, status: 'ACTIVE', remark: '财务模块权限' },
])

interface PermNode { key: string; label: string; children?: PermNode[] }

const permTree: PermNode[] = [
  { key: 'hr', label: '人事管理', children: [
    { key: 'hr:employee:list', label: '员工列表' }, { key: 'hr:employee:create', label: '新增员工' },
    { key: 'hr:employee:edit', label: '编辑员工' }, { key: 'hr:employee:delete', label: '删除员工' },
    { key: 'hr:onboarding:list', label: '入职管理' },
  ]},
  { key: 'attendance', label: '考勤管理', children: [
    { key: 'attendance:record:list', label: '打卡记录' }, { key: 'attendance:report:view', label: '考勤报表' },
  ]},
  { key: 'workflow', label: '工作流', children: [
    { key: 'workflow:leave:apply', label: '请假申请' }, { key: 'workflow:expense:apply', label: '报销申请' },
    { key: 'workflow:approval:list', label: '审批中心' },
  ]},
  { key: 'performance', label: '绩效管理', children: [
    { key: 'perf:score:list', label: '绩效打分' }, { key: 'perf:grade:list', label: '职级管理' },
  ]},
  { key: 'system', label: '系统管理', children: [
    { key: 'system:user:list', label: '用户管理' }, { key: 'system:role:list', label: '角色管理' },
    { key: 'system:dept:list', label: '组织架构' },
  ]},
]

function isGroupChecked(group: PermNode) {
  if (!group.children) return false
  return group.children.every(c => checkedKeys.value.includes(c.key))
}
function isGroupIndeterminate(group: PermNode) {
  if (!group.children) return false
  const some = group.children.some(c => checkedKeys.value.includes(c.key))
  const all = group.children.every(c => checkedKeys.value.includes(c.key))
  return some && !all
}
function toggleGroup(group: PermNode, checked: boolean) {
  if (!group.children) return
  const childKeys = group.children.map(c => c.key)
  if (checked) {
    const newKeys = new Set([...checkedKeys.value, ...childKeys])
    checkedKeys.value = Array.from(newKeys)
  } else {
    checkedKeys.value = checkedKeys.value.filter(k => !childKeys.includes(k))
  }
}

function fetchList() { loading.value = true; setTimeout(() => { loading.value = false }, 400) }
function resetSearch() { Object.assign(searchForm, { keyword: '', status: undefined }) }
function selectRole(record: any) {
  currentRole.value = record
  if (record.id === 1) checkedKeys.value = ['hr:employee:list', 'hr:employee:create', 'hr:employee:edit', 'hr:employee:delete', 'hr:onboarding:list', 'attendance:record:list', 'attendance:report:view', 'workflow:leave:apply', 'workflow:expense:apply', 'workflow:approval:list', 'perf:score:list', 'perf:grade:list', 'system:user:list', 'system:role:list', 'system:dept:list']
  else if (record.id === 2) checkedKeys.value = ['hr:employee:list', 'hr:employee:create', 'hr:employee:edit', 'hr:onboarding:list']
  else if (record.id === 3) checkedKeys.value = ['hr:employee:list', 'attendance:record:list', 'workflow:approval:list']
  else checkedKeys.value = ['workflow:leave:apply', 'workflow:expense:apply']
}
function toggleStatus(record: any, v: boolean) { record.status = v ? 'ACTIVE' : 'DISABLED'; toast.success(v ? '已启用' : '已停用') }
function handleDelete(record: any) {
  if (!confirm('确认删除该角色？')) return
  roleData.value = roleData.value.filter(r => r.id !== record.id)
  toast.success('删除成功')
}
function openAdd() { isEdit.value = false; Object.assign(form, { name: '', code: '', sort: 0, remark: '' }); modalVisible.value = true }
function openEdit(record: any) { isEdit.value = true; Object.assign(form, record); modalVisible.value = true }
async function handleSave() {
  if (!form.name || !form.code) { toast.warning('请填写必填项'); return }
  saving.value = true
  setTimeout(() => { saving.value = false; modalVisible.value = false; toast.success(isEdit.value ? '修改成功' : '新增成功') }, 800)
}
function savePermissions() { savingPerm.value = true; setTimeout(() => { savingPerm.value = false; toast.success(`${currentRole.value?.name} 权限已保存`) }, 600) }

onMounted(fetchList)
</script>

<style scoped>
.page-container { padding: 0; }
.loading-text { text-align: center; padding: 40px; color: #999; }
.tree-list { list-style: none; padding: 0; margin: 0; }
.tree-list > li { margin-bottom: 12px; }
.tree-list ul { list-style: none; padding-left: 24px; margin: 4px 0 0 0; }
.tree-list ul li { margin: 4px 0; }
</style>

<template>
  <div>
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:20px">
      <div>
        <h2 style="font-size:18px;font-weight:700;color:var(--text);margin:0">副职权限配置</h2>
        <p style="font-size:13px;color:var(--text2);margin-top:4px">配置可委托的权限项及适用角色</p>
      </div>
      <button class="btn btn-primary" @click="openCreateModal">+ 新增权限</button>
    </div>

    <div class="card">
      <div class="card-title" style="display:flex;justify-content:space-between;align-items:center">
        <span>权限配置列表</span>
        <span style="font-size:13px;color:var(--text2)">共 {{ tableData.length }} 条</span>
      </div>
      <table>
        <thead>
          <tr>
            <th style="width:60px">ID</th>
            <th>权限名称</th>
            <th>权限代码</th>
            <th>说明</th>
            <th style="width:100px">是否可委托</th>
            <th>适用角色</th>
            <th style="width:140px">操作</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="row in tableData" :key="row.id">
            <td>{{ row.id }}</td>
            <td>{{ row.name }}</td>
            <td><code style="font-size:12px;background:var(--bg2,#f5f5f5);padding:2px 6px;border-radius:3px">{{ row.code }}</code></td>
            <td style="font-size:12px;color:var(--text2)">{{ row.description || '—' }}</td>
            <td>
              <span :class="row.delegable ? 'badge-green' : 'badge-gray'">
                {{ row.delegable ? '可委托' : '不可委托' }}
              </span>
            </td>
            <td>
              <span
                v-for="role in row.roles"
                :key="role"
                class="badge-purple"
                style="margin-right:4px"
              >{{ role }}</span>
              <span v-if="!row.roles?.length" style="color:#ccc;font-size:12px">—</span>
            </td>
            <td>
              <button class="btn btn-sm btn-primary" style="margin-right:6px" @click="openEditModal(row)">编辑</button>
              <button class="btn btn-sm btn-danger" @click="handleDelete(row)">删除</button>
            </td>
          </tr>
          <tr v-if="tableData.length === 0 && !loading">
            <td colspan="7">
              <div class="empty-state">暂无权限配置</div>
            </td>
          </tr>
          <tr v-if="loading">
            <td colspan="7" style="text-align:center;color:var(--text2);padding:24px">加载中...</td>
          </tr>
        </tbody>
      </table>
    </div>

    <!-- 新增弹窗 -->
    <div v-if="createVisible" class="modal-overlay" @click.self="createVisible = false">
      <div class="modal-panel" style="width:480px">
        <div class="modal-title">新增权限配置</div>
        <div class="form-grid">
          <div class="form-group">
            <label>权限名称 <span style="color:red">*</span></label>
            <input v-model="createForm.name" placeholder="如 HC申请审批" />
          </div>
          <div class="form-group">
            <label>权限代码 <span style="color:red">*</span></label>
            <input v-model="createForm.code" placeholder="如 HC_APPLY_APPROVE" />
          </div>
          <div class="form-group">
            <label>说明</label>
            <input v-model="createForm.description" placeholder="权限用途说明（可选）" />
          </div>
          <div class="form-group">
            <label>是否可委托</label>
            <select v-model="createForm.delegable">
              <option :value="true">可委托</option>
              <option :value="false">不可委托</option>
            </select>
          </div>
          <div class="form-group">
            <label>适用角色（逗号分隔）</label>
            <input v-model="createForm.rolesStr" placeholder="如 ROLE_L4,ROLE_L5（可留空）" />
          </div>
          <div class="form-group">
            <label>排序</label>
            <input v-model.number="createForm.sortOrder" type="number" placeholder="数字越小越靠前" />
          </div>
        </div>
        <div class="modal-footer">
          <button class="btn btn-ghost" @click="createVisible = false">取消</button>
          <button class="btn btn-primary" @click="handleCreate">创建</button>
        </div>
      </div>
    </div>

    <!-- 编辑弹窗 -->
    <div v-if="editVisible" class="modal-overlay" @click.self="editVisible = false">
      <div class="modal-panel" style="width:480px">
        <div class="modal-title">编辑权限配置</div>
        <div class="form-grid">
          <div class="form-group">
            <label>权限名称</label>
            <input v-model="editForm.name" disabled />
          </div>
          <div class="form-group">
            <label>权限代码</label>
            <input v-model="editForm.code" disabled />
          </div>
          <div class="form-group">
            <label>说明</label>
            <input v-model="editForm.description" placeholder="权限用途说明" />
          </div>
          <div class="form-group">
            <label>是否可委托</label>
            <select v-model="editForm.delegable">
              <option :value="true">可委托</option>
              <option :value="false">不可委托</option>
            </select>
          </div>
          <div class="form-group">
            <label>适用角色（逗号分隔）</label>
            <input v-model="editForm.rolesStr" placeholder="如 ROLE_L4,ROLE_L5" />
          </div>
        </div>
        <div class="modal-footer">
          <button class="btn btn-ghost" @click="editVisible = false">取消</button>
          <button class="btn btn-primary" @click="handleUpdate">保存</button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue'
import { toast } from '@/utils/toast'
import {
  getDeputyPermCatalog,
  createDeputyPermCatalog,
  updateDeputyPermCatalog,
  deleteDeputyPermCatalog,
} from '@/api/deputy'

const tableData = ref<any[]>([])
const loading = ref(false)

// 新增
const createVisible = ref(false)
const createForm = reactive({
  name: '',
  code: '',
  description: '',
  delegable: true,
  rolesStr: '',
  sortOrder: 0,
})

// 编辑
const editVisible = ref(false)
const editForm = reactive({
  id: 0,
  name: '',
  code: '',
  description: '',
  delegable: true,
  rolesStr: '',
})

async function fetchData() {
  loading.value = true
  try {
    const res = await getDeputyPermCatalog() as any
    tableData.value = Array.isArray(res) ? res : []
  } catch (e: any) {
    toast.error(`加载失败: ${e?.message || e}`)
  } finally {
    loading.value = false
  }
}

function openCreateModal() {
  createForm.name = ''
  createForm.code = ''
  createForm.description = ''
  createForm.delegable = true
  createForm.rolesStr = ''
  createForm.sortOrder = 0
  createVisible.value = true
}

async function handleCreate() {
  if (!createForm.name.trim() || !createForm.code.trim()) {
    toast.error('权限名称和权限代码不能为空')
    return
  }
  const roles = createForm.rolesStr ? createForm.rolesStr.split(',').map(s => s.trim()).filter(Boolean) : []
  try {
    await createDeputyPermCatalog({
      name: createForm.name.trim(),
      code: createForm.code.trim(),
      description: createForm.description.trim(),
      delegable: createForm.delegable,
      roles,
      sortOrder: createForm.sortOrder,
    })
    toast.success('权限配置已创建')
    createVisible.value = false
    fetchData()
  } catch (e: any) {
    toast.error(`创建失败: ${e?.message || e}`)
  }
}

function openEditModal(row: any) {
  editForm.id = row.id
  editForm.name = row.name
  editForm.code = row.code
  editForm.description = row.description || ''
  editForm.delegable = row.delegable
  editForm.rolesStr = (row.roles ?? []).join(', ')
  editVisible.value = true
}

async function handleUpdate() {
  const roles = editForm.rolesStr.split(',').map(s => s.trim()).filter(Boolean)
  try {
    await updateDeputyPermCatalog(editForm.id, {
      delegable: editForm.delegable,
      description: editForm.description,
      roles,
    })
    toast.success('权限配置已更新')
    editVisible.value = false
    fetchData()
  } catch (e: any) {
    toast.error(`更新失败: ${e?.message || e}`)
    editVisible.value = false
  }
}

async function handleDelete(row: any) {
  if (!confirm(`确定删除权限「${row.name}」？`)) return
  try {
    await deleteDeputyPermCatalog(row.id)
    toast.success('已删除')
    fetchData()
  } catch (e: any) {
    toast.error(`删除失败: ${e?.message || e}`)
  }
}

onMounted(fetchData)
</script>

<style scoped>
.btn-danger {
  background: #ff4d4f;
  color: #fff;
  border: none;
}
.btn-danger:hover {
  background: #d9363e;
}
</style>

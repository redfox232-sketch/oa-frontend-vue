<template>
  <div class="page-container">
    <div class="card">
      <div class="card-header">
        <span class="card-title">派遣角色代码</span>
        <button class="btn btn-sm" @click="fetchList">刷新</button>
      </div>

      <div v-if="loading" class="loading-text">加载中...</div>
      <table v-else>
        <thead>
          <tr>
            <th>ID</th>
            <th>角色代码</th>
            <th>角色名称</th>
            <th>序列</th>
            <th>职级范围</th>
            <th>状态</th>
            <th>操作</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="row in tableData" :key="row.id">
            <td>{{ row.id }}</td>
            <td><code>{{ row.roleCode }}</code></td>
            <td>{{ row.roleName }}</td>
            <td>{{ row.sequence }}</td>
            <td>{{ row.gradeRange }}</td>
            <td>
              <span :class="'badge-' + (row.status === 'ACTIVE' ? 'green' : 'default')">
                {{ row.status === 'ACTIVE' ? '启用' : '停用' }}
              </span>
            </td>
            <td>
              <a @click="openEdit(row)">编辑</a>
            </td>
          </tr>
          <tr v-if="tableData.length === 0">
            <td colspan="7" class="empty-state">暂无数据</td>
          </tr>
        </tbody>
      </table>
    </div>

    <!-- 编辑弹窗 -->
    <div v-if="modalVisible" class="modal-overlay" @click.self="modalVisible = false">
      <div class="modal-panel" style="width:520px">
        <div class="modal-title">编辑角色代码</div>
        <div style="padding:16px 0">
          <div class="form-grid">
            <div class="form-group">
              <label>角色代码</label>
              <input type="text" v-model="form.roleCode" />
            </div>
            <div class="form-group">
              <label>角色名称</label>
              <input type="text" v-model="form.roleName" />
            </div>
            <div class="form-group">
              <label>序列</label>
              <input type="text" v-model="form.sequence" />
            </div>
            <div class="form-group">
              <label>职级范围</label>
              <input type="text" v-model="form.gradeRange" />
            </div>
            <div class="form-group">
              <label>状态</label>
              <select v-model="form.status">
                <option value="ACTIVE">启用</option>
                <option value="DISABLED">停用</option>
              </select>
            </div>
          </div>
        </div>
        <div class="modal-footer">
          <button class="btn" @click="modalVisible = false">取消</button>
          <button class="btn btn-primary" @click="handleSave">保存</button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue'
import { toast } from '@/utils/toast'
import { getDispatchRoleCodes, updateDispatchRoleCode } from '@/api/ops'

const loading = ref(false)
const modalVisible = ref(false)

interface RoleCodeRow {
  id: number
  roleCode: string
  roleName: string
  sequence: string
  gradeRange: string
  status: string
}

const tableData = ref<RoleCodeRow[]>([])
const form = reactive<RoleCodeRow>({ id: 0, roleCode: '', roleName: '', sequence: '', gradeRange: '', status: 'ACTIVE' })

async function fetchList() {
  loading.value = true
  try {
    const res = await getDispatchRoleCodes() as any
    const list = Array.isArray(res) ? res : (res?.records ?? [])
    tableData.value = list as RoleCodeRow[]
  } catch (e: any) {
    toast.error(`加载失败: ${e?.message || e}`)
  } finally {
    loading.value = false
  }
}

function openEdit(row: RoleCodeRow) {
  Object.assign(form, { ...row })
  modalVisible.value = true
}

async function handleSave() {
  try {
    await updateDispatchRoleCode(form.id, { ...form })
    toast.success('保存成功')
    modalVisible.value = false
    fetchList()
  } catch {
    toast.error('保存失败')
  }
}

onMounted(fetchList)
</script>

<style scoped>
.page-container { padding: 0; }
.loading-text { text-align: center; padding: 32px; color: #999; }
.empty-state { text-align: center; color: #999; padding: 32px; }
.card-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px; }
.form-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; }
</style>

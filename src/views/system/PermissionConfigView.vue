<template>
  <div class="page-container">
    <div class="card">
      <div class="card-title" style="margin-bottom:12px">权限配置</div>
      <table>
        <thead>
          <tr>
            <th style="width:60px">ID</th>
            <th style="width:140px">权限代码</th>
            <th style="width:120px">权限名称</th>
            <th style="width:100px">所属模块</th>
            <th style="width:80px">是否启用</th>
            <th style="width:100px">操作</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="row in list" :key="row.id">
            <td>{{ row.id }}</td>
            <td style="font-family:monospace">{{ row.code }}</td>
            <td>{{ row.name }}</td>
            <td>{{ row.module }}</td>
            <td>
              <span :class="row.enabled ? 'badge-green' : 'badge-red'">
                {{ row.enabled ? '启用' : '禁用' }}
              </span>
            </td>
            <td>
              <button class="btn btn-sm" @click="openEdit(row)">编辑</button>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <!-- 编辑弹窗 -->
    <div v-if="showModal" class="modal-overlay" @click.self="showModal = false">
      <div class="modal-panel" style="width:460px">
        <div class="modal-title">编辑权限</div>
        <div class="form-grid">
          <div class="form-group">
            <label>权限代码</label>
            <input v-model="editForm.code" disabled style="width:100%" />
          </div>
          <div class="form-group">
            <label>权限名称</label>
            <input v-model="editForm.name" style="width:100%" />
          </div>
          <div class="form-group">
            <label>所属模块</label>
            <input v-model="editForm.module" style="width:100%" />
          </div>
          <div class="form-group">
            <label>是否启用</label>
            <select v-model="editForm.enabled" style="width:100%">
              <option :value="true">启用</option>
              <option :value="false">禁用</option>
            </select>
          </div>
        </div>
        <div class="modal-footer">
          <button class="btn" @click="showModal = false">取消</button>
          <button class="btn btn-primary" @click="handleSave">保存</button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive } from 'vue'
import { getPermissionConfig, updatePermissionConfig } from '@/api/security'
import { toast } from '@/utils/toast'

interface PermRow {
  id: number
  code: string
  name: string
  module: string
  enabled: boolean
}

const showModal = ref(false)
const editForm = reactive<PermRow>({ id: 0, code: '', name: '', module: '', enabled: true })
let editingRow: PermRow | null = null

/* ---- 数据 ---- */
const list = ref<PermRow[]>([])

const openEdit = (row: PermRow) => {
  editingRow = row
  Object.assign(editForm, row)
  showModal.value = true
}

const handleSave = async () => {
  try {
    await updatePermissionConfig({
      id: editForm.id,
      name: editForm.name,
      module: editForm.module,
      enabled: editForm.enabled,
    })
    toast.success('保存成功')
  } catch (e: any) {
    toast.error(`保存失败: ${e?.message || e}`)
  }
  showModal.value = false
}

/* ---- 初始化 ---- */
const fetchList = async () => {
  try {
    const res = await getPermissionConfig()
    if (res && Array.isArray(res)) {
      list.value = res
    }
  } catch (e: any) {
    toast.error(`加载失败: ${e?.message || e}`)
  }
}
fetchList()
</script>

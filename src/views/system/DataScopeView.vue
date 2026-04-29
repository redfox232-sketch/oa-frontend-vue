<template>
  <div>
    <!-- 页面标题 -->
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:20px">
      <div>
        <h2 style="font-size:18px;font-weight:700;color:var(--text);margin:0">数据范围配置</h2>
        <p style="font-size:13px;color:var(--text2);margin-top:4px">管理各角色的数据访问范围策略</p>
      </div>
    </div>

    <!-- 数据表格 -->
    <div class="card">
      <div class="card-title" style="display:flex;justify-content:space-between;align-items:center">
        <span>数据范围列表</span>
        <span style="font-size:13px;color:var(--text2)">共 {{ tableData.length }} 条</span>
      </div>
      <table>
        <thead>
          <tr>
            <th style="width:60px">ID</th>
            <th>角色名称</th>
            <th style="width:160px">数据范围类型</th>
            <th>部门列表</th>
            <th style="width:160px">创建时间</th>
            <th style="width:100px">操作</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="row in tableData" :key="row.id">
            <td>{{ row.id }}</td>
            <td>{{ row.roleName }}</td>
            <td>
              <span :class="'badge-' + scopeBadge[row.scopeType]">{{ scopeText[row.scopeType] }}</span>
            </td>
            <td>
              <template v-if="row.departments && row.departments.length > 0">
                <span
                  v-for="dept in row.departments"
                  :key="dept"
                  class="badge-gray"
                  style="margin-right:4px"
                >{{ dept }}</span>
              </template>
              <span v-else style="color:var(--text3)">—</span>
            </td>
            <td>{{ row.createdAt }}</td>
            <td>
              <button class="btn btn-sm btn-primary" @click="openEditModal(row)">编辑</button>
            </td>
          </tr>
          <tr v-if="tableData.length === 0">
            <td colspan="6">
              <div class="empty-state">暂无数据范围配置</div>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <!-- 编辑弹窗 -->
    <div v-if="editVisible" class="modal-overlay" @click.self="editVisible = false">
      <div class="modal-panel" style="width:520px">
        <div class="modal-title">编辑数据范围</div>
        <div class="form-grid">
          <div class="form-group">
            <label>角色名称</label>
            <input v-model="editForm.roleName" disabled />
          </div>
          <div class="form-group">
            <label>数据范围类型</label>
            <select v-model="editForm.scopeType">
              <option value="ALL">全部数据</option>
              <option value="DEPT">本部门</option>
              <option value="DEPT_AND_CHILD">部门及子部门</option>
              <option value="CUSTOM">自定义</option>
              <option value="SELF">仅本人</option>
            </select>
          </div>
          <div class="form-group" style="grid-column:1/-1" v-if="editForm.scopeType === 'CUSTOM'">
            <label>部门列表（逗号分隔）</label>
            <input v-model="editForm.departmentsStr" placeholder="如 技术中心,产品中心,运营序列" />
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
import { getDataScopes, updateDataScope } from '@/api/security'

const tableData = ref<any[]>([])
const editVisible = ref(false)
const editForm = reactive({
  id: 0,
  roleName: '',
  scopeType: 'ALL',
  departmentsStr: '',
})

const scopeBadge: Record<string, string> = {
  ALL: 'blue',
  DEPT: 'green',
  DEPT_AND_CHILD: 'gold',
  CUSTOM: 'purple',
  SELF: 'gray',
}
const scopeText: Record<string, string> = {
  ALL: '全部数据',
  DEPT: '本部门',
  DEPT_AND_CHILD: '部门及子部门',
  CUSTOM: '自定义',
  SELF: '仅本人',
}


async function fetchData() {
  try {
    const res = await getDataScopes()
    if (Array.isArray(res) && res.length > 0) {
      tableData.value = res
    } else {
      tableData.value = []
    }
  } catch (e: any) {
      toast.error(`加载失败: ${e?.message || e}`)
  }
}

function openEditModal(row: any) {
  editForm.id = row.id
  editForm.roleName = row.roleName
  editForm.scopeType = row.scopeType
  editForm.departmentsStr = (row.departments || []).join(', ')
  editVisible.value = true
}

async function handleUpdate() {
  const departments = editForm.scopeType === 'CUSTOM'
    ? editForm.departmentsStr.split(',').map(s => s.trim()).filter(Boolean)
    : []
  try {
    await updateDataScope(editForm.id, {
      scopeType: editForm.scopeType,
      departments,
    })
    toast.success('数据范围已更新')
    editVisible.value = false
    fetchData()
  } catch (e: any) {
    toast.error(`更新失败: ${e?.message || e}`)
  }
}

onMounted(fetchData)
</script>

<style scoped>
/* 页面无额外特有样式 */
</style>

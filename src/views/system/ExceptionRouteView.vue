<template>
  <div>
    <!-- 页面标题 -->
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:20px">
      <div>
        <h2 style="font-size:18px;font-weight:700;color:var(--text);margin:0">异常路由管理</h2>
        <p style="font-size:13px;color:var(--text2);margin-top:4px">配置系统异常路由的跳转规则与启停状态</p>
      </div>
      <div style="display:flex;gap:8px">
        <button class="btn btn-primary" @click="handleAdd">+ 新建路由规则</button>
      </div>
    </div>

    <!-- 数据表格 -->
    <div class="card">
      <div class="card-title" style="display:flex;justify-content:space-between;align-items:center">
        <span>异常路由列表</span>
        <span style="font-size:13px;color:var(--text2)">共 {{ tableData.length }} 条</span>
      </div>
      <table>
        <thead>
          <tr>
            <th style="width:60px">ID</th>
            <th>路由路径</th>
            <th style="width:120px">异常类型</th>
            <th>跳转目标</th>
            <th style="width:90px">是否启用</th>
            <th style="width:160px">创建时间</th>
            <th style="width:140px">操作</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="row in tableData" :key="row.id">
            <td>{{ row.id }}</td>
            <td><code style="font-size:12px;background:var(--bg2,#f5f5f5);padding:2px 6px;border-radius:3px">{{ row.routePath }}</code></td>
            <td>
              <span :class="'badge-' + typeBadge[row.exceptionType]">{{ typeText[row.exceptionType] }}</span>
            </td>
            <td><code style="font-size:12px;background:var(--bg2,#f5f5f5);padding:2px 6px;border-radius:3px">{{ row.redirectTarget }}</code></td>
            <td>
              <span :class="row.enabled ? 'badge-green' : 'badge-gray'">
                {{ row.enabled ? '启用' : '禁用' }}
              </span>
            </td>
            <td>{{ row.createdAt }}</td>
            <td style="display:flex;gap:6px">
              <button class="btn btn-sm btn-primary" @click="openEditModal(row)">编辑</button>
              <button
                class="btn btn-sm"
                :class="row.enabled ? 'btn-red' : 'btn-green'"
                @click="toggleEnabled(row)"
              >{{ row.enabled ? '禁用' : '启用' }}</button>
            </td>
          </tr>
          <tr v-if="tableData.length === 0">
            <td colspan="7">
              <div class="empty-state">暂无异常路由配置</div>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <!-- 编辑弹窗 -->
    <div v-if="editVisible" class="modal-overlay" @click.self="editVisible = false">
      <div class="modal-panel" style="width:480px">
        <div class="modal-title">{{ editForm.id ? '编辑路由规则' : '新建路由规则' }}</div>
        <div class="form-grid">
          <div class="form-group">
            <label>路由路径</label>
            <input v-model="editForm.routePath" placeholder="如 /api/salary/*" />
          </div>
          <div class="form-group">
            <label>异常类型</label>
            <select v-model="editForm.exceptionType">
              <option value="403">403 无权限</option>
              <option value="404">404 未找到</option>
              <option value="500">500 服务异常</option>
              <option value="MAINTENANCE">维护中</option>
            </select>
          </div>
          <div class="form-group">
            <label>跳转目标</label>
            <input v-model="editForm.redirectTarget" placeholder="如 /error/403" />
          </div>
          <div class="form-group">
            <label>是否启用</label>
            <select v-model="editForm.enabled">
              <option :value="true">启用</option>
              <option :value="false">禁用</option>
            </select>
          </div>
        </div>
        <div class="modal-footer">
          <button class="btn btn-ghost" @click="editVisible = false">取消</button>
          <button class="btn btn-primary" @click="handleSave">保存</button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue'
import { toast } from '@/utils/toast'
import { http } from '@/utils/request'

const tableData = ref<any[]>([])
const editVisible = ref(false)
const editForm = reactive({
  id: 0 as number | null,
  routePath: '',
  exceptionType: '403',
  redirectTarget: '',
  enabled: true,
})

const typeBadge: Record<string, string> = {
  '403': 'red',
  '404': 'gold',
  '500': 'purple',
  MAINTENANCE: 'blue',
}
const typeText: Record<string, string> = {
  '403': '403 无权限',
  '404': '404 未找到',
  '500': '500 服务异常',
  MAINTENANCE: '维护中',
}


function fetchData() {
  http.get<any[]>('/system/exception-routes').then(res => {
    tableData.value = Array.isArray(res) ? res : []
  }).catch((e: any) => {
    toast.error(`加载失败: ${e?.message || e}`)
  })
}

function handleAdd() {
  editForm.id = null
  editForm.routePath = ''
  editForm.exceptionType = '403'
  editForm.redirectTarget = ''
  editForm.enabled = true
  editVisible.value = true
}

function openEditModal(row: any) {
  editForm.id = row.id
  editForm.routePath = row.routePath
  editForm.exceptionType = row.exceptionType
  editForm.redirectTarget = row.redirectTarget
  editForm.enabled = row.enabled
  editVisible.value = true
}

async function handleSave() {
  if (!editForm.routePath || !editForm.redirectTarget) {
    toast.warning('请填写路由路径和跳转目标')
    return
  }
  try {
    if (editForm.id) {
      await http.put(`/system/exception-routes/${editForm.id}`, {
        routePath: editForm.routePath,
        exceptionType: editForm.exceptionType,
        redirectTarget: editForm.redirectTarget,
        enabled: editForm.enabled,
      })
      toast.success('路由规则已更新')
    } else {
      await http.post('/system/exception-routes', {
        routePath: editForm.routePath,
        exceptionType: editForm.exceptionType,
        redirectTarget: editForm.redirectTarget,
        enabled: editForm.enabled,
      })
      toast.success('路由规则已创建')
    }
    editVisible.value = false
    fetchData()
  } catch (e: any) {
    toast.error(`保存失败: ${e?.message || e}`)
  }
}

async function toggleEnabled(row: any) {
  try {
    await http.put(`/system/exception-routes/${row.id}`, { enabled: !row.enabled })
    row.enabled = !row.enabled
    toast.success(`已${row.enabled ? '启用' : '禁用'}该路由规则`)
  } catch (e: any) {
    toast.error(`操作失败: ${e?.message || e}`)
  }
}

onMounted(fetchData)
</script>

<style scoped>
/* 页面无额外特有样式 */
</style>

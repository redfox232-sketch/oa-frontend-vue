<template>
  <div class="page-container">
    <div class="card" style="margin-bottom:16px;padding:12px 16px">
      <div style="display:flex;gap:8px;align-items:center">
        <button class="btn btn-primary" @click="openAdd(null)">新增菜单</button>
        <button class="btn" @click="fetchTree">刷新</button>
      </div>
    </div>

    <div class="card">
      <div class="card-body">
        <div v-if="loading" class="loading-text">加载中...</div>
        <table v-else class="table">
          <thead>
            <tr>
              <th style="width:200px">菜单名称</th>
              <th style="width:80px">类型</th>
              <th>路由路径</th>
              <th>权限标识</th>
              <th style="width:60px">图标</th>
              <th style="width:60px">排序</th>
              <th style="width:70px">显示</th>
              <th style="width:70px">状态</th>
              <th style="width:200px">操作</th>
            </tr>
          </thead>
          <tbody>
            <template v-for="menu in treeData" :key="menu.id">
              <!-- 一级菜单 -->
              <tr>
                <td>
                  <span style="cursor:pointer;user-select:none" @click="toggleExpand(menu.id!)">
                    {{ expandedKeys.includes(menu.id!) ? '▼' : '▶' }}
                  </span>
                  {{ menu.menuName }}
                </td>
                <td><span :class="'badge-' + typeColorClass[menu.menuType]">{{ typeText[menu.menuType] }}</span></td>
                <td>{{ menu.path }}</td>
                <td>{{ menu.permission }}</td>
                <td>{{ menu.icon }}</td>
                <td>{{ menu.sortOrder }}</td>
                <td><span :class="menu.visible === 0 ? 'badge-green' : 'badge-gray'">{{ menu.visible === 0 ? '显示' : '隐藏' }}</span></td>
                <td><span :class="menu.status === 0 ? 'badge-green' : 'badge-red'">{{ menu.status === 0 ? '启用' : '停用' }}</span></td>
                <td style="display:flex;gap:8px">
                  <a href="javascript:;" style="color:#1677ff" @click="openAdd(menu)">添加子菜单</a>
                  <a href="javascript:;" style="color:#1677ff" @click="openEdit(menu)">编辑</a>
                  <a href="javascript:;" style="color:#ff4d4f" @click="handleDelete(menu.id!)">删除</a>
                </td>
              </tr>
              <!-- 二级菜单 -->
              <template v-if="expandedKeys.includes(menu.id!) && menu.children?.length">
                <tr v-for="child in menu.children" :key="child.id">
                  <td style="padding-left:32px">{{ child.menuName }}</td>
                  <td><span :class="'badge-' + typeColorClass[child.menuType]">{{ typeText[child.menuType] }}</span></td>
                  <td>{{ child.path }}</td>
                  <td>{{ child.permission }}</td>
                  <td>{{ child.icon }}</td>
                  <td>{{ child.sortOrder }}</td>
                  <td><span :class="child.visible === 0 ? 'badge-green' : 'badge-gray'">{{ child.visible === 0 ? '显示' : '隐藏' }}</span></td>
                  <td><span :class="child.status === 0 ? 'badge-green' : 'badge-red'">{{ child.status === 0 ? '启用' : '停用' }}</span></td>
                  <td style="display:flex;gap:8px">
                    <a href="javascript:;" style="color:#1677ff" @click="openAdd(child)">添加子菜单</a>
                    <a href="javascript:;" style="color:#1677ff" @click="openEdit(child)">编辑</a>
                    <a href="javascript:;" style="color:#ff4d4f" @click="handleDelete(child.id!)">删除</a>
                  </td>
                </tr>
              </template>
            </template>
          </tbody>
        </table>
      </div>
    </div>

    <!-- 新增/编辑弹窗 -->
    <div v-if="modalVisible" class="modal-overlay" @click.self="modalVisible = false">
      <div class="modal-panel" style="width:600px">
        <div class="modal-header">
          <span>{{ editingRecord ? '编辑菜单' : '新增菜单' }}</span>
          <button class="btn-close" @click="modalVisible = false">&times;</button>
        </div>
        <div class="modal-body">
          <div class="form-group">
            <label>菜单类型 <span style="color:red">*</span></label>
            <div style="display:flex;gap:16px">
              <label style="display:flex;align-items:center;gap:4px;cursor:pointer"><input type="radio" v-model="form.menuType" value="M" /> 目录</label>
              <label style="display:flex;align-items:center;gap:4px;cursor:pointer"><input type="radio" v-model="form.menuType" value="C" /> 菜单</label>
              <label style="display:flex;align-items:center;gap:4px;cursor:pointer"><input type="radio" v-model="form.menuType" value="F" /> 按钮</label>
            </div>
          </div>
          <div class="form-group"><label>菜单名称 <span style="color:red">*</span></label><input v-model="form.menuName" placeholder="请输入菜单名称" /></div>
          <div class="form-group" v-if="form.menuType !== 'F'"><label>路由路径</label><input v-model="form.path" placeholder="例如：/system/users" /></div>
          <div class="form-group" v-if="form.menuType === 'C'"><label>组件路径</label><input v-model="form.component" placeholder="例如：system/UserManageView" /></div>
          <div class="form-group"><label>权限标识</label><input v-model="form.permission" placeholder="例如：system:user:list" /></div>
          <div class="form-group"><label>图标</label><input v-model="form.icon" placeholder="菜单图标（Emoji或图标名）" /></div>
          <div class="form-group"><label>排序</label><input v-model.number="form.sortOrder" type="number" min="0" /></div>
          <div class="form-group">
            <label>是否显示</label>
            <div style="display:flex;gap:16px">
              <label style="display:flex;align-items:center;gap:4px;cursor:pointer"><input type="radio" v-model="form.visible" :value="0" /> 显示</label>
              <label style="display:flex;align-items:center;gap:4px;cursor:pointer"><input type="radio" v-model="form.visible" :value="1" /> 隐藏</label>
            </div>
          </div>
          <div class="form-group">
            <label>状态</label>
            <div style="display:flex;gap:16px">
              <label style="display:flex;align-items:center;gap:4px;cursor:pointer"><input type="radio" v-model="form.status" :value="0" /> 启用</label>
              <label style="display:flex;align-items:center;gap:4px;cursor:pointer"><input type="radio" v-model="form.status" :value="1" /> 停用</label>
            </div>
          </div>
        </div>
        <div class="modal-footer">
          <button class="btn" @click="modalVisible = false">取消</button>
          <button class="btn btn-primary" @click="handleSubmit" :disabled="submitting">{{ submitting ? '提交中...' : '确定' }}</button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue'
import { toast } from '@/utils/toast'
import { getMenuTree, createMenu, updateMenu, deleteMenu } from '@/api/system'
import type { SysMenu } from '@/api/system'

const loading = ref(false)
const submitting = ref(false)
const modalVisible = ref(false)
const treeData = ref<SysMenu[]>([])
const expandedKeys = ref<number[]>([])
const editingRecord = ref<SysMenu | null>(null)

const form = reactive<SysMenu>({
  menuName: '',
  menuType: 'C',
  path: '',
  component: '',
  icon: '',
  permission: '',
  sortOrder: 0,
  visible: 0,
  status: 0,
})

const typeColorClass: Record<string, string> = { M: 'blue', C: 'green', F: 'orange' }
const typeText: Record<string, string> = { M: '目录', C: '菜单', F: '按钮' }

async function fetchTree() {
  loading.value = true
  try {
    const data = await getMenuTree()
    treeData.value = data as unknown as SysMenu[]
    expandedKeys.value = (data as unknown as SysMenu[]).filter(m => m.menuType === 'M').map(m => m.id!).filter(Boolean)
  } catch (e: any) {
      toast.error(`加载失败: ${e?.message || e}`)
  } finally {
    loading.value = false
  }
}

function toggleExpand(id: number) {
  const idx = expandedKeys.value.indexOf(id)
  if (idx >= 0) expandedKeys.value.splice(idx, 1)
  else expandedKeys.value.push(id)
}

function resetForm(parentRecord: SysMenu | null = null) {
  Object.assign(form, {
    menuName: '', menuType: 'C', path: '', component: '',
    icon: '', permission: '', sortOrder: 0, visible: 0, status: 0,
    parentId: parentRecord?.id,
  })
}

function openAdd(parent: SysMenu | null) {
  editingRecord.value = null
  resetForm(parent)
  modalVisible.value = true
}

function openEdit(record: SysMenu) {
  editingRecord.value = record
  Object.assign(form, { ...record })
  modalVisible.value = true
}

async function handleSubmit() {
  if (!form.menuName || !form.menuType) { toast.warning('请填写必填项'); return }
  submitting.value = true
  try {
    if (editingRecord.value?.id) {
      await updateMenu(editingRecord.value.id, { ...form })
      toast.success('菜单已更新')
    } else {
      await createMenu({ ...form })
      toast.success('菜单已创建')
    }
    modalVisible.value = false
    await fetchTree()
  } catch {
    toast.error('操作失败，请重试')
  } finally {
    submitting.value = false
  }
}

async function handleDelete(id: number) {
  if (!confirm('确定删除该菜单？')) return
  try {
    await deleteMenu(id)
    toast.success('已删除')
    await fetchTree()
  } catch {
    toast.error('删除失败，请检查是否存在子菜单')
  }
}

onMounted(fetchTree)
</script>

<style scoped>
.page-container { padding: 0; }
.loading-text { text-align: center; padding: 40px; color: #999; }
</style>

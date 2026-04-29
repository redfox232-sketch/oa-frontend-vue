<template>
  <div class="page-container">
    <div class="card">
      <div class="card-header">
        <span class="card-title">花名管理</span>
        <div style="display:flex;gap:8px">
          <button class="btn btn-primary btn-sm" @click="openCreate">新建花名</button>
          <button class="btn btn-sm" @click="fetchList">刷新</button>
        </div>
      </div>

      <div v-if="loading" class="loading-text">加载中...</div>
      <table v-else>
        <thead>
          <tr>
            <th>ID</th>
            <th>工号</th>
            <th>当前花名</th>
            <th>历史花名</th>
            <th>变更日期</th>
            <th>操作</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="row in tableData" :key="row.id">
            <td>{{ row.id }}</td>
            <td>{{ row.empNo }}</td>
            <td><strong>{{ row.currentAlias }}</strong></td>
            <td>{{ row.historyAliases }}</td>
            <td>{{ row.changedAt }}</td>
            <td>
              <a style="color:#ff4d4f" @click="handleDelete(row)">删除</a>
            </td>
          </tr>
          <tr v-if="tableData.length === 0">
            <td colspan="6" class="empty-state">暂无数据</td>
          </tr>
        </tbody>
      </table>
    </div>

    <!-- 新建花名 Modal -->
    <div v-if="modalVisible" class="modal-overlay" @click.self="modalVisible = false">
      <div class="modal-panel" style="width:460px">
        <div class="modal-title">新建花名</div>
        <div style="padding:16px 0">
          <div class="form-group">
            <label>工号</label>
            <input type="text" v-model="form.empNo" placeholder="请输入工号" />
          </div>
          <div class="form-group" style="margin-top:12px">
            <label>花名</label>
            <input type="text" v-model="form.alias" placeholder="请输入花名" />
          </div>
        </div>
        <div class="modal-footer">
          <button class="btn" @click="modalVisible = false">取消</button>
          <button class="btn btn-primary" @click="handleCreate">确定</button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue'
import { toast } from '@/utils/toast'
import { getAliasList, createAlias, deleteAlias } from '@/api/ops'

const loading = ref(false)
const modalVisible = ref(false)

interface AliasRow {
  id: number
  empNo: string
  currentAlias: string
  historyAliases: string
  changedAt: string
}

const tableData = ref<AliasRow[]>([])
const form = reactive({ empNo: '', alias: '' })

async function fetchList() {
  loading.value = true
  try {
    const res = await getAliasList() as any
    const list = Array.isArray(res) ? res : (res?.records ?? [])
    tableData.value = list as AliasRow[]
  } catch (e: any) {
      toast.error(`加载失败: ${e?.message || e}`)
  } finally {
    loading.value = false
  }
}

function openCreate() {
  form.empNo = ''
  form.alias = ''
  modalVisible.value = true
}

async function handleCreate() {
  if (!form.empNo || !form.alias) { toast.warning('请填写完整信息'); return }
  try {
    await createAlias({ empNo: form.empNo, alias: form.alias })
    toast.success('花名创建成功')
    modalVisible.value = false
    fetchList()
  } catch {
    toast.error('创建失败')
  }
}

async function handleDelete(row: AliasRow) {
  if (!confirm(`确定删除 ${row.currentAlias} 的花名记录？`)) return
  try {
    await deleteAlias(row.id)
    toast.success('已删除')
    fetchList()
  } catch {
    toast.error('删除失败')
  }
}

onMounted(fetchList)
</script>

<style scoped>
.page-container { padding: 0; }
.loading-text { text-align: center; padding: 32px; color: #999; }
.empty-state { text-align: center; color: #999; padding: 32px; }
.card-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px; }
</style>

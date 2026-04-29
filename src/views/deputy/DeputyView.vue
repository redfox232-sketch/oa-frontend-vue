<template>
  <div>
    <!-- 页面标题 -->
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:20px">
      <div>
        <h2 style="font-size:18px;font-weight:700;color:var(--text);margin:0">副职管理</h2>
        <p style="font-size:13px;color:var(--text2);margin-top:4px">管理权限委托令牌，支持创建与撤销</p>
      </div>
      <div style="display:flex;gap:8px">
        <button class="btn btn-primary" @click="openCreateModal">+ 新建委托</button>
      </div>
    </div>

    <!-- 数据表格 -->
    <div class="card">
      <div class="card-title" style="display:flex;justify-content:space-between;align-items:center">
        <span>委托令牌列表</span>
        <span style="font-size:13px;color:var(--text2)">共 {{ tableData.length }} 条</span>
      </div>
      <table>
        <thead>
          <tr>
            <th style="width:60px">ID</th>
            <th>委托人</th>
            <th>被委托人</th>
            <th>权限范围</th>
            <th style="width:110px">开始日期</th>
            <th style="width:110px">过期日期</th>
            <th style="width:80px">状态</th>
            <th style="width:100px">操作</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="row in tableData" :key="row.id">
            <td>{{ row.id }}</td>
            <td>{{ row.grantor }}</td>
            <td>{{ row.grantee }}</td>
            <td>
              <span
                v-for="scope in row.scopes"
                :key="scope"
                class="badge-blue"
                style="margin-right:4px"
              >{{ scope }}</span>
            </td>
            <td>{{ row.startDate }}</td>
            <td>{{ row.expireDate }}</td>
            <td>
              <span :class="'badge-' + statusBadge[row.status]">{{ statusText[row.status] }}</span>
            </td>
            <td>
              <button
                v-if="row.status === 'ACTIVE'"
                class="btn btn-red btn-sm"
                @click="handleRevoke(row)"
              >撤销</button>
              <span v-else style="color:var(--text3);font-size:12px">—</span>
            </td>
          </tr>
          <tr v-if="tableData.length === 0">
            <td colspan="8">
              <div class="empty-state">暂无委托记录</div>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <!-- 新建委托弹窗 -->
    <div v-if="createVisible" class="modal-overlay" @click.self="createVisible = false">
      <div class="modal-panel" style="width:520px">
        <div class="modal-title">新建委托</div>
        <div class="form-grid">
          <div class="form-group">
            <label>委托人工号</label>
            <input v-model="form.grantorId" placeholder="请输入委托人工号" />
          </div>
          <div class="form-group">
            <label>委托人花名</label>
            <input v-model="form.grantor" placeholder="请输入花名" />
          </div>
          <div class="form-group">
            <label>被委托人工号</label>
            <input v-model="form.granteeId" placeholder="请输入被委托人工号" />
          </div>
          <div class="form-group">
            <label>被委托人花名</label>
            <input v-model="form.grantee" placeholder="请输入花名" />
          </div>
          <div class="form-group" style="grid-column:1/-1">
            <label>权限范围（逗号分隔）</label>
            <input v-model="form.scopesStr" placeholder="如 approval:leave,approval:expense" />
          </div>
          <div class="form-group">
            <label>开始日期</label>
            <input v-model="form.startDate" type="date" />
          </div>
          <div class="form-group">
            <label>过期日期</label>
            <input v-model="form.expireDate" type="date" />
          </div>
        </div>
        <div class="modal-footer">
          <button class="btn btn-ghost" @click="createVisible = false">取消</button>
          <button class="btn btn-primary" @click="handleCreate">确认提交</button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue'
import { toast } from '@/utils/toast'
import { getDeputyTokens, createDeputyToken, revokeDeputyToken } from '@/api/deputy'

const tableData = ref<any[]>([])
const createVisible = ref(false)

const statusBadge: Record<string, string> = {
  ACTIVE: 'green',
  PENDING: 'gold',
  EXPIRED: 'gray',
  REVOKED: 'red',
}
const statusText: Record<string, string> = {
  ACTIVE: '生效中',
  PENDING: '待生效',
  EXPIRED: '已过期',
  REVOKED: '已撤销',
}

const form = reactive({
  grantorId: '',
  grantor: '',
  granteeId: '',
  grantee: '',
  scopesStr: '',
  startDate: '',
  expireDate: '',
})

async function fetchData() {
  try {
    const res = await getDeputyTokens() as any
    const list = Array.isArray(res) ? res : (res?.tokens ?? res?.records ?? [])
    tableData.value = Array.isArray(list) ? list : []
  } catch (e: any) {
      toast.error(`加载失败: ${e?.message || e}`)
  }
}

function openCreateModal() {
  form.grantorId = ''
  form.grantor = ''
  form.granteeId = ''
  form.grantee = ''
  form.scopesStr = ''
  form.startDate = ''
  form.expireDate = ''
  createVisible.value = true
}

async function handleCreate() {
  if (!form.grantorId || !form.granteeId || !form.scopesStr) {
    toast.warning('请填写必要字段')
    return
  }
  const scopes = form.scopesStr.split(',').map(s => s.trim()).filter(Boolean)
  try {
    await createDeputyToken({
      grantorId: form.grantorId,
      granteeId: form.granteeId,
      scopes,
      startDate: form.startDate,
      expireDate: form.expireDate,
    })
    toast.success('委托创建成功')
    createVisible.value = false
    fetchData()
  } catch (e: any) {
    toast.error(`创建失败: ${e?.message || e}`)
    createVisible.value = false
  }
}

async function handleRevoke(row: any) {
  if (!confirm(`确认撤销 ${row.grantor} → ${row.grantee} 的委托？`)) return
  try {
    await revokeDeputyToken(row.id)
    toast.success('委托已撤销')
    fetchData()
  } catch (e: any) {
    toast.error(`撤销失败: ${e?.message || e}`)
  }
}

onMounted(fetchData)
</script>

<style scoped>
/* 页面无额外特有样式 */
</style>

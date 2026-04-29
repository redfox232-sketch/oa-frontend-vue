<template>
  <div>
    <!-- 页面标题 -->
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:20px">
      <div>
        <h2 style="font-size:18px;font-weight:700;color:var(--text);margin:0">派驻管理</h2>
        <p style="font-size:13px;color:var(--text2);margin-top:4px">管理人员跨部门派驻、借调与召回</p>
      </div>
      <div style="display:flex;gap:8px">
        <button class="btn btn-primary" @click="openCreateModal">+ 新建派驻</button>
      </div>
    </div>

    <!-- 数据表格 -->
    <div class="card">
      <div class="card-title" style="display:flex;justify-content:space-between;align-items:center">
        <span>派驻记录</span>
        <span style="font-size:13px;color:var(--text2)">共 {{ tableData.length }} 条</span>
      </div>
      <table>
        <thead>
          <tr>
            <th style="width:60px">ID</th>
            <th>派驻人员</th>
            <th>来源部门</th>
            <th>目标部门</th>
            <th>岗位代码</th>
            <th style="width:110px">开始日期</th>
            <th style="width:110px">结束日期</th>
            <th style="width:80px">状态</th>
            <th style="width:120px">操作</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="row in tableData" :key="row.id">
            <td>{{ row.id }}</td>
            <td>{{ row.employeeName }}</td>
            <td>{{ row.sourceDept }}</td>
            <td>{{ row.targetDept }}</td>
            <td>{{ row.positionCode }}</td>
            <td>{{ row.startDate }}</td>
            <td>{{ row.endDate }}</td>
            <td>
              <span :class="'badge-' + statusBadge[row.status]">{{ statusText[row.status] }}</span>
            </td>
            <td>
              <button
                v-if="row.status === 'ACTIVE'"
                class="btn btn-red btn-sm"
                @click="handleRecall(row)"
              >召回</button>
              <span v-else style="color:var(--text3);font-size:12px">—</span>
            </td>
          </tr>
          <tr v-if="tableData.length === 0">
            <td colspan="9">
              <div class="empty-state">暂无派驻记录</div>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <!-- 新建派驻弹窗 -->
    <div v-if="createVisible" class="modal-overlay" @click.self="createVisible = false">
      <div class="modal-panel" style="width:520px">
        <div class="modal-title">新建派驻</div>
        <div class="form-grid">
          <div class="form-group">
            <label>派驻人员工号</label>
            <input v-model="form.employeeId" placeholder="请输入工号" />
          </div>
          <div class="form-group">
            <label>派驻人员姓名</label>
            <input v-model="form.employeeName" placeholder="请输入花名" />
          </div>
          <div class="form-group">
            <label>来源部门</label>
            <input v-model="form.sourceDept" placeholder="请输入来源部门" />
          </div>
          <div class="form-group">
            <label>目标部门</label>
            <input v-model="form.targetDept" placeholder="请输入目标部门" />
          </div>
          <div class="form-group">
            <label>岗位代码</label>
            <input v-model="form.positionCode" placeholder="如 Y-L4B2" />
          </div>
          <div class="form-group">
            <label>开始日期</label>
            <input v-model="form.startDate" type="date" />
          </div>
          <div class="form-group">
            <label>结束日期</label>
            <input v-model="form.endDate" type="date" />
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
import { getDeployments, createDeployment, recallDeployment } from '@/api/deployment'

const tableData = ref<any[]>([])
const createVisible = ref(false)

const statusBadge: Record<string, string> = {
  ACTIVE: 'green',
  PENDING: 'gold',
  EXPIRED: 'gray',
  RECALLED: 'red',
}
const statusText: Record<string, string> = {
  ACTIVE: '派驻中',
  PENDING: '待生效',
  EXPIRED: '已过期',
  RECALLED: '已召回',
}

const form = reactive({
  employeeId: '',
  employeeName: '',
  sourceDept: '',
  targetDept: '',
  positionCode: '',
  startDate: '',
  endDate: '',
})

async function fetchData() {
  try {
    const res = await getDeployments() as any
    const list = Array.isArray(res) ? res : (res?.records ?? res?.roleCodes ?? [])
    tableData.value = Array.isArray(list) ? list : []
  } catch (e: any) {
      toast.error(`加载失败: ${e?.message || e}`)
  }
}

function openCreateModal() {
  form.employeeId = ''
  form.employeeName = ''
  form.sourceDept = ''
  form.targetDept = ''
  form.positionCode = ''
  form.startDate = ''
  form.endDate = ''
  createVisible.value = true
}

async function handleCreate() {
  if (!form.employeeId || !form.targetDept || !form.startDate) {
    toast.warning('请填写必要字段')
    return
  }
  try {
    await createDeployment({ ...form })
    toast.success('派驻创建成功')
    createVisible.value = false
    fetchData()
  } catch (e: any) {
    toast.error(`创建失败: ${e?.message || e}`)
    createVisible.value = false
  }
}

async function handleRecall(row: any) {
  if (!confirm(`确认召回 ${row.employeeName} 的派驻？`)) return
  try {
    await recallDeployment(row.id)
    toast.success('召回成功')
    fetchData()
  } catch (e: any) {
    toast.error(`召回失败: ${e?.message || e}`)
  }
}

onMounted(fetchData)
</script>

<style scoped>
/* 页面无额外特有样式 */
</style>

<template>
  <div class="page-container">
    <!-- 导出配置 -->
    <div class="card">
      <div class="card-title">花名册导出</div>
      <form @submit.prevent="handleExport">
        <div class="form-grid" style="grid-template-columns:1fr 1fr 1fr">
          <div class="form-group">
            <label>导出范围 <span class="text-red">*</span></label>
            <select v-model="exportConfig.scope" required>
              <option value="" disabled>请选择</option>
              <option value="ALL">全量（D表）</option>
              <option value="A">A表（直属编制）</option>
              <option value="B">B表（派驻编制）</option>
              <option value="C">C表（业务用工）</option>
              <option value="ACTIVE">在职人员</option>
              <option value="DEPT">按部门</option>
            </select>
          </div>
          <div class="form-group">
            <label>排序方式</label>
            <select v-model="exportConfig.sequence">
              <option value="EMP_NO">按工号</option>
              <option value="ENTRY_DATE">按入职日期</option>
              <option value="DEPT">按部门</option>
              <option value="LEVEL">按职级</option>
            </select>
          </div>
          <div class="form-group">
            <label>文件格式</label>
            <select v-model="exportConfig.format">
              <option value="XLSX">Excel (.xlsx)</option>
              <option value="CSV">CSV (.csv)</option>
            </select>
          </div>
        </div>
        <div class="form-grid" style="grid-template-columns:1fr 1fr 1fr">
          <div class="form-group" v-if="exportConfig.scope === 'DEPT'">
            <label>部门名称 <span class="text-red">*</span></label>
            <input v-model="exportConfig.deptName" placeholder="请输入部门名称" />
          </div>
          <div class="form-group">
            <label>入职日期起</label>
            <input type="date" v-model="exportConfig.dateFrom" />
          </div>
          <div class="form-group">
            <label>入职日期止</label>
            <input type="date" v-model="exportConfig.dateTo" />
          </div>
        </div>

        <!-- 导出字段选择 -->
        <div class="form-group" style="margin-top:12px">
          <label>导出字段</label>
          <div class="field-checkboxes">
            <label v-for="field in availableFields" :key="field.key" class="checkbox-item">
              <input type="checkbox" :value="field.key" v-model="exportConfig.fields" />
              {{ field.label }}
            </label>
          </div>
        </div>

        <div style="display:flex;gap:8px;margin-top:16px">
          <button type="submit" class="btn btn-primary" :disabled="exporting">
            {{ exporting ? '导出中...' : '开始导出' }}
          </button>
          <button type="button" class="btn" @click="resetConfig">重置配置</button>
        </div>
      </form>
    </div>

    <!-- 导出历史 -->
    <div class="card" style="margin-top:12px">
      <div class="card-header">
        <span class="card-title">导出历史</span>
        <button class="btn btn-sm" @click="fetchHistory">刷新</button>
      </div>

      <div v-if="historyLoading" class="loading-text">加载中...</div>
      <table v-else>
        <thead>
          <tr>
            <th style="width:60px">ID</th>
            <th>文件名</th>
            <th style="width:100px">导出范围</th>
            <th style="width:80px">记录数</th>
            <th style="width:80px">文件大小</th>
            <th style="width:100px">导出人</th>
            <th style="width:140px">导出时间</th>
            <th style="width:80px">状态</th>
            <th style="width:80px">操作</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="row in historyData" :key="row.id">
            <td>{{ row.id }}</td>
            <td>{{ row.fileName }}</td>
            <td>{{ scopeText[row.scope] || row.scope }}</td>
            <td>{{ row.recordCount }}</td>
            <td>{{ formatSize(row.fileSize) }}</td>
            <td>{{ row.exporter }}</td>
            <td>{{ row.exportTime }}</td>
            <td><span :class="'badge-' + exportStatusBadge[row.status]">{{ exportStatusText[row.status] }}</span></td>
            <td>
              <a
                v-if="row.status === 'DONE'"
                style="cursor:pointer;color:var(--primary)"
                @click="downloadExport(row)"
              >下载</a>
              <span v-else style="color:#999">—</span>
            </td>
          </tr>
          <tr v-if="historyData.length === 0">
            <td colspan="9" class="empty-state">暂无导出记录</td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue'
import { http } from '@/utils/request'
import { toast } from '@/utils/toast'

interface ExportRecord {
  id: number
  fileName: string
  scope: string
  recordCount: number
  fileSize: number
  exporter: string
  exportTime: string
  status: string
  downloadUrl?: string
}

const exporting = ref(false)
const historyLoading = ref(false)
const historyData = ref<ExportRecord[]>([])

const exportConfig = reactive({
  scope: 'ALL',
  sequence: 'EMP_NO',
  format: 'XLSX',
  deptName: '',
  dateFrom: '',
  dateTo: '',
  fields: ['empNo', 'flowerName', 'dept', 'sequence', 'level', 'entryDate', 'status'] as string[],
})

const availableFields = [
  { key: 'empNo', label: '工号' },
  { key: 'flowerName', label: '花名' },
  { key: 'dept', label: '部门' },
  { key: 'sequence', label: '序列' },
  { key: 'level', label: '职级' },
  { key: 'entryDate', label: '入职日期' },
  { key: 'status', label: '状态' },
  { key: 'roleCode', label: '角色码' },
  { key: 'tableType', label: '表类型' },
  { key: 'email', label: '邮箱' },
  { key: 'phone', label: '联系电话' },
  { key: 'dispatchInfo', label: '派驻信息' },
]

const scopeText: Record<string, string> = { ALL: '全量', A: 'A表', B: 'B表', C: 'C表', ACTIVE: '在职', DEPT: '按部门' }
const exportStatusBadge: Record<string, string> = { DONE: 'green', PROCESSING: 'blue', FAILED: 'red' }
const exportStatusText: Record<string, string> = { DONE: '已完成', PROCESSING: '处理中', FAILED: '失败' }


async function handleExport() {
  if (!exportConfig.scope) { toast.error('请选择导出范围'); return }
  if (exportConfig.scope === 'DEPT' && !exportConfig.deptName) { toast.error('请输入部门名称'); return }
  if (exportConfig.fields.length === 0) { toast.error('请至少选择一个导出字段'); return }

  exporting.value = true
  try {
    await http.post('/roster-export/export-roster', {
      scope: exportConfig.scope,
      sequence: exportConfig.sequence,
      format: exportConfig.format,
      deptName: exportConfig.deptName || undefined,
      dateFrom: exportConfig.dateFrom || undefined,
      dateTo: exportConfig.dateTo || undefined,
      fields: exportConfig.fields,
    })
    toast.success('导出任务已提交，请在导出历史中查看进度')
    fetchHistory()
  } catch (e: any) {
    toast.error(`导出失败: ${e?.message || e}`)
  } finally {
    exporting.value = false
  }
}

async function fetchHistory() {
  historyLoading.value = true
  try {
    const res = await http.get<ExportRecord[]>('/roster-export/list-exports')
    historyData.value = res
  } catch (e: any) {
      toast.error(`加载失败: ${e?.message || e}`)
  }
}

function downloadExport(row: ExportRecord) {
  if (row.downloadUrl) {
    window.open(row.downloadUrl, '_blank')
  } else {
    toast.info(`下载 ${row.fileName}`)
  }
}

function resetConfig() {
  Object.assign(exportConfig, {
    scope: 'ALL', sequence: 'EMP_NO', format: 'XLSX',
    deptName: '', dateFrom: '', dateTo: '',
    fields: ['empNo', 'flowerName', 'dept', 'sequence', 'level', 'entryDate', 'status'],
  })
}

function formatSize(bytes: number): string {
  if (bytes === 0) return '—'
  if (bytes < 1024) return bytes + ' B'
  if (bytes < 1048576) return (bytes / 1024).toFixed(1) + ' KB'
  return (bytes / 1048576).toFixed(1) + ' MB'
}

onMounted(fetchHistory)
</script>

<style scoped>
.page-container { padding: 0; }
.loading-text { text-align: center; padding: 32px; color: #999; }
.empty-state { text-align: center; color: #999; padding: 32px; }
.card-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px; }
.form-grid { display: grid; gap: 12px; }
.field-checkboxes { display: flex; flex-wrap: wrap; gap: 8px 16px; margin-top: 8px; }
.checkbox-item { display: flex; align-items: center; gap: 4px; font-size: 13px; cursor: pointer; }
.checkbox-item input { margin: 0; }
</style>

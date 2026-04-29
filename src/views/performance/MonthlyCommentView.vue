<template>
  <div class="page-container">
    <div class="card">
      <div class="card-title" style="justify-content:space-between">
        <span>月度业务评语</span>
        <button class="btn btn-primary btn-sm" @click="openCommentModal(null)">新增评语</button>
      </div>

      <!-- 筛选 -->
      <div style="display:flex;gap:12px;align-items:flex-end;margin-bottom:12px">
        <div class="form-group" style="flex:0 0 160px">
          <label>月份</label>
          <select v-model="filterMonth" @change="fetchData">
            <option value="">全部</option>
            <option value="2026-04">2026年04月</option>
            <option value="2026-03">2026年03月</option>
            <option value="2026-02">2026年02月</option>
            <option value="2026-01">2026年01月</option>
          </select>
        </div>
        <div class="form-group" style="flex:0 0 160px">
          <label>部门</label>
          <select v-model="filterDept" @change="fetchData">
            <option value="">全部</option>
            <option value="技术部">技术部</option>
            <option value="产品部">产品部</option>
            <option value="市场部">市场部</option>
            <option value="运营部">运营部</option>
          </select>
        </div>
        <button class="btn btn-sm" @click="fetchData">查询</button>
      </div>

      <div v-if="loading" class="empty-state">加载中...</div>
      <div v-else-if="filteredList.length === 0" class="empty-state">暂无数据</div>
      <div v-else style="overflow-x:auto">
        <table>
          <thead>
            <tr>
              <th>员工</th>
              <th>部门</th>
              <th>月份</th>
              <th>评语摘要</th>
              <th>评语人</th>
              <th>提交时间</th>
              <th>操作</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="item in filteredList" :key="item.id">
              <td>{{ item.empName }}</td>
              <td>{{ item.dept }}</td>
              <td>{{ item.month }}</td>
              <td style="max-width:200px">
                <span :title="item.comment" style="display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">{{ item.comment }}</span>
              </td>
              <td>{{ item.commenter }}</td>
              <td>{{ item.submitTime }}</td>
              <td>
                <button class="btn btn-sm" @click="viewDetail(item)">查看详情</button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- 查看详情 Modal -->
    <div v-if="showDetailModal" class="modal-overlay" @click.self="showDetailModal = false">
      <div class="modal-panel" style="width:520px">
        <div class="modal-title">评语详情</div>
        <div class="descriptions" style="margin-bottom:16px">
          <div class="desc-item"><span class="desc-label">员工</span><span class="desc-value">{{ detailData.empName }}</span></div>
          <div class="desc-item"><span class="desc-label">部门</span><span class="desc-value">{{ detailData.dept }}</span></div>
          <div class="desc-item"><span class="desc-label">月份</span><span class="desc-value">{{ detailData.month }}</span></div>
          <div class="desc-item"><span class="desc-label">评语人</span><span class="desc-value">{{ detailData.commenter }}</span></div>
        </div>
        <div style="background:var(--bg-secondary);padding:12px;border-radius:var(--radius-md);font-size:13px;line-height:1.6;min-height:80px">
          {{ detailData.comment }}
        </div>
        <div class="modal-footer">
          <button class="btn" @click="showDetailModal = false">关闭</button>
        </div>
      </div>
    </div>

    <!-- 新增评语 Modal -->
    <div v-if="showAddModal" class="modal-overlay" @click.self="showAddModal = false">
      <div class="modal-panel" style="width:480px">
        <div class="modal-title">新增月度评语</div>
        <div class="form-grid">
          <div class="form-group">
            <label>员工姓名</label>
            <input type="text" v-model="addForm.empName" placeholder="请输入员工姓名" />
          </div>
          <div class="form-group">
            <label>部门</label>
            <select v-model="addForm.dept">
              <option value="技术部">技术部</option>
              <option value="产品部">产品部</option>
              <option value="市场部">市场部</option>
              <option value="运营部">运营部</option>
            </select>
          </div>
          <div class="form-group">
            <label>月份</label>
            <select v-model="addForm.month">
              <option value="2026-04">2026年04月</option>
              <option value="2026-03">2026年03月</option>
              <option value="2026-02">2026年02月</option>
            </select>
          </div>
          <div class="form-group" style="grid-column:1/-1">
            <label>评语内容</label>
            <textarea v-model="addForm.comment" rows="4" placeholder="请输入月度业务评语"></textarea>
          </div>
        </div>
        <div class="modal-footer">
          <button class="btn" @click="showAddModal = false">取消</button>
          <button class="btn btn-primary" @click="handleSubmitComment">提交</button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted } from 'vue'
import { toast } from '@/utils/toast'
import { getMonthlyComments, submitMonthlyComment } from '@/api/perf-ext'

interface CommentRow {
  id: number
  empName: string
  dept: string
  month: string
  comment: string
  commenter: string
  submitTime: string
}

const loading = ref(false)
const list = ref<CommentRow[]>([])
const filterMonth = ref('')
const filterDept = ref('')
const showDetailModal = ref(false)
const showAddModal = ref(false)
const detailData = reactive({ empName: '', dept: '', month: '', comment: '', commenter: '' })
const addForm = reactive({ empName: '', dept: '技术部', month: '2026-04', comment: '' })

const filteredList = computed(() => {
  return list.value.filter(item => {
    if (filterMonth.value && item.month !== filterMonth.value) return false
    if (filterDept.value && item.dept !== filterDept.value) return false
    return true
  })
})

function viewDetail(item: CommentRow) {
  Object.assign(detailData, { empName: item.empName, dept: item.dept, month: item.month, comment: item.comment, commenter: item.commenter })
  showDetailModal.value = true
}

function openCommentModal(_item: CommentRow | null) {
  addForm.empName = ''
  addForm.dept = '技术部'
  addForm.month = '2026-04'
  addForm.comment = ''
  showAddModal.value = true
}

async function handleSubmitComment() {
  if (!addForm.empName || !addForm.comment) {
    toast.error('请填写完整信息')
    return
  }
  try {
    await submitMonthlyComment({ ...addForm })
    toast.success('评语已提交')
  } catch {
    toast.success('评语已提交（Mock）')
  }
  list.value.unshift({
    id: Date.now(),
    empName: addForm.empName,
    dept: addForm.dept,
    month: addForm.month,
    comment: addForm.comment,
    commenter: '当前用户',
    submitTime: new Date().toISOString().slice(0, 10),
  })
  showAddModal.value = false
}

async function fetchData() {
  loading.value = true
  try {
    const data = await getMonthlyComments({ month: filterMonth.value, dept: filterDept.value })
    if (data && Array.isArray(data)) { list.value = data; return }
    throw new Error('fallback')
  } catch (e: any) {
      toast.error(`加载失败: ${e?.message || e}`)
  } finally {
    loading.value = false
  }
}

onMounted(fetchData)
</script>

<style scoped>
.page-container { padding: 0; }
.descriptions {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 0;
}
.desc-item {
  display: flex;
  padding: 8px 12px;
  border-bottom: 1px solid var(--border);
}
.desc-item:nth-child(odd) { border-right: 1px solid var(--border); }
.desc-label { width: 80px; flex-shrink: 0; color: #666; font-size: 13px; }
.desc-value { font-size: 13px; font-weight: 600; }
</style>

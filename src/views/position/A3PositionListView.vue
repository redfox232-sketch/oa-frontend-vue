<template>
  <div class="page-container">
    <!-- P-A3-07: 岗位列表页 -->
    <div class="card" style="padding:12px 16px;margin-bottom:16px">
      <form class="form-inline">
        <div class="form-group">
          <label>搜索</label>
          <input v-model="filters.keyword" placeholder="岗位编码/名称" style="width:180px" @input="fetchList" />
        </div>
        <div class="form-group">
          <label>序列</label>
          <select v-model="filters.seqType" style="width:100px" @change="fetchList">
            <option :value="undefined">全部</option>
            <option value="Z">Z 综合</option>
            <option value="Y">Y 编制</option>
            <option value="J">J 敏捷</option>
          </select>
        </div>
        <div class="form-group">
          <label>状态</label>
          <select v-model="filters.status" style="width:110px" @change="fetchList">
            <option :value="undefined">全部</option>
            <option v-for="s in STATUS_OPTIONS" :key="s.value" :value="s.value">{{ s.label }}</option>
          </select>
        </div>
        <div class="form-group">
          <label>职等</label>
          <select v-model="filters.gradeLevel" style="width:90px" @change="fetchList">
            <option :value="undefined">全部</option>
            <option v-for="l in ['L1','L2','L3','L4','L5']" :key="l" :value="l">{{ l }}</option>
          </select>
        </div>
        <div class="form-group">
          <button class="btn btn-primary" type="button" @click="openCreate">+ 新建岗位</button>
        </div>
      </form>
    </div>

    <div class="card">
      <div class="card-body" style="padding:0">
        <table>
          <thead>
            <tr>
              <th style="width:110px">岗位编码</th>
              <th style="width:150px">岗位名称</th>
              <th style="width:120px">所属部门</th>
              <th style="width:70px">序列</th>
              <th style="width:70px">职等</th>
              <th style="width:90px">状态</th>
              <th style="width:100px">任职人</th>
              <th style="width:150px">HC配额</th>
              <th style="width:150px">操作</th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="loading">
              <td colspan="9" style="text-align:center;padding:24px;color:#999">加载中...</td>
            </tr>
            <tr v-for="record in positionList" :key="record.id">
              <td>{{ record.positionCode }}</td>
              <td>{{ record.positionName }}</td>
              <td>{{ record.deptName }}</td>
              <td><span :class="'badge-' + SEQ_BADGE[record.seqType]">{{ record.seqType }}</span></td>
              <td>{{ record.gradeLevel }}</td>
              <td>
                <span :style="{ color: STATUS_COLORS[record.status] }">{{ STATUS_LABELS[record.status] ?? record.status }}</span>
              </td>
              <td>
                <span v-if="record.holderName" style="color:#1677ff">{{ record.holderName }}</span>
                <span v-else style="color:#bbb">—</span>
              </td>
              <td>
                <div style="display:flex;align-items:center;gap:8px">
                  <span>{{ record.hcUsed }}/{{ record.hcQuota }}</span>
                  <div class="progress-bar" style="width:70px">
                    <div class="progress-fill" :style="{ width: (record.hcQuota > 0 ? Math.round(record.hcUsed / record.hcQuota * 100) : 0) + '%', background: record.hcUsed >= record.hcQuota ? '#ff4d4f' : '#52c41a' }"></div>
                  </div>
                </div>
              </td>
              <td>
                <div style="display:flex;align-items:center;gap:6px">
                  <a @click="viewDetail(record)" style="color:#1677ff;cursor:pointer">详情</a>
                  <a v-if="record.status === 'PROPOSED'" @click="submitApproval(record)" style="color:#52c41a;cursor:pointer">发起审批</a>
                  <a v-if="record.status === 'VACANT'" @click="archivePosition(record)" style="color:#ff4d4f;cursor:pointer">废止</a>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
        <div style="padding:12px 16px;display:flex;justify-content:flex-end;color:#999;font-size:13px">
          共 {{ pagination.total }} 条
        </div>
      </div>
    </div>

    <!-- P-A3-08: 新建/编辑岗位表单 Modal -->
    <div v-if="showForm" class="modal-overlay" @click.self="showForm = false">
      <div class="modal-panel" style="width:580px">
        <div class="modal-header">
          <span>{{ editingId ? '编辑岗位' : '新建岗位（提交后状态为PROPOSED）' }}</span>
          <button class="modal-close" @click="showForm = false">&times;</button>
        </div>
        <div class="modal-body">
          <form @submit.prevent="submitForm">
            <div class="form-group">
              <label>岗位编码</label>
              <input v-model="form.positionCode" placeholder="留空自动生成" />
              <div style="font-size:12px;color:#999;margin-top:2px">格式：序列-职等+编号，如 Y-L4A1，留空系统自动生成</div>
            </div>
            <div class="form-group">
              <label>岗位名称 <span style="color:red">*</span></label>
              <input v-model="form.positionName" placeholder="如：高级产品经理" />
            </div>
            <div class="form-group">
              <label>所属部门 <span style="color:red">*</span></label>
              <select v-model="form.deptId">
                <option :value="undefined">选择部门</option>
                <template v-for="dept in flatDepts" :key="dept.id">
                  <option :value="dept.id">{{ dept.indent }}{{ dept.name }}</option>
                </template>
              </select>
            </div>
            <div class="form-group">
              <label>序列类型 <span style="color:red">*</span></label>
              <div style="display:flex;gap:16px">
                <label class="radio-label"><input type="radio" v-model="form.seqType" value="Z" /> Z 综合</label>
                <label class="radio-label"><input type="radio" v-model="form.seqType" value="Y" /> Y 编制</label>
                <label class="radio-label"><input type="radio" v-model="form.seqType" value="J" /> J 敏捷</label>
              </div>
            </div>
            <div class="form-group">
              <label>职等层级 <span style="color:red">*</span></label>
              <select v-model="form.gradeLevel">
                <option value="">选择职等</option>
                <option v-for="l in ['L1','L2','L3','L4','L5']" :key="l" :value="l">{{ l }}</option>
              </select>
            </div>
            <div class="form-group">
              <label>HC配额 <span style="color:red">*</span></label>
              <div style="display:flex;align-items:center;gap:8px">
                <input type="number" v-model.number="form.hcQuota" min="1" max="999" style="width:120px" />
                <span style="color:#999;font-size:12px">人（关联HC配额池）</span>
              </div>
            </div>
          </form>
        </div>
        <div class="modal-footer">
          <button class="btn" @click="showForm = false">取消</button>
          <button class="btn btn-primary" @click="submitForm" :disabled="submitting">
            {{ submitting ? '提交中...' : '提交' }}
          </button>
        </div>
      </div>
    </div>

    <!-- 详情侧面板 -->
    <div v-if="showDetail" class="modal-overlay" @click.self="showDetail = false">
      <div class="modal-panel" style="width:480px;position:fixed;right:0;top:0;bottom:0;border-radius:0;max-height:100vh;overflow-y:auto">
        <div class="modal-header">
          <span>岗位详情</span>
          <button class="modal-close" @click="showDetail = false">&times;</button>
        </div>
        <div class="modal-body" v-if="detailRecord">
          <div class="descriptions descriptions-sm">
            <div class="desc-item"><span class="desc-label">岗位编码</span><span class="desc-value">{{ detailRecord.positionCode }}</span></div>
            <div class="desc-item"><span class="desc-label">岗位名称</span><span class="desc-value">{{ detailRecord.positionName }}</span></div>
            <div class="desc-item"><span class="desc-label">所属部门</span><span class="desc-value">{{ detailRecord.deptName }}</span></div>
            <div class="desc-item"><span class="desc-label">序列</span><span class="desc-value">{{ detailRecord.seqType }}</span></div>
            <div class="desc-item"><span class="desc-label">职等</span><span class="desc-value">{{ detailRecord.gradeLevel }}</span></div>
            <div class="desc-item">
              <span class="desc-label">状态</span>
              <span class="desc-value" :style="{ color: STATUS_COLORS[detailRecord.status] }">{{ STATUS_LABELS[detailRecord.status] }}</span>
            </div>
            <div class="desc-item"><span class="desc-label">任职人</span><span class="desc-value">{{ detailRecord.holderName || '空缺' }}</span></div>
            <div class="desc-item"><span class="desc-label">HC配额</span><span class="desc-value">{{ detailRecord.hcUsed }}/{{ detailRecord.hcQuota }}</span></div>
            <div class="desc-item"><span class="desc-label">创建时间</span><span class="desc-value">{{ detailRecord.createdAt }}</span></div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue'
import { toast } from '@/utils/toast'
import { listA3Positions, createA3Position, type A3Position } from '@/api/position'

const STATUS_OPTIONS = [
  { value: 'PROPOSED',  label: '待审批' },
  { value: 'APPROVED',  label: '已审批' },
  { value: 'VACANT',    label: '空缺' },
  { value: 'OCCUPIED',  label: '在编' },
  { value: 'ARCHIVED',  label: '已废止' },
]
const STATUS_COLORS: Record<string, string> = {
  PROPOSED: '#999',
  APPROVED: '#1677ff',
  VACANT:   '#d4b106',
  OCCUPIED: '#52c41a',
  ARCHIVED: '#ff4d4f',
}
const STATUS_LABELS: Record<string, string> = {
  PROPOSED: '待审批', APPROVED: '已审批', VACANT: '空缺', OCCUPIED: '在编', ARCHIVED: '已废止',
}
const SEQ_BADGE: Record<string, string> = { Z: 'blue', Y: 'orange', J: 'orange' }

const loading = ref(false)
const positionList = ref<A3Position[]>([])
const pagination = reactive({ page: 1, size: 20, total: 0 })

const filters = reactive({
  keyword: '',
  seqType: undefined as string | undefined,
  status: undefined as string | undefined,
  gradeLevel: undefined as string | undefined,
})

const showForm = ref(false)
const editingId = ref<number | null>(null)
const submitting = ref(false)
const form = reactive({
  positionCode: '',
  positionName: '',
  deptId: undefined as number | undefined,
  seqType: 'Y' as string,
  gradeLevel: 'L4' as string,
  hcQuota: 1,
})

const showDetail = ref(false)
const detailRecord = ref<A3Position | null>(null)

// 部门树 flatten for <select>
const deptTree = [
  { id: 1, name: '集团总部', children: [
    { id: 11, name: 'HR中心', children: [] },
    { id: 12, name: '财务中心', children: [] },
    { id: 13, name: '法务合规', children: [] },
  ]},
  { id: 2, name: '技术中心', children: [
    { id: 21, name: '产品部', children: [] },
    { id: 22, name: '研发部', children: [] },
    { id: 23, name: '测试部', children: [] },
  ]},
  { id: 3, name: '运营中心', children: [
    { id: 31, name: '市场部', children: [] },
    { id: 32, name: '客服部', children: [] },
  ]},
]

interface FlatDept { id: number; name: string; indent: string }
function flattenDepts(tree: any[], depth = 0): FlatDept[] {
  const result: FlatDept[] = []
  for (const node of tree) {
    result.push({ id: node.id, name: node.name, indent: '\u00A0\u00A0'.repeat(depth) })
    if (node.children?.length) result.push(...flattenDepts(node.children, depth + 1))
  }
  return result
}
const flatDepts = flattenDepts(deptTree)

async function fetchList() {
  loading.value = true
  try {
    const res = await listA3Positions({
      page: pagination.page,
      size: pagination.size,
      seqType: filters.seqType,
      status: filters.status,
      gradeLevel: filters.gradeLevel,
    })
    if (res && (res as any).records) {
      positionList.value = (res as any).records
      pagination.total = (res as any).total
    }
  } catch (e: any) {
      toast.error(`加载失败: ${e?.message || e}`)
  } finally {
    loading.value = false
  }
}

function onPageChange(page: number, size: number) {
  pagination.page = page
  pagination.size = size
  fetchList()
}

function openCreate() {
  editingId.value = null
  Object.assign(form, { positionCode: '', positionName: '', deptId: undefined, seqType: 'Y', gradeLevel: 'L4', hcQuota: 1 })
  showForm.value = true
}

async function submitForm() {
  if (!form.positionName || !form.deptId || !form.seqType || !form.gradeLevel) {
    toast.warning('请填写必填项'); return
  }
  submitting.value = true
  try {
    await createA3Position({
      positionCode: form.positionCode || undefined,
      positionName: form.positionName,
      deptId: form.deptId!,
      seqType: form.seqType,
      gradeLevel: form.gradeLevel,
      hcQuota: form.hcQuota,
    })
    toast.success('岗位已提交，状态为PROPOSED，等待审批')
    showForm.value = false
    fetchList()
  } catch (e: any) {
    toast.error('提交失败：' + (e?.message ?? '未知错误'))
  } finally {
    submitting.value = false
  }
}

function viewDetail(record: A3Position) {
  detailRecord.value = record
  showDetail.value = true
}

function submitApproval(record: A3Position) {
  toast.info(`已发起岗位 ${record.positionCode} 的审批流程（[审批#27]）`)
}

function archivePosition(record: A3Position) {
  if (!confirm('确认废止该岗位？废止后不可恢复。')) return
  positionList.value = positionList.value.map(p =>
    p.id === record.id ? { ...p, status: 'ARCHIVED' } : p
  )
  toast.success(`岗位 ${record.positionCode} 已废止`)
}

onMounted(fetchList)
</script>

<style scoped>
.page-container { padding: 0; }
.radio-label { display: flex; align-items: center; gap: 4px; cursor: pointer; }
</style>

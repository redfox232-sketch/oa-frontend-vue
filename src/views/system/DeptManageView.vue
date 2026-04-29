<template>
  <div class="page-container">
    <div class="grid" style="grid-template-columns:8fr 16fr;gap:16px">
      <!-- 组织架构树 -->
      <div class="card">
        <div class="card-header" style="display:flex;justify-content:space-between;align-items:center">
          <span>组织架构</span>
          <button class="btn btn-primary btn-sm" @click="openAdd">新增</button>
        </div>
        <div class="card-body">
          <input v-model="searchValue" placeholder="搜索部门名称" style="width:100%;margin-bottom:12px" @input="onSearch" />
          <ul class="dept-tree">
            <DeptTreeNode
              v-for="node in treeData"
              :key="node.id"
              :node="node"
              :selected-id="selectedId"
              @select="onSelect"
            />
          </ul>
        </div>
      </div>

      <!-- 部门详情 + 成员列表 -->
      <div>
        <template v-if="currentDept">
          <!-- 部门信息 -->
          <div class="card" style="margin-bottom:16px">
            <div class="card-header" style="display:flex;justify-content:space-between;align-items:center">
              <div>
                <span>{{ currentDept.name }}</span>
                <span class="badge-blue" style="margin-left:8px">{{ currentDept.type }}</span>
              </div>
              <div style="display:flex;gap:8px">
                <button class="btn btn-sm" @click="openEditDept">编辑</button>
                <button class="btn btn-sm btn-red" @click="deleteDept">删除</button>
              </div>
            </div>
            <div class="card-body">
              <table class="descriptions">
                <tr><th>部门编码</th><td>{{ currentDept.code }}</td><th>部门负责人</th><td>{{ currentDept.leader }}</td></tr>
                <tr><th>人员总数</th><td>{{ currentDept.headcount }} 人</td><th>上级部门</th><td>{{ currentDept.parentName }}</td></tr>
                <tr><th>创建时间</th><td>{{ currentDept.createTime }}</td><th>状态</th><td>
                  <span :class="currentDept.status === 'ACTIVE' ? 'badge-green' : 'badge-gray'">
                    {{ currentDept.status === 'ACTIVE' ? '正常' : '停用' }}
                  </span>
                </td></tr>
              </table>
            </div>
          </div>

          <!-- 部门成员 -->
          <div class="card">
            <div class="card-header">部门成员</div>
            <div class="card-body">
              <table class="table">
                <thead>
                  <tr>
                    <th style="width:50px"></th>
                    <th style="width:90px">姓名</th>
                    <th style="width:90px">花名</th>
                    <th>职位</th>
                    <th style="width:80px">标识</th>
                    <th style="width:110px">入职日期</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-for="record in memberData" :key="record.id">
                    <td><span class="avatar-sm" :style="{ backgroundColor: record.color }">{{ record.name[0] }}</span></td>
                    <td>{{ record.name }}</td>
                    <td>{{ record.flowerName }}</td>
                    <td>{{ record.position }}</td>
                    <td><span v-if="record.isLeader" class="badge-yellow">负责人</span></td>
                    <td>{{ record.hireDate }}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </template>
        <div v-else class="card" style="height:400px;display:flex;align-items:center;justify-content:center">
          <div style="text-align:center;color:#999">请从左侧选择部门查看详情</div>
        </div>
      </div>
    </div>

    <!-- 新增/编辑部门弹窗 -->
    <div v-if="modalVisible" class="modal-overlay" @click.self="modalVisible = false">
      <div class="modal-panel" style="width:480px">
        <div class="modal-header">
          <span>{{ isEdit ? '编辑部门' : '新增部门' }}</span>
          <button class="btn-close" @click="modalVisible = false">&times;</button>
        </div>
        <div class="modal-body">
          <div class="form-group">
            <label>上级部门</label>
            <select v-model="form.parentId">
              <option :value="undefined">请选择上级部门（不选为顶级）</option>
              <template v-for="opt in flatDeptOptions" :key="opt.id">
                <option :value="opt.id">{{ opt.indent }}{{ opt.name }}</option>
              </template>
            </select>
          </div>
          <div class="form-group"><label>部门名称 <span style="color:red">*</span></label><input v-model="form.name" /></div>
          <div class="form-group"><label>部门编码 <span style="color:red">*</span></label><input v-model="form.code" /></div>
          <div class="form-group">
            <label>部门类型</label>
            <select v-model="form.type">
              <option value="集团">集团</option>
              <option value="事业部">事业部</option>
              <option value="部门">部门</option>
              <option value="小组">小组</option>
            </select>
          </div>
          <div class="form-group">
            <label>负责人</label>
            <select v-model="form.leader">
              <option :value="undefined">请选择负责人</option>
              <option value="张三">张三</option>
              <option value="李四">李四</option>
              <option value="王五">王五</option>
            </select>
          </div>
          <div class="form-group"><label>显示排序</label><input v-model.number="form.sort" type="number" min="0" /></div>
        </div>
        <div class="modal-footer">
          <button class="btn" @click="modalVisible = false">取消</button>
          <button class="btn btn-primary" @click="handleSave" :disabled="saving">{{ saving ? '保存中...' : '确定' }}</button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted, defineComponent, h, type PropType } from 'vue'
import { toast } from '@/utils/toast'

const searchValue = ref('')
const selectedId = ref<string | number | null>(null)
const currentDept = ref<any>(null)
const modalVisible = ref(false)
const isEdit = ref(false)
const saving = ref(false)
const form = reactive({ parentId: undefined as any, name: '', code: '', type: '部门', leader: undefined as string | undefined, sort: 0 })

const treeData = ref<any[]>([
  {
    id: 'root', name: 'L集团', code: 'L-GROUP', type: '集团', leader: '董事长', headcount: 256, parentName: '—', status: 'ACTIVE', createTime: '2020-01-01',
    children: [
      {
        id: 'tech', name: '技术中心', code: 'L-TECH', type: '事业部', leader: '张总监', headcount: 98, parentName: 'L集团', status: 'ACTIVE', createTime: '2020-03-01',
        children: [
          { id: 'fe', name: '前端工程部', code: 'L-FE', type: '部门', leader: '李工', headcount: 24, parentName: '技术中心', status: 'ACTIVE', createTime: '2020-06-01', children: [] },
          { id: 'be', name: '后端工程部', code: 'L-BE', type: '部门', leader: '王工', headcount: 36, parentName: '技术中心', status: 'ACTIVE', createTime: '2020-06-01', children: [] },
          { id: 'qa', name: '测试部', code: 'L-QA', type: '部门', leader: '赵工', headcount: 18, parentName: '技术中心', status: 'ACTIVE', createTime: '2020-08-01', children: [] },
        ],
      },
      {
        id: 'product', name: '产品中心', code: 'L-PROD', type: '事业部', leader: '产品VP', headcount: 42, parentName: 'L集团', status: 'ACTIVE', createTime: '2020-03-01',
        children: [
          { id: 'pm', name: '产品部', code: 'L-PM', type: '部门', leader: '产品总监', headcount: 28, parentName: '产品中心', status: 'ACTIVE', createTime: '2020-05-01', children: [] },
          { id: 'design', name: '设计部', code: 'L-DESIGN', type: '部门', leader: '设计总监', headcount: 14, parentName: '产品中心', status: 'ACTIVE', createTime: '2020-05-01', children: [] },
        ],
      },
      { id: 'hr', name: '人力资源部', code: 'L-HR', type: '部门', leader: '王芳', headcount: 12, parentName: 'L集团', status: 'ACTIVE', createTime: '2020-01-01', children: [] },
      { id: 'finance', name: '财务部', code: 'L-FIN', type: '部门', leader: '陈总', headcount: 15, parentName: 'L集团', status: 'ACTIVE', createTime: '2020-01-01', children: [] },
    ],
  },
])

const memberData = ref([
  { id: 1, name: '张三', flowerName: '晨光', position: '高级工程师', isLeader: true, hireDate: '2022-03-01', color: '#1677ff' },
  { id: 2, name: '李四', flowerName: '破晓', position: '中级工程师', isLeader: false, hireDate: '2023-05-10', color: '#52c41a' },
  { id: 3, name: '王五', flowerName: '星辰', position: '初级工程师', isLeader: false, hireDate: '2024-01-15', color: '#722ed1' },
])

function flattenTree(nodes: any[], depth = 0): any[] {
  const result: any[] = []
  for (const node of nodes) {
    result.push({ id: node.id, name: node.name, indent: '\u00A0\u00A0'.repeat(depth) })
    if (node.children?.length) result.push(...flattenTree(node.children, depth + 1))
  }
  return result
}
const flatDeptOptions = computed(() => flattenTree(treeData.value))

function findNode(nodes: any[], id: string | number): any {
  for (const n of nodes) {
    if (n.id === id) return n
    if (n.children) {
      const found = findNode(n.children, id)
      if (found) return found
    }
  }
  return null
}

function onSearch() {}
function onSelect(node: any) {
  selectedId.value = node.id
  currentDept.value = node
}
function openAdd() { isEdit.value = false; Object.assign(form, { parentId: undefined, name: '', code: '', type: '部门', leader: undefined, sort: 0 }); modalVisible.value = true }
function openEditDept() { isEdit.value = true; Object.assign(form, { name: currentDept.value?.name, code: currentDept.value?.code, type: currentDept.value?.type }); modalVisible.value = true }
function deleteDept() {
  if (!confirm('确认删除该部门？删除后不可恢复')) return
  currentDept.value = null
  selectedId.value = null
  toast.success('部门已删除')
}
async function handleSave() {
  if (!form.name || !form.code) { toast.warning('请填写必填项'); return }
  saving.value = true
  setTimeout(() => { saving.value = false; modalVisible.value = false; toast.success(isEdit.value ? '修改成功' : '新增成功') }, 800)
}

onMounted(() => {})

// 递归树节点组件
const DeptTreeNode = defineComponent({
  name: 'DeptTreeNode',
  props: { node: { type: Object, required: true }, selectedId: { type: [String, Number] as PropType<string | number | null>, default: null }, depth: { type: Number, default: 0 } },
  emits: ['select'],
  setup(props, { emit }) {
    const expanded = ref(true)
    return () => {
      const node = props.node as any
      const isSelected = props.selectedId === node.id
      const hasChildren = node.children && node.children.length > 0
      const toggleIcon = hasChildren ? (expanded.value ? '▼ ' : '▶ ') : '  '

      const children: any[] = []
      children.push(
        h('div', {
          style: {
            padding: '4px 8px',
            cursor: 'pointer',
            borderRadius: '4px',
            background: isSelected ? '#e6f4ff' : 'transparent',
            paddingLeft: (props.depth * 16 + 8) + 'px',
            display: 'flex',
            alignItems: 'center',
            gap: '4px',
          },
          onClick: () => {
            if (hasChildren) expanded.value = !expanded.value
            emit('select', node)
          },
        }, [
          h('span', { style: { fontSize: '10px', width: '14px' } }, toggleIcon),
          h('span', null, node.name),
          node.headcount != null ? h('span', { class: 'badge-blue', style: { marginLeft: '6px', fontSize: '10px' } }, String(node.headcount)) : null,
        ])
      )

      if (hasChildren && expanded.value) {
        for (const child of node.children) {
          children.push(
            h(DeptTreeNode, { node: child, selectedId: props.selectedId, depth: (props.depth as number) + 1, onSelect: (n: any) => emit('select', n) })
          )
        }
      }

      return h('li', { style: { listStyle: 'none' } }, children)
    }
  },
})
</script>

<style scoped>
.page-container { padding: 0; }
.dept-tree { list-style: none; padding: 0; margin: 0; }
.avatar-sm {
  display: inline-flex; align-items: center; justify-content: center;
  width: 28px; height: 28px; border-radius: 50%; color: #fff; font-size: 12px; font-weight: 600;
}
</style>

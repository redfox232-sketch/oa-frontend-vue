<template>
  <div class="page-container">
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:20px">
      <h1 style="font-size:18px;font-weight:700;color:var(--text);margin:0">组织架构</h1>
    </div>

    <div v-if="error" class="error-banner">{{ error }}</div>

    <div class="org-layout">
      <!-- 左侧树 -->
      <div class="card tree-panel">
        <div class="tree-header">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px">
            <div style="font-size:14px;font-weight:600;color:var(--text)">组织架构 · 五层树状</div>
            <button class="btn btn-sm btn-primary" @click="openCreateNode">＋ 新建</button>
          </div>
          <input
            v-model="search"
            class="search-input"
            placeholder="🔍 搜索组织名称..."
          />
          <div style="display:flex;gap:6px;margin-top:8px">
            <button class="btn btn-sm" @click="expandAll">全部展开</button>
            <button class="btn btn-sm" @click="collapseAll">全部折叠</button>
          </div>
        </div>
        <div class="tree-body">
          <div v-if="treeLoading" style="text-align:center;padding:32px;color:var(--text2);font-size:12px">加载中...</div>
          <div v-else-if="!orgTree.length" style="text-align:center;padding:32px;color:var(--text2);font-size:12px">无组织数据</div>
          <template v-else>
            <org-tree-item
              v-for="node in filteredTree"
              :key="node.id"
              :node="node"
              :depth="0"
              :expanded-set="expandedSet"
              :selected-id="selected?.id"
              :search="search"
              @select="onSelect"
              @toggle="onToggle"
            />
          </template>
        </div>
      </div>

      <!-- 右侧详情 -->
      <div class="detail-area">
        <template v-if="selected">
          <!-- 头部卡片 -->
          <div class="card" style="display:flex;justify-content:space-between;align-items:center;padding:20px 24px">
            <div>
              <div style="font-size:18px;font-weight:700;color:var(--text)">{{ selected.name }}</div>
              <div style="font-size:12px;color:var(--text2);margin-top:4px">
                {{ selected.sequence ? `${selected.sequence}序列业务线` : '集团层' }}
              </div>
            </div>
            <div style="display:flex;gap:8px">
              <span class="seq-dot" :style="{ background: seqColor(selected.sequence) }">{{ selected.sequence || 'L6' }}</span>
            </div>
          </div>

          <!-- 详情面板 -->
          <div class="card">
            <div class="detail-grid">
              <div>
                <div class="detail-label">角色码：</div>
                <div style="font-size:16px;font-weight:700;color:var(--primary)">{{ selected.code || '-' }}</div>
              </div>
              <div>
                <div class="detail-label">编制：</div>
                <div style="font-size:16px;font-weight:700;color:var(--text)">
                  {{ hcFilled(selected) }}/{{ hcTotal(selected) }} 人
                </div>
              </div>
            </div>
            <div style="margin-bottom:16px">
              <div class="detail-label" style="margin-bottom:4px">编制使用率：</div>
              <div style="display:flex;align-items:center;gap:12px">
                <div class="progress-track">
                  <div class="progress-fill" :style="{ width: hcPct(selected) + '%', background: hcPct(selected) > 90 ? 'var(--red)' : 'var(--primary)' }" />
                </div>
                <span :style="{ fontSize:'14px', fontWeight:700, color: hcPct(selected) > 90 ? 'var(--red)' : 'var(--primary)' }">{{ hcPct(selected) }}%</span>
              </div>
            </div>
            <div v-if="selected.manager" style="font-size:12px;color:var(--text2);margin-bottom:12px">
              负责人：<b style="color:var(--text)">{{ selected.manager }}</b>
            </div>
            <div style="display:flex;gap:8px">
              <button class="btn" style="color:var(--primary);border-color:var(--primary)" @click="viewRoster">查看花名册</button>
              <button class="btn" style="color:var(--green);border-color:var(--green)" @click="startOnboarding">发起入职</button>
              <button class="btn" @click="openEditNode(selected)">编辑</button>
              <button v-if="selected.parentId" class="btn" style="color:var(--red);border-color:var(--red)" @click="confirmDelete(selected)">删除</button>
            </div>
          </div>

          <!-- 下属组织 -->
          <div v-if="selected.children?.length" class="card">
            <div style="font-size:14px;font-weight:600;color:var(--text);margin-bottom:12px">下属组织 ({{ selected.children.length }})</div>
            <table class="data-table">
              <thead>
                <tr>
                  <th>名称</th>
                  <th>编码</th>
                  <th>序列</th>
                  <th>编制</th>
                  <th>使用率</th>
                  <th style="width:60px">操作</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="child in selected.children" :key="child.id" style="cursor:pointer" @click="onSelect(child)">
                  <td style="font-weight:500;color:var(--text)">{{ child.name }}</td>
                  <td style="font-size:12px;color:var(--text2)">{{ child.code || '-' }}</td>
                  <td><span class="seq-dot" :style="{ background: seqColor(child.sequence) }">{{ child.sequence || '-' }}</span></td>
                  <td style="font-size:12px">{{ hcFilled(child) }}/{{ hcTotal(child) }}</td>
                  <td>
                    <div style="display:flex;align-items:center;gap:6px">
                      <div class="mini-progress-track">
                        <div class="mini-progress-fill" :style="{ width: hcPct(child) + '%', background: hcPct(child) > 90 ? 'var(--red)' : 'var(--primary)' }" />
                      </div>
                      <span :style="{ fontSize:'11px', color: hcPct(child) > 90 ? 'var(--red)' : 'var(--text2)' }">{{ hcPct(child) }}%</span>
                    </div>
                  </td>
                  <td><button class="btn btn-sm" @click.stop="onSelect(child)">进入</button></td>
                </tr>
              </tbody>
            </table>
          </div>
        </template>

        <div v-else class="card" style="text-align:center;padding:60px 20px;color:var(--text2)">
          <div style="font-size:36px;margin-bottom:16px">🏢</div>
          <div style="font-size:14px">← 在左侧树中选择一个组织节点</div>
        </div>
      </div>
    </div>

    <!-- 新建组织节点弹窗 -->
    <div v-if="showCreateNode" class="modal-overlay" @click.self="showCreateNode = false">
      <div class="modal-panel" style="max-width:560px">
        <div style="display:flex;justify-content:space-between;margin-bottom:20px">
          <h3 style="font-size:16px;font-weight:700;color:var(--text);margin:0">新建组织节点</h3>
          <button class="modal-close" @click="showCreateNode = false">✕</button>
        </div>
        <form @submit.prevent="submitCreateNode" style="display:grid;gap:16px">
          <div class="form-group">
            <label>序列选择</label>
            <select v-model="createForm.sequence">
              <option value="Y">Y序列（业务/职能）</option>
              <option value="Z">Z序列（大综合/共享）</option>
              <option value="J">J序列（用人单位）</option>
            </select>
          </div>
          <div class="form-group">
            <label>节点类型</label>
            <select v-model="createForm.nodeType">
              <option>新建公司</option><option>新建部门</option><option>新建小组</option>
            </select>
          </div>
          <div class="form-group">
            <label>名称</label>
            <input type="text" v-model="createForm.name" placeholder="新星公司" />
          </div>
          <div class="form-group">
            <label>上级节点</label>
            <select v-model="createForm.parentId">
              <option value="">请选择上级节点</option>
              <option v-for="n in flatNodes" :key="n.id" :value="n.id">{{ n.name }}</option>
            </select>
          </div>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px">
            <div class="form-group">
              <label>序列</label>
              <div class="input-readonly" :style="{ background: 'rgba(250,173,20,0.06)', color: '#faad14', fontWeight: 600 }">{{ createForm.sequence }}序列</div>
            </div>
            <div class="form-group">
              <label>初始编制</label>
              <input type="number" v-model.number="createForm.initialHc" min="1" max="500" />
            </div>
          </div>
          <div class="form-group">
            <label>负责人</label>
            <input type="text" v-model="createForm.manager" placeholder="负责人花名或EID" />
          </div>
          <div class="form-group">
            <label>备注</label>
            <textarea v-model="createForm.note" rows="3" placeholder="组织节点描述..." maxlength="200"></textarea>
          </div>
          <div class="alert-info">
            创建后将自动：分配编码 → 生成D表条目 → 通知上级审批 → L6终审
          </div>
          <div style="display:flex;gap:12px;justify-content:center;padding-top:16px;border-top:1px solid var(--border)">
            <button type="submit" class="btn btn-primary" :disabled="createLoading">{{ createLoading ? '创建中...' : '创建' }}</button>
            <button type="button" class="btn" @click="showCreateNode = false">取消</button>
          </div>
        </form>
      </div>
    </div>

    <!-- 编辑弹窗 -->
    <div v-if="editNode" class="modal-overlay" @click.self="editNode = null">
      <div class="modal-panel" style="max-width:480px">
        <div style="display:flex;justify-content:space-between;margin-bottom:16px">
          <h3 style="font-size:15px;font-weight:700;color:var(--text);margin:0">编辑组织节点</h3>
          <button class="modal-close" @click="editNode = null">✕</button>
        </div>
        <form @submit.prevent="submitEdit" style="display:grid;gap:12px">
          <div class="form-group">
            <label>名称</label>
            <input type="text" v-model="editNode.name" />
          </div>
          <div class="form-group">
            <label>编制</label>
            <input type="number" v-model.number="editNode.headcount" />
          </div>
          <div class="form-group">
            <label>负责人</label>
            <input type="text" v-model="editNode.manager" />
          </div>
          <div style="display:flex;gap:8px;justify-content:flex-end;padding-top:16px;border-top:1px solid var(--border)">
            <button type="button" class="btn" @click="editNode = null">取消</button>
            <button type="submit" class="btn btn-primary">保存</button>
          </div>
        </form>
      </div>
    </div>

    <!-- 删除确认 -->
    <div v-if="deleteNode" class="modal-overlay" @click.self="deleteNode = null">
      <div class="modal-panel" style="max-width:400px;text-align:center">
        <div style="font-size:36px;margin-bottom:12px">⚠️</div>
        <h3 style="font-size:15px;font-weight:700;color:var(--text);margin-bottom:12px">确认删除</h3>
        <p style="font-size:13px;color:var(--text2);margin-bottom:16px">
          删除 <b style="color:var(--red)">{{ deleteNode.name }}</b> 及其所有下属节点？此操作不可逆。
        </p>
        <div style="display:flex;gap:12px;justify-content:center">
          <button class="btn" @click="deleteNode = null">取消</button>
          <button class="btn btn-red" @click="submitDelete">确认删除</button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted, defineComponent, h } from 'vue'
import { useRouter } from 'vue-router'
import { toast } from '@/utils/toast'
import http from '@/utils/request'

interface OrgNode {
  id: string
  name: string
  code?: string
  parentId?: string
  sequence?: string
  type?: string
  level?: string
  headCount?: number
  headcount?: number
  hcLimit?: number
  filled?: number
  currentHc?: number
  status?: string
  manager?: string
  children?: OrgNode[]
}

const router = useRouter()
const orgTree = ref<OrgNode[]>([])
const flatNodes = ref<OrgNode[]>([])
const treeLoading = ref(false)
const error = ref('')
const search = ref('')
const selected = ref<OrgNode | null>(null)
const expandedSet = ref<Set<string>>(new Set())

const showCreateNode = ref(false)
const createLoading = ref(false)
const createForm = reactive({ sequence: 'Y', nodeType: '新建小组', name: '', parentId: '', initialHc: 20, manager: '', note: '' })
const editNode = ref<OrgNode | null>(null)
const deleteNode = ref<OrgNode | null>(null)

function seqColor(seq?: string): string {
  return seq === 'Z' ? '#2C6CFF' : seq === 'J' ? '#F84721' : '#FAAD14'
}

function hcFilled(node: OrgNode): number {
  return node.filled ?? node.currentHc ?? node.headCount ?? 0
}
function hcTotal(node: OrgNode): number {
  return node.hcLimit ?? node.headCount ?? node.headcount ?? 1
}
function hcPct(node: OrgNode): number {
  const t = hcTotal(node)
  if (!t) return 0
  return Math.round(hcFilled(node) / t * 100)
}

function flatten(nodes: OrgNode[]): OrgNode[] {
  const result: OrgNode[] = []
  const walk = (list: OrgNode[]) => {
    list.forEach(n => {
      result.push(n)
      if (n.children) walk(n.children)
    })
  }
  walk(nodes)
  return result
}

function filterTree(nodes: OrgNode[], query: string): OrgNode[] {
  if (!query) return nodes
  const q = query.toLowerCase()
  return nodes.filter(n => {
    const match = n.name.toLowerCase().includes(q)
    const childMatches = n.children ? filterTree(n.children, query) : []
    return match || childMatches.length > 0
  })
}

const filteredTree = computed(() => filterTree(orgTree.value, search.value))

async function reload() {
  treeLoading.value = true
  error.value = ''
  try {
    const res = await http.get('/org-tree/get-tree')
    const raw = Array.isArray(res) ? res : res ? [res] : []
    const mapNode = (n: any): OrgNode => ({
      id: String(n.id ?? n.deptId ?? ''),
      name: n.name ?? n.deptName ?? '',
      code: n.code ?? n.deptCode ?? '',
      parentId: String(n.parentId ?? ''),
      sequence: n.sequence ?? n.sequenceType ?? '',
      headCount: n.headCount ?? n.hcUsed ?? 0,
      hcLimit: n.hcLimit ?? n.hcQuota ?? n.headcount ?? 0,
      filled: n.filled ?? n.hcUsed ?? 0,
      manager: n.manager ?? n.managerName ?? '',
      children: n.children ? n.children.map(mapNode) : [],
    })
    const data = raw.map(mapNode)
    orgTree.value = data
    flatNodes.value = flatten(data)
    const ids = new Set<string>()
    data.forEach((n: OrgNode) => {
      ids.add(n.id)
      if (n.children) n.children.forEach((c: OrgNode) => ids.add(c.id))
    })
    expandedSet.value = ids
    if (data.length > 0) selected.value = data[0]
  } catch (e: any) {
    error.value = `加载组织树失败: ${e?.message || e}`
    orgTree.value = []
  } finally {
    treeLoading.value = false
  }
}

function onSelect(node: OrgNode) {
  selected.value = node
}

function onToggle(id: string) {
  const next = new Set(expandedSet.value)
  next.has(id) ? next.delete(id) : next.add(id)
  expandedSet.value = next
}

function expandAll() {
  expandedSet.value = new Set(flatNodes.value.map(n => n.id))
}
function collapseAll() {
  expandedSet.value = new Set()
}

function viewRoster() {
  if (!selected.value) return
  router.push({ path: '/hc/roster', query: { deptId: selected.value.id, deptName: selected.value.name } })
}

function startOnboarding() {
  if (!selected.value) return
  router.push({ path: '/hr/onboarding', query: { deptId: selected.value.id, deptName: selected.value.name } })
}

function openCreateNode() {
  Object.assign(createForm, { sequence: 'Y', nodeType: '新建小组', name: '', parentId: '', initialHc: 20, manager: '', note: '' })
  showCreateNode.value = true
}

async function submitCreateNode() {
  if (!createForm.name) { toast.warning('请填写名称'); return }
  createLoading.value = true
  try {
    await http.post('/system/depts', {
      deptName: createForm.name,
      parentId: createForm.parentId ? Number(createForm.parentId) : 0,
      sequenceType: createForm.sequence,
      orderNum: 0,
      status: 0,
    })
    toast.success('组织节点创建成功')
    showCreateNode.value = false
    reload()
  } catch (e: any) {
    toast.error(`创建失败: ${e?.message || e}`)
  } finally {
    createLoading.value = false
  }
}

function openEditNode(node: OrgNode) {
  editNode.value = { ...node }
}

async function submitEdit() {
  if (!editNode.value) return
  try {
    await http.put(`/system/depts/${editNode.value.id}`, {
      deptName: editNode.value.name,
      parentId: editNode.value.parentId ? Number(editNode.value.parentId) : 0,
      sequenceType: editNode.value.sequence,
    })
    toast.success('更新成功')
    editNode.value = null
    reload()
  } catch (e: any) {
    toast.error(`更新失败: ${e?.message || e}`)
  }
}

function confirmDelete(node: OrgNode) {
  deleteNode.value = node
}

async function submitDelete() {
  if (!deleteNode.value) return
  try {
    await http.delete(`/system/depts/${deleteNode.value.id}`)
    toast.success('删除成功')
    deleteNode.value = null
    selected.value = null
    reload()
  } catch (e: any) {
    toast.error(`删除失败: ${e?.message || e}`)
  }
}

const OrgTreeItem: ReturnType<typeof defineComponent> = defineComponent({
  name: 'OrgTreeItem',
  props: {
    node: { type: Object as () => OrgNode, required: true },
    depth: { type: Number, default: 0 },
    expandedSet: { type: Object as () => Set<string>, required: true },
    selectedId: { type: String, default: '' },
    search: { type: String, default: '' },
  },
  emits: ['select', 'toggle'],
  setup(props, { emit }): () => any {
    return (): any => {
      const node = props.node
      const hasChildren = !!(node.children && node.children.length > 0)
      const isExpanded = props.expandedSet.has(node.id)
      const isSelected = props.selectedId === node.id
      const indent = props.depth * 20

      return h('div', {}, [
        h('div', {
          class: 'tree-row',
          style: {
            paddingLeft: (12 + indent) + 'px',
            background: isSelected ? 'rgba(44,108,255,0.06)' : 'transparent',
            borderRight: isSelected ? '3px solid var(--primary)' : '3px solid transparent',
            cursor: 'pointer',
          },
          onClick: () => emit('select', node),
        }, [
          hasChildren
            ? h('span', {
                class: 'tree-arrow',
                onClick: (e: Event) => { e.stopPropagation(); emit('toggle', node.id) },
              }, isExpanded ? '▼' : '▶')
            : h('span', { class: 'tree-leaf' }, '●'),
          h('span', {
            style: {
              fontWeight: props.depth < 2 ? '600' : '400',
              color: props.depth === 0 ? 'var(--text)' : props.depth === 1 ? seqColor(node.sequence) : 'var(--text3, #999)',
            },
          }, node.name),
          node.headCount !== undefined
            ? h('span', { style: 'font-size:11px;color:var(--text2);margin-left:4px' }, `(${node.headCount}人)`)
            : null,
        ]),
        hasChildren && isExpanded
          ? node.children!.map((child: OrgNode) =>
              h(OrgTreeItem, {
                key: child.id,
                node: child,
                depth: props.depth + 1,
                expandedSet: props.expandedSet,
                selectedId: props.selectedId,
                search: props.search,
                onSelect: (n: OrgNode) => emit('select', n),
                onToggle: (id: string) => emit('toggle', id),
              })
            )
          : null,
      ])
    }
  },
})

onMounted(() => {
  reload()
})
</script>

<style scoped>
.org-layout {
  display: grid;
  grid-template-columns: 320px 1fr;
  gap: 16px;
  min-height: 70vh;
}

.tree-panel {
  padding: 0 !important;
  overflow: hidden;
  display: flex;
  flex-direction: column;
}

.tree-header {
  padding: 16px 16px 12px;
  border-bottom: 1px solid var(--border);
}

.tree-body {
  flex: 1;
  overflow-y: auto;
  padding: 8px 0;
}

.search-input {
  width: 100%;
  padding: 8px 12px;
  border: 1px solid var(--border);
  border-radius: 6px;
  font-size: 13px;
  background: var(--bg, #fff);
  color: var(--text);
  outline: none;
}
.search-input:focus {
  border-color: var(--primary);
}

.tree-row {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 12px;
  cursor: pointer;
  font-size: 13px;
  transition: all 0.1s;
}
.tree-row:hover {
  background: rgba(44,108,255,0.04) !important;
}

.tree-arrow {
  width: 16px;
  text-align: center;
  cursor: pointer;
  color: var(--text2);
  font-size: 11px;
  flex-shrink: 0;
}

.tree-leaf {
  width: 16px;
  text-align: center;
  font-size: 8px;
  color: var(--border);
  flex-shrink: 0;
}

.detail-area {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.detail-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 16px;
  margin-bottom: 16px;
}

.detail-label {
  font-size: 11px;
  color: var(--text2);
}

.seq-dot {
  display: inline-block;
  width: 22px;
  height: 22px;
  border-radius: 11px;
  color: #fff;
  font-size: 10px;
  font-weight: 700;
  text-align: center;
  line-height: 22px;
}

.progress-track {
  flex: 1;
  height: 8px;
  background: var(--bg3, #f0f0f0);
  border-radius: 4px;
  overflow: hidden;
}
.progress-fill {
  height: 100%;
  border-radius: 4px;
  transition: width 0.3s;
}

.mini-progress-track {
  width: 60px;
  height: 6px;
  background: var(--bg3, #f0f0f0);
  border-radius: 3px;
  overflow: hidden;
}
.mini-progress-fill {
  height: 100%;
  border-radius: 3px;
}

.error-banner {
  padding: 8px 12px;
  border-radius: 8px;
  background: rgba(248,71,33,0.06);
  border: 1px solid rgba(248,71,33,0.2);
  margin-bottom: 12px;
  font-size: 12px;
  color: var(--red, #F84721);
}

.alert-info {
  padding: 10px 14px;
  background: rgba(250,173,20,0.04);
  border-radius: 8px;
  border: 1px solid rgba(250,173,20,0.12);
  font-size: 12px;
  color: #faad14;
}

.btn-red {
  background: var(--red, #F84721);
  color: #fff;
  border-color: var(--red, #F84721);
}
.btn-red:hover {
  opacity: 0.85;
}

.btn-sm {
  padding: 3px 10px;
  font-size: 11px;
}

.input-readonly {
  padding: 8px 12px;
  border: 1px solid var(--border);
  border-radius: 6px;
  font-size: 13px;
  cursor: not-allowed;
}

.form-group {
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.form-group label {
  font-size: 12px;
  color: var(--text2);
}
.form-group input,
.form-group select,
.form-group textarea {
  padding: 8px 12px;
  border: 1px solid var(--border);
  border-radius: 6px;
  font-size: 13px;
  background: var(--bg2, #fff);
  color: var(--text);
}
.form-group textarea {
  resize: vertical;
}

.modal-close {
  background: none;
  border: none;
  font-size: 18px;
  cursor: pointer;
  color: var(--text2);
}
.modal-close:hover {
  color: var(--text);
}
</style>

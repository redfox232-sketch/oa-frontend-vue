<template>
  <div class="page-container">
    <!-- KPI -->
    <div class="grid" style="grid-template-columns:repeat(4,1fr);gap:16px;margin-bottom:16px">
      <div class="kpi">
        <div class="kpi-label">ACTIVE 绑定</div>
        <div class="kpi-value" style="color:var(--gold)">{{ activeCount }}</div>
      </div>
      <div class="kpi">
        <div class="kpi-label">EXPIRED 过期</div>
        <div class="kpi-value" style="color:var(--red)">{{ expiredCount }}</div>
      </div>
      <div class="kpi">
        <div class="kpi-label">即将到期(30天内)</div>
        <div class="kpi-value" style="color:#fa8c16">{{ expiringCount }}</div>
      </div>
      <div class="kpi">
        <div class="kpi-label">HRBP人数</div>
        <div class="kpi-value" style="color:#13c2c2">{{ hrbpCount }}</div>
      </div>
    </div>

    <!-- 架构变更说明 -->
    <div class="card" style="margin-bottom:16px">
      <div class="card-body">
        <div class="grid" style="grid-template-columns:1fr 1fr;gap:24px">
          <div style="padding:12px;border-radius:8px;border:1px solid var(--red);background:rgba(248,71,33,0.05)">
            <div style="font-weight:600;color:var(--red);margin-bottom:4px">旧架构（已废除）</div>
            <div style="font-size:13px;color:var(--text2)">Z-L4B DataScope = ODC_FULL_COVERAGE，可穿透查看全部派驻团队 — 存在越权风险</div>
          </div>
          <div style="padding:12px;border-radius:8px;border:1px solid var(--green);background:rgba(0,185,107,0.05)">
            <div style="font-weight:600;color:var(--green);margin-bottom:4px">新架构（2026-04-11 生效）</div>
            <div style="font-size:13px;color:var(--text2)">Z-L4B DataScope = ASSIST_BOUND，只能访问 ASSIST_TEAM_REGISTRY 白名单团队 — 最小权限原则</div>
          </div>
        </div>
        <div style="border-top:1px solid var(--border);margin:12px 0"></div>
        <div style="padding:12px;border-radius:8px;border:1px solid var(--gold);background:rgba(250,173,20,0.05)">
          <div style="font-weight:600;color:var(--gold);margin-bottom:4px">403 ASSIST_SCOPE_NOT_REGISTERED</div>
          <div style="font-size:13px;color:var(--text2)">HRBP 尝试访问不在白名单的团队时触发，前端展示：团队未在辅助绑定名单内，请联系 Z-L5B 申请绑定授权</div>
        </div>
      </div>
    </div>

    <!-- 绑定白名单 -->
    <div class="card">
      <div class="card-header" style="display:flex;justify-content:space-between;align-items:center">
        <span>辅助绑定白名单 · ASSIST_TEAM_REGISTRY</span>
        <button class="btn btn-primary" @click="addVisible = true">+ 新增绑定</button>
      </div>
      <div class="card-body">
        <table class="table">
          <thead>
            <tr>
              <th style="width:90px">HRBP花名</th>
              <th style="width:90px">角色码</th>
              <th>绑定团队</th>
              <th style="width:210px">有效期</th>
              <th style="width:110px">申请人</th>
              <th style="width:90px">状态</th>
              <th style="width:120px">操作</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="record in bindings" :key="record.hrbp">
              <td>
                <span :style="{ color: record.status === 'ACTIVE' ? '#faad14' : '#999' }">{{ record.hrbp }}</span>
              </td>
              <td>{{ record.roleCode }}</td>
              <td>{{ record.teams }}</td>
              <td>
                <span :style="{ color: record.status === 'EXPIRED' ? 'var(--red)' : 'var(--text2)' }">{{ record.expiry }}</span>
              </td>
              <td>{{ record.applicant }}</td>
              <td>
                <span :class="statusBadge[record.status]">{{ record.status }}</span>
              </td>
              <td>
                <div style="display:flex;gap:8px">
                  <button v-if="record.status !== 'NONE'" class="btn btn-sm" @click="renewBinding(record)">续期</button>
                  <button v-if="record.status === 'ACTIVE'" class="btn btn-sm btn-red" @click="revokeBinding(record)">撤销</button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- 新增绑定弹窗 -->
    <div v-if="addVisible" class="modal-overlay" @click.self="addVisible = false">
      <div class="modal-panel" style="width:520px">
        <div class="modal-header">
          <span>新增 HRBP 辅助绑定</span>
          <button class="btn-close" @click="addVisible = false">&times;</button>
        </div>
        <div class="modal-body">
          <div class="form-group">
            <label>HRBP花名 <span style="color:red">*</span></label>
            <input v-model="addForm.hrbp" placeholder="输入HRBP花名" />
          </div>
          <div class="form-group">
            <label>角色码 <span style="color:red">*</span></label>
            <input v-model="addForm.roleCode" placeholder="如: Y-L4B" />
          </div>
          <div class="form-group">
            <label>绑定团队 <span style="color:red">*</span></label>
            <select v-model="addForm.teams" multiple style="height:100px">
              <option value="北斗中心·技术部">北斗中心·技术部</option>
              <option value="北斗中心·运营部">北斗中心·运营部</option>
              <option value="阵地Alpha·业务一部">阵地Alpha·业务一部</option>
              <option value="独立公司X·技术部">独立公司X·技术部</option>
            </select>
          </div>
          <div class="form-group">
            <label>有效期 <span style="color:red">*</span></label>
            <div style="display:flex;gap:8px;align-items:center">
              <input v-model="addForm.startDate" type="date" style="flex:1" />
              <span>~</span>
              <input v-model="addForm.endDate" type="date" style="flex:1" />
            </div>
          </div>
          <div style="padding:8px 12px;border-radius:6px;background:rgba(44,108,255,0.06);border:1px solid var(--border2);color:var(--text2);font-size:13px;margin-top:8px">
            绑定申请需 Z-L5B 审批，审批通过后立即生效
          </div>
        </div>
        <div class="modal-footer">
          <button class="btn" @click="addVisible = false">取消</button>
          <button class="btn btn-primary" @click="handleAdd" :disabled="submitting">
            {{ submitting ? '提交中...' : '确定' }}
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import { toast } from '@/utils/toast'

interface Binding {
  hrbp: string
  roleCode: string
  teams: string
  expiry: string
  applicant: string
  status: 'ACTIVE' | 'EXPIRED' | 'NONE'
}

const bindings = ref<Binding[]>([
  { hrbp: '飞羽', roleCode: 'Y-L4B', teams: '北斗中心·技术部 · 北斗中心·运营部', expiry: '2026-03-01 ~ 2026-09-01', applicant: 'Z-L5B·织女', status: 'ACTIVE' },
  { hrbp: '织梦', roleCode: 'Y-L4B', teams: '阵地Alpha·业务一部', expiry: '2026-02-15 ~ 2026-08-15', applicant: 'Z-L5B·织女', status: 'ACTIVE' },
  { hrbp: '暖风', roleCode: 'Y-L4B', teams: '北斗中心·技术部', expiry: '2026-04-01 ~ 2026-07-01', applicant: 'Z-L5B·织女', status: 'ACTIVE' },
  { hrbp: '旋风', roleCode: 'Y-L4B', teams: '独立公司X·技术部', expiry: '2026-01-10 ~ 2026-06-01', applicant: 'Z-L5B·织女', status: 'EXPIRED' },
  { hrbp: '流云', roleCode: 'Y-L4B', teams: '无绑定(NONE)', expiry: '—', applicant: '—', status: 'NONE' },
])

const statusBadge: Record<string, string> = { ACTIVE: 'badge-green', EXPIRED: 'badge-red', NONE: 'badge-gray' }

const activeCount = computed(() => bindings.value.filter(b => b.status === 'ACTIVE').length)
const expiredCount = computed(() => bindings.value.filter(b => b.status === 'EXPIRED').length)
const expiringCount = ref(1)
const hrbpCount = computed(() => bindings.value.length)

const addVisible = ref(false)
const submitting = ref(false)
const addForm = ref({ hrbp: '', roleCode: '', teams: [] as string[], startDate: '', endDate: '' })

function renewBinding(record: Binding) {
  toast.info(`续期申请已提交 · HRBP: ${record.hrbp}，需 Z-L5B 审批`)
}
function revokeBinding(record: Binding) {
  toast.warning(`已撤销 ${record.hrbp} 的辅助绑定授权`)
}
function handleAdd() {
  submitting.value = true
  setTimeout(() => {
    submitting.value = false
    addVisible.value = false
    toast.success('绑定申请已提交，等待 Z-L5B 审批')
    addForm.value = { hrbp: '', roleCode: '', teams: [], startDate: '', endDate: '' }
  }, 800)
}
</script>

<style scoped>
.page-container { padding: 0; }
</style>

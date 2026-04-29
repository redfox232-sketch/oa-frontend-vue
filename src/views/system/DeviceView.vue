<template>
  <div class="page-container">
    <!-- 搜索栏 -->
    <div class="card" style="margin-bottom:16px;padding:12px 16px">
      <form class="form-inline">
        <div class="form-group">
          <label>员工工号</label>
          <input v-model="searchForm.employeeId" placeholder="请输入工号" style="width:140px" />
        </div>
        <div class="form-group">
          <label>设备类型</label>
          <select v-model="searchForm.deviceType" style="width:130px">
            <option :value="undefined">全部</option>
            <option value="LAPTOP">LAPTOP</option>
            <option value="PHONE">PHONE</option>
            <option value="TABLET">TABLET</option>
            <option value="OTHER">OTHER</option>
          </select>
        </div>
        <div class="form-group">
          <label>状态</label>
          <select v-model="searchForm.status" style="width:160px">
            <option :value="undefined">全部</option>
            <option value="ACTIVE">ACTIVE</option>
            <option value="PENDING_DECLARATION">PENDING</option>
            <option value="LOST">LOST</option>
            <option value="DECOMMISSIONED">DECOMMISSIONED</option>
          </select>
        </div>
        <div class="form-group">
          <label>信任来源</label>
          <select v-model="searchForm.sourceTrust" style="width:150px">
            <option :value="undefined">全部</option>
            <option value="SELF_REPORTED">SELF_REPORTED</option>
            <option value="IT_VERIFIED">IT_VERIFIED</option>
            <option value="SUSPICIOUS">SUSPICIOUS</option>
          </select>
        </div>
        <div class="form-group" style="display:flex;gap:8px">
          <button type="button" class="btn btn-primary" @click="fetchDevices">查询</button>
          <button type="button" class="btn" @click="resetSearch">重置</button>
        </div>
      </form>
    </div>

    <!-- 主表格 -->
    <div class="card">
      <div class="card-header" style="display:flex;justify-content:space-between;align-items:center">
        <span>BYOD设备管理 (E6)</span>
        <button class="btn btn-primary" @click="openRegisterModal">注册设备</button>
      </div>
      <div class="card-body">
        <!-- Tabs -->
        <div class="tabs" style="margin-bottom:16px">
          <div class="tab" :class="{ active: activeTab === 'devices' }" @click="activeTab = 'devices'">设备台账</div>
          <div class="tab" :class="{ active: activeTab === 'recovery' }" @click="activeTab = 'recovery'">设备核销工单</div>
        </div>

        <!-- 设备台账 -->
        <div v-if="activeTab === 'devices'">
          <div v-if="loading" class="loading-text">加载中...</div>
          <table v-else class="table">
            <thead>
              <tr>
                <th style="width:70px">设备ID</th>
                <th style="width:100px">员工工号</th>
                <th style="width:90px">设备类型</th>
                <th style="width:130px">品牌/型号</th>
                <th style="width:130px">序列号</th>
                <th style="width:110px">状态</th>
                <th style="width:80px">TG绑定</th>
                <th style="width:120px">信任来源</th>
                <th style="width:160px">最后验证时间</th>
                <th style="width:240px">操作</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="record in deviceList" :key="record.id">
                <td>{{ record.id }}</td>
                <td>{{ record.employeeId }}</td>
                <td>{{ record.deviceType }}</td>
                <td>{{ (record.brand || '-') + ' / ' + (record.model || '-') }}</td>
                <td>{{ record.serialNumber }}</td>
                <td><span :class="'badge-' + (statusColorClass[record.status!] || 'gray')">{{ record.status }}</span></td>
                <td><span :class="record.tgUserId ? 'badge-green' : 'badge-gray'">{{ record.tgUserId ? '已绑定' : '未绑定' }}</span></td>
                <td><span :class="'badge-' + (trustColorClass[record.sourceTrust!] || 'gray')">{{ record.sourceTrust }}</span></td>
                <td>{{ record.lastVerifiedAt || '-' }}</td>
                <td style="display:flex;gap:6px;flex-wrap:wrap">
                  <button class="btn btn-sm" @click="openDetailModal(record)">详情</button>
                  <button class="btn btn-sm btn-primary" v-if="record.status === 'ACTIVE'" @click="openTgBindModal(record)">TG绑定</button>
                  <button class="btn btn-sm btn-red" @click="openWipeModal(record)">远程擦除</button>
                  <button class="btn btn-sm" @click="openWipeCommandsModal(record)">擦除记录</button>
                </td>
              </tr>
            </tbody>
          </table>
          <div class="table-footer">共 {{ deviceList.length }} 条</div>
        </div>

        <!-- 设备核销工单 -->
        <div v-if="activeTab === 'recovery'">
          <div v-if="recoveryLoading" class="loading-text">加载中...</div>
          <table v-else class="table">
            <thead>
              <tr>
                <th style="width:80px">工单ID</th>
                <th style="width:110px">员工工号</th>
                <th style="width:80px">设备ID</th>
                <th>设备序列号</th>
                <th style="width:100px">状态</th>
                <th style="width:160px">创建时间</th>
                <th style="width:100px">操作</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="record in recoveryList" :key="record.id">
                <td>{{ record.id }}</td>
                <td>{{ record.employeeId }}</td>
                <td>{{ record.deviceId }}</td>
                <td>{{ record.serialNumber }}</td>
                <td>
                  <span :class="record.status === 'PENDING' ? 'badge-orange' : 'badge-green'">
                    {{ record.status === 'PENDING' ? '待核销' : '已核销' }}
                  </span>
                </td>
                <td>{{ record.createdAt }}</td>
                <td>
                  <button
                    v-if="record.status === 'PENDING'"
                    class="btn btn-sm btn-primary"
                    @click="handleConfirmTicket(record)"
                  >确认核销</button>
                  <span v-else style="color:#999">已完成</span>
                </td>
              </tr>
            </tbody>
          </table>
          <div class="table-footer">共 {{ recoveryList.length }} 条</div>
        </div>
      </div>
    </div>

    <!-- 详情弹窗 -->
    <div v-if="detailVisible" class="modal-overlay" @click.self="detailVisible = false">
      <div class="modal-panel" style="width:700px">
        <div class="modal-header">
          <span>设备详情</span>
          <button class="btn-close" @click="detailVisible = false">&times;</button>
        </div>
        <div class="modal-body" v-if="currentDevice">
          <table class="descriptions">
            <tr><th>设备ID</th><td>{{ currentDevice.id }}</td><th>员工工号</th><td>{{ currentDevice.employeeId }}</td></tr>
            <tr><th>设备类型</th><td>{{ currentDevice.deviceType }}</td><th>品牌</th><td>{{ currentDevice.brand }}</td></tr>
            <tr><th>型号</th><td>{{ currentDevice.model }}</td><th>序列号</th><td>{{ currentDevice.serialNumber }}</td></tr>
            <tr><th>IMEI</th><td>{{ currentDevice.imei || '-' }}</td><th>设备指纹</th><td>{{ currentDevice.deviceFingerprint || '-' }}</td></tr>
            <tr><th>OS类型</th><td>{{ currentDevice.osType }}</td><th>是否BYOD</th><td>{{ currentDevice.isByod ? '是' : '否' }}</td></tr>
            <tr>
              <th>状态</th>
              <td><span :class="'badge-' + (statusColorClass[currentDevice.status!] || 'gray')">{{ currentDevice.status }}</span></td>
              <th>信任来源</th>
              <td><span :class="'badge-' + (trustColorClass[currentDevice.sourceTrust!] || 'gray')">{{ currentDevice.sourceTrust }}</span></td>
            </tr>
            <tr><th>最后验证时间</th><td>{{ currentDevice.lastVerifiedAt || '-' }}</td><th>TG用户ID</th><td>{{ currentDevice.tgUserId || '-' }}</td></tr>
            <tr><th>注册时间</th><td colspan="3">{{ currentDevice.registeredAt || '-' }}</td></tr>
          </table>
        </div>
      </div>
    </div>

    <!-- TG绑定弹窗 -->
    <div v-if="tgBindVisible" class="modal-overlay" @click.self="tgBindVisible = false">
      <div class="modal-panel" style="width:480px">
        <div class="modal-header">
          <span>TG账号绑定</span>
          <button class="btn-close" @click="tgBindVisible = false">&times;</button>
        </div>
        <div class="modal-body">
          <div class="form-group"><label>TG用户ID <span style="color:red">*</span></label><input v-model="tgBindForm.tgUserId" placeholder="请输入Telegram用户ID" /></div>
          <div class="form-group"><label>设备指纹</label><input v-model="tgBindForm.fingerprint" placeholder="可选" /></div>
        </div>
        <div class="modal-footer">
          <button class="btn" @click="tgBindVisible = false">取消</button>
          <button class="btn btn-primary" @click="handleTgBind" :disabled="tgBindLoading">{{ tgBindLoading ? '绑定中...' : '确定' }}</button>
        </div>
      </div>
    </div>

    <!-- 远程擦除弹窗 -->
    <div v-if="wipeVisible" class="modal-overlay" @click.self="wipeVisible = false">
      <div class="modal-panel" style="width:500px">
        <div class="modal-header">
          <span>发起远程擦除</span>
          <button class="btn-close" @click="wipeVisible = false">&times;</button>
        </div>
        <div class="modal-body">
          <div class="alert alert-error" style="margin-bottom:16px">
            <strong>警告：远程擦除操作不可撤销，将清除设备上所有企业数据！</strong>
          </div>
          <div class="form-group"><label>申请人工号 <span style="color:red">*</span></label><input v-model="wipeForm.requestorEmpNo" placeholder="请输入申请人工号" /></div>
          <div class="form-group"><label>擦除原因 <span style="color:red">*</span></label><textarea v-model="wipeForm.reason" rows="3" placeholder="请详细说明擦除原因"></textarea></div>
        </div>
        <div class="modal-footer">
          <button class="btn" @click="wipeVisible = false">取消</button>
          <button class="btn btn-red" @click="handleRemoteWipe" :disabled="wipeLoading">{{ wipeLoading ? '执行中...' : '确认擦除' }}</button>
        </div>
      </div>
    </div>

    <!-- 擦除记录弹窗 -->
    <div v-if="wipeCommandsVisible" class="modal-overlay" @click.self="wipeCommandsVisible = false">
      <div class="modal-panel" style="width:720px">
        <div class="modal-header">
          <span>擦除指令记录 - 设备 {{ currentDevice?.id }}</span>
          <button class="btn-close" @click="wipeCommandsVisible = false">&times;</button>
        </div>
        <div class="modal-body">
          <div v-if="wipeCommandsLoading" class="loading-text">加载中...</div>
          <table v-else class="table">
            <thead>
              <tr>
                <th style="width:80px">指令ID</th>
                <th style="width:160px">发起时间</th>
                <th style="width:100px">申请人</th>
                <th>原因</th>
                <th style="width:100px">执行状态</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="cmd in wipeCommands" :key="cmd.id">
                <td>{{ cmd.id }}</td>
                <td>{{ cmd.createdAt }}</td>
                <td>{{ cmd.requestorEmpNo }}</td>
                <td style="max-width:200px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap" :title="cmd.reason">{{ cmd.reason }}</td>
                <td>{{ cmd.status }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>

    <!-- 注册设备弹窗 -->
    <div v-if="registerVisible" class="modal-overlay" @click.self="registerVisible = false">
      <div class="modal-panel" style="width:500px">
        <div class="modal-header">
          <span>注册新设备</span>
          <button class="btn-close" @click="registerVisible = false">&times;</button>
        </div>
        <div class="modal-body">
          <div class="form-group"><label>员工工号 <span style="color:red">*</span></label><input v-model="registerForm.employeeId" placeholder="请输入员工工号" /></div>
          <div class="form-group">
            <label>设备类型 <span style="color:red">*</span></label>
            <select v-model="registerForm.deviceType">
              <option value="LAPTOP">LAPTOP</option>
              <option value="PHONE">PHONE</option>
              <option value="TABLET">TABLET</option>
              <option value="OTHER">OTHER</option>
            </select>
          </div>
          <div class="form-group"><label>品牌</label><input v-model="registerForm.brand" placeholder="如 Apple / Dell" /></div>
          <div class="form-group"><label>型号</label><input v-model="registerForm.model" placeholder="如 MacBook Pro 14" /></div>
          <div class="form-group"><label>序列号</label><input v-model="registerForm.serialNumber" placeholder="设备序列号" /></div>
          <div class="form-group"><label>OS类型</label><input v-model="registerForm.osType" placeholder="如 macOS 14 / iOS 17" /></div>
          <div class="form-group">
            <label>是否BYOD</label>
            <input type="checkbox" v-model="registerForm.isByod" />
          </div>
        </div>
        <div class="modal-footer">
          <button class="btn" @click="registerVisible = false">取消</button>
          <button class="btn btn-primary" @click="handleRegister" :disabled="registerLoading">{{ registerLoading ? '注册中...' : '确定' }}</button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue'
import { toast } from '@/utils/toast'
import { http } from '@/utils/request'
import type { DeviceRecord } from '@/api/hr'
import { listDevices, registerDevice, bindTgDevice, remoteWipe, listWipeCommands, listRecoveryTickets, confirmRecoveryTicket } from '@/api/hr'

const loading = ref(false)
const deviceList = ref<DeviceRecord[]>([])
const currentDevice = ref<DeviceRecord | null>(null)
const activeTab = ref('devices')

const searchForm = reactive({
  employeeId: '',
  deviceType: undefined as string | undefined,
  status: undefined as string | undefined,
  sourceTrust: undefined as string | undefined,
})

const statusColorClass: Record<string, string> = {
  ACTIVE: 'green',
  LOST: 'red',
  DECOMMISSIONED: 'gray',
  PENDING_DECLARATION: 'orange',
}

const trustColorClass: Record<string, string> = {
  IT_VERIFIED: 'blue',
  SUSPICIOUS: 'red',
  SELF_REPORTED: 'gray',
}


async function fetchDevices() {
  loading.value = true
  try {
    const params = {
      employeeId: searchForm.employeeId || undefined,
      deviceType: searchForm.deviceType || undefined,
      status: searchForm.status || undefined,
      sourceTrust: searchForm.sourceTrust || undefined,
    }
    const res = await listDevices(params)
    deviceList.value = (res as unknown as DeviceRecord[]) || []
  } catch (e: any) {
      toast.error(`加载失败: ${e?.message || e}`)
  } finally {
    loading.value = false
  }
}

function resetSearch() {
  searchForm.employeeId = ''
  searchForm.deviceType = undefined
  searchForm.status = undefined
  searchForm.sourceTrust = undefined
  fetchDevices()
}

// 详情弹窗
const detailVisible = ref(false)
function openDetailModal(record: DeviceRecord) {
  currentDevice.value = record
  detailVisible.value = true
}

// TG绑定
const tgBindVisible = ref(false)
const tgBindLoading = ref(false)
const tgBindForm = reactive({ tgUserId: '', fingerprint: '' })
function openTgBindModal(record: DeviceRecord) {
  currentDevice.value = record
  tgBindForm.tgUserId = record.tgUserId || ''
  tgBindForm.fingerprint = record.deviceFingerprint || ''
  tgBindVisible.value = true
}
async function handleTgBind() {
  if (!tgBindForm.tgUserId) {
    toast.warning('请填写TG用户ID')
    return
  }
  tgBindLoading.value = true
  try {
    await bindTgDevice(currentDevice.value!.id!, tgBindForm.tgUserId, tgBindForm.fingerprint || undefined)
    toast.success('TG绑定成功')
    tgBindVisible.value = false
    fetchDevices()
  } catch (e: any) {
    toast.error(`TG绑定失败: ${e?.message || e}`)
    tgBindVisible.value = false
  } finally {
    tgBindLoading.value = false
  }
}

// 远程擦除
const wipeVisible = ref(false)
const wipeLoading = ref(false)
const wipeForm = reactive({ requestorEmpNo: '', reason: '' })
function openWipeModal(record: DeviceRecord) {
  currentDevice.value = record
  wipeForm.requestorEmpNo = ''
  wipeForm.reason = ''
  wipeVisible.value = true
}
async function handleRemoteWipe() {
  if (!wipeForm.requestorEmpNo || !wipeForm.reason) {
    toast.warning('请填写申请人工号和擦除原因')
    return
  }
  wipeLoading.value = true
  try {
    await remoteWipe(currentDevice.value!.id!, wipeForm.requestorEmpNo, wipeForm.reason)
    toast.success('远程擦除指令已发送')
    wipeVisible.value = false
    fetchDevices()
  } catch (e: any) {
    toast.error(`远程擦除失败: ${e?.message || e}`)
    wipeVisible.value = false
  } finally {
    wipeLoading.value = false
  }
}

// 擦除记录
const wipeCommandsVisible = ref(false)
const wipeCommandsLoading = ref(false)
const wipeCommands = ref<any[]>([])
async function openWipeCommandsModal(record: DeviceRecord) {
  currentDevice.value = record
  wipeCommandsVisible.value = true
  wipeCommandsLoading.value = true
  try {
    const res = await listWipeCommands(record.id!)
    wipeCommands.value = (res as unknown as any[]) || []
  } catch (e: any) {
      toast.error(`加载失败: ${e?.message || e}`)
  }
}

// 注册设备
const registerVisible = ref(false)
const registerLoading = ref(false)
const registerForm = reactive<DeviceRecord>({
  employeeId: '',
  deviceType: 'LAPTOP',
  brand: '',
  model: '',
  serialNumber: '',
  osType: '',
  isByod: false,
})
function openRegisterModal() {
  registerForm.employeeId = ''
  registerForm.deviceType = 'LAPTOP'
  registerForm.brand = ''
  registerForm.model = ''
  registerForm.serialNumber = ''
  registerForm.osType = ''
  registerForm.isByod = false
  registerVisible.value = true
}
async function handleRegister() {
  if (!registerForm.employeeId || !registerForm.deviceType) {
    toast.warning('请填写员工工号和设备类型')
    return
  }
  registerLoading.value = true
  try {
    await registerDevice(registerForm.employeeId, { ...registerForm })
    toast.success('设备注册成功')
    registerVisible.value = false
    fetchDevices()
  } catch (e: any) {
    toast.error(`设备注册失败: ${e?.message || e}`)
    registerVisible.value = false
  } finally {
    registerLoading.value = false
  }
}

// ─── 设备核销工单 ────────────────────────────────────────────────────────────
const recoveryLoading = ref(false)
const recoveryList = ref<any[]>([])
async function fetchRecoveryTickets() {
  recoveryLoading.value = true
  try {
    const res = await listRecoveryTickets()
    recoveryList.value = (res as any[]) || []
  } catch (e: any) {
      toast.error(`加载失败: ${e?.message || e}`)
  }
}
async function handleConfirmTicket(record: any) {
  if (!confirm('确认核销该设备？')) return
  try {
    await confirmRecoveryTicket(record.id)
    toast.success('核销确认成功')
    fetchRecoveryTickets()
  } catch (e: any) {
    toast.error(`核销失败: ${e?.message || e}`)
  }
}

onMounted(() => { fetchDevices(); fetchRecoveryTickets() })
</script>

<style scoped>
.page-container { padding: 0; }
.loading-text { text-align: center; padding: 40px; color: #999; }
.table-footer { font-size: 12px; color: #999; padding: 8px 0; text-align: right; }
</style>

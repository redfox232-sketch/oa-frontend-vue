<template>
  <div class="page-container">
    <div class="alert alert-warning" style="margin-bottom:16px">
      <strong>双签规则：</strong>GM 与 HRBP 须在 48 小时内分别独立签署。任一方超时未签将自动升级至 L6 仲裁。
    </div>

    <div class="card">
      <div class="card-title">待双签工单</div>
      <table>
        <thead>
          <tr>
            <th style="width:130px">工单号</th>
            <th style="width:90px">花名</th>
            <th style="width:100px">清退类型</th>
            <th style="width:120px">最后工作日</th>
            <th style="width:110px">GM签署</th>
            <th style="width:120px">HRBP签署</th>
            <th style="width:90px">SLA</th>
            <th style="width:180px">操作</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="record in pendingData" :key="record.id">
            <td>{{ record.caseNo }}</td>
            <td>{{ record.flowerName }}</td>
            <td>{{ record.caseType }}</td>
            <td>{{ record.lastWorkDay }}</td>
            <td>
              <span v-if="record.gmSigned" class="badge-green">GM已签</span>
              <span v-else class="badge-blue">待GM签署</span>
            </td>
            <td>
              <span v-if="record.hrSigned" class="badge-green">HRBP已签</span>
              <span v-else class="badge-blue">待HRBP签署</span>
            </td>
            <td>
              <span :style="{ color: record.slaHours < 12 ? '#ff4d4f' : '#faad14', fontWeight: record.slaHours < 12 ? 700 : 400 }">
                {{ record.slaHours < 0 ? '已超时' : `剩余 ${record.slaHours}h` }}
              </span>
            </td>
            <td>
              <div style="display:flex;gap:6px">
                <button
                  class="btn btn-sm btn-primary"
                  :disabled="record.gmSigned"
                  @click="confirmSign(record, 'GM')"
                >GM签署</button>
                <button
                  class="btn btn-sm"
                  :disabled="record.hrSigned"
                  @click="confirmSign(record, 'HR')"
                >HRBP签署</button>
              </div>
            </td>
          </tr>
          <tr v-if="pendingData.length === 0">
            <td colspan="8" class="empty-state">暂无待双签工单</td>
          </tr>
        </tbody>
      </table>
    </div>

    <!-- 已完成双签 -->
    <div class="card" style="margin-top:16px">
      <div class="card-title">已完成双签</div>
      <table>
        <thead>
          <tr>
            <th>工单号</th>
            <th style="width:90px">花名</th>
            <th style="width:160px">双签完成时间</th>
            <th style="width:110px">权限清零</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="record in doneData" :key="record.id">
            <td>{{ record.caseNo }}</td>
            <td>{{ record.flowerName }}</td>
            <td>{{ record.doneTime }}</td>
            <td>
              <span :class="record.cleared ? 'badge-green' : 'badge-blue'">{{ record.cleared ? '权限已清零' : '待清零' }}</span>
            </td>
          </tr>
          <tr v-if="doneData.length === 0">
            <td colspan="4" class="empty-state">暂无记录</td>
          </tr>
        </tbody>
      </table>
    </div>

    <!-- 双签详情弹窗 -->
    <div v-if="detailVisible" class="modal-overlay" @click.self="detailVisible = false">
      <div class="modal-panel" style="max-width:600px">
        <div class="modal-title">
          双签详情
          <button class="btn btn-sm btn-ghost" @click="detailVisible = false">X</button>
        </div>
        <template v-if="currentCase">
          <div class="descriptions" style="margin-bottom:16px">
            <div class="desc-item">
              <div class="desc-label">工单号</div>
              <div class="desc-value">{{ currentCase.caseNo }}</div>
            </div>
            <div class="desc-item">
              <div class="desc-label">员工花名</div>
              <div class="desc-value">{{ currentCase.flowerName }}</div>
            </div>
            <div class="desc-item">
              <div class="desc-label">清退类型</div>
              <div class="desc-value">{{ currentCase.caseType }}</div>
            </div>
            <div class="desc-item">
              <div class="desc-label">最后工作日</div>
              <div class="desc-value">{{ currentCase.lastWorkDay }}</div>
            </div>
          </div>
          <div class="timeline">
            <div class="timeline-item" style="--dot-color: #52c41a">
              <div class="timeline-dot"></div>
              <div class="timeline-content">工单发起 · {{ currentCase.createTime }}</div>
            </div>
            <div class="timeline-item" :style="{ '--dot-color': currentCase.gmSigned ? '#52c41a' : '#1677ff' }">
              <div class="timeline-dot"></div>
              <div class="timeline-content">GM签署 · {{ currentCase.gmSigned ? currentCase.gmSignTime : '待签署' }}</div>
            </div>
            <div class="timeline-item" :style="{ '--dot-color': currentCase.hrSigned ? '#52c41a' : '#1677ff' }">
              <div class="timeline-dot"></div>
              <div class="timeline-content">HRBP签署 · {{ currentCase.hrSigned ? currentCase.hrSignTime : '待签署' }}</div>
            </div>
            <div class="timeline-item" style="--dot-color: #d9d9d9">
              <div class="timeline-dot"></div>
              <div class="timeline-content">权限清零 · 最后工作日 18:00 执行</div>
            </div>
          </div>
        </template>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { toast } from '@/utils/toast'
import { listDualSign, gmSign, hrSign as hrSignApi } from '@/api/offboarding'

const detailVisible = ref(false)
const currentCase = ref<any>(null)

const pendingData = ref<any[]>([])
const doneData = ref<any[]>([])

function confirmSign(record: any, role: string) {
  const msg = role === 'GM'
    ? '确认为该清退工单签署？签署后不可撤回。'
    : '确认以HRBP身份签署？'
  if (!confirm(msg)) return
  sign(record, role)
}

async function sign(record: any, role: string) {
  try {
    if (role === 'GM') { await gmSign(record.id); record.gmSigned = true }
    else { await hrSignApi(record.id); record.hrSigned = true }
    if (record.gmSigned && record.hrSigned) toast.success('双签已完成，将于最后工作日18:00自动清零权限')
    else toast.success(`${role === 'GM' ? 'GM' : 'HRBP'} 签署成功`)
  } catch { toast.error('签署失败，请重试') }
}

async function fetchDualSign() {
  try {
    const res = await listDualSign({ page: 1, size: 20 })
    if (res && (res as any).records) {
      pendingData.value = (res as any).records
    }
  } catch (e: any) {
      toast.error(`加载失败: ${e?.message || e}`)
  }
}

onMounted(fetchDualSign)
</script>

<style scoped>
.page-container { padding: 0; }
.alert {
  padding: 12px 16px;
  border-radius: 6px;
  font-size: 13px;
}
.alert-warning {
  background: var(--gold-light, #fff7e6);
  border: 1px solid var(--gold-border, #ffd591);
  color: var(--text, #333);
}
.timeline {
  padding-left: 16px;
}
.timeline-item {
  position: relative;
  padding: 0 0 20px 20px;
  border-left: 2px solid var(--border, #e8e8e8);
}
.timeline-item:last-child {
  border-left-color: transparent;
  padding-bottom: 0;
}
.timeline-dot {
  position: absolute;
  left: -7px;
  top: 2px;
  width: 12px;
  height: 12px;
  border-radius: 50%;
  background: var(--dot-color, #d9d9d9);
  border: 2px solid #fff;
}
.timeline-content {
  font-size: 13px;
  color: var(--text3, #555);
}
</style>

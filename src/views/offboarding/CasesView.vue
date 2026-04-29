<template>
  <div class="page-container">
    <div class="kpi-row" style="grid-template-columns: repeat(4, 1fr)">
      <div class="kpi">
        <div class="kpi-val" style="color:#ff4d4f">3</div>
        <div class="kpi-label">进行中清退</div>
      </div>
      <div class="kpi">
        <div class="kpi-val" style="color:#faad14">2</div>
        <div class="kpi-label">待双签</div>
      </div>
      <div class="kpi">
        <div class="kpi-val" style="color:#52c41a">5</div>
        <div class="kpi-label">本月完成</div>
      </div>
      <div class="kpi">
        <div class="kpi-val" style="color:#722ed1">{{ suspendedCount }}</div>
        <div class="kpi-label">停薪留职(SUSPENDED)</div>
      </div>
    </div>

    <!-- 停薪留职面板 -->
    <div class="card">
      <div class="card-title">停薪留职管理 · SUSPENDED</div>
      <div class="alert alert-info" style="margin-bottom:12px">
        <strong>停薪留职规则（F-A2-SUSPENDED）</strong>
        <div style="margin-top:4px;font-size:12px;color:var(--text2)">
          最长3个月，期间账号不发薪但保留编制占用。到期自动转为清退或恢复，须 Y-L5A1 书面审批。
        </div>
      </div>
      <table>
        <thead>
          <tr>
            <th style="width:80px">工号</th>
            <th style="width:80px">花名</th>
            <th style="width:90px">部门</th>
            <th style="width:110px">停薪开始</th>
            <th style="width:110px">到期日</th>
            <th style="width:110px">剩余时限</th>
            <th style="width:120px">审批人</th>
            <th style="width:150px">操作</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="record in suspendedList" :key="record.empNo">
            <td>{{ record.empNo }}</td>
            <td>{{ record.flowerName }}</td>
            <td>{{ record.dept }}</td>
            <td>{{ record.startDate }}</td>
            <td>{{ record.endDate }}</td>
            <td>
              <span :class="record.remainingDays <= 14 ? 'badge-red' : 'badge-gold'">
                剩余 {{ record.remainingDays }} 天
              </span>
            </td>
            <td>{{ record.applicant }}</td>
            <td>
              <div style="display:flex;gap:6px">
                <button class="btn btn-sm" @click="resumeEmployee(record)">恢复在职</button>
                <button class="btn btn-sm btn-red" @click="terminateSuspended(record)">转清退</button>
              </div>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <div class="card">
      <div class="card-title" style="justify-content:space-between">
        <div style="display:flex;align-items:center;gap:8px">
          <span>清退工单</span>
          <span class="badge-red" style="border-radius:10px;min-width:18px;text-align:center">3</span>
        </div>
        <button class="btn btn-sm btn-red" @click="openCreate">+ 发起清退</button>
      </div>

      <table>
        <thead>
          <tr>
            <th style="width:130px">工单号</th>
            <th style="width:90px">花名</th>
            <th style="width:100px">类型</th>
            <th style="width:320px">流程阶段</th>
            <th style="width:90px">SLA</th>
            <th style="width:150px">发起时间</th>
            <th style="width:100px">操作</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="record in caseData" :key="record.id">
            <td>{{ record.caseNo }}</td>
            <td>{{ record.flowerName }}</td>
            <td>
              <span :class="'badge-' + typeColorCss[record.caseType]">{{ typeText[record.caseType] }}</span>
            </td>
            <td>
              <div class="steps" style="margin-bottom:0">
                <div class="step" :class="record.stageNum >= 0 ? (record.stageNum > 0 ? 'done' : 'active') : ''">
                  <span class="step-number">1</span> F级锁定
                </div>
                <div class="step" :class="record.stageNum >= 1 ? (record.stageNum > 1 ? 'done' : 'active') : ''">
                  <span class="step-number">2</span> 双签
                </div>
                <div class="step" :class="record.stageNum >= 2 ? (record.stageNum > 2 ? 'done' : 'active') : ''">
                  <span class="step-number">3</span> 权限清零
                </div>
              </div>
            </td>
            <td>
              <span :style="{ color: record.slaHours < 24 ? '#ff4d4f' : '#666' }">
                剩余 {{ record.slaHours }}h
              </span>
            </td>
            <td>{{ record.createTime }}</td>
            <td>
              <div style="display:flex;align-items:center;gap:8px">
                <a @click="openDetail(record)" style="color:var(--primary);cursor:pointer">查看</a>
                <span v-if="record.stageNum === 1" style="color:#999">|</span>
                <a @click="openDualSign(record)" v-if="record.stageNum === 1" style="color:#faad14;cursor:pointer">双签</a>
              </div>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <!-- 发起清退弹窗 -->
    <div v-if="createVisible" class="modal-overlay" @click.self="createVisible = false">
      <div class="modal-panel" style="max-width:600px">
        <div class="modal-title">
          发起清退工单
          <button class="btn btn-sm btn-ghost" @click="createVisible = false">X</button>
        </div>
        <form @submit.prevent="handleCreate">
          <div class="form-group" style="margin-bottom:12px">
            <label>被清退员工</label>
            <select v-model="createForm.empNo">
              <option value="" disabled>选择员工</option>
              <option value="L005">L005 · 朝霞 · 市场部</option>
              <option value="L008">L008 · 周十 · 运营部</option>
            </select>
          </div>
          <div class="form-group" style="margin-bottom:12px">
            <label>清退类型</label>
            <select v-model="createForm.caseType">
              <option value="" disabled>选择类型</option>
              <option value="PERF_F">绩效F级清退</option>
              <option value="VIOLATION">严重违规</option>
              <option value="NORMAL">标准离职</option>
              <option value="SUSPENDED">停薪留职(SUSPENDED)</option>
            </select>
          </div>
          <div class="form-group" style="margin-bottom:12px">
            <label>事实陈述</label>
            <textarea v-model="createForm.statement" rows="4" placeholder="详述清退原因和事实依据"></textarea>
          </div>
          <div class="form-group" style="margin-bottom:12px">
            <label>证据附件</label>
            <input type="file" />
          </div>
          <div class="form-group" style="margin-bottom:12px">
            <label>审批路由</label>
            <div class="steps" style="flex-direction:column;gap:4px">
              <div class="step active"><span class="step-number">1</span> Y-L5A1 发起确认</div>
              <div class="step"><span class="step-number">2</span> GM + HRBP 双签</div>
              <div class="step"><span class="step-number">3</span> 权限清零（最后工作日18:00）</div>
            </div>
          </div>
          <div class="modal-footer">
            <button type="button" class="btn" @click="createVisible = false">取消</button>
            <button type="submit" class="btn btn-primary" :disabled="creating">
              {{ creating ? '提交中...' : '确定' }}
            </button>
          </div>
        </form>
      </div>
    </div>

    <!-- 工单详情弹窗 -->
    <div v-if="detailVisible" class="modal-overlay" @click.self="detailVisible = false">
      <div class="modal-panel" style="max-width:600px">
        <div class="modal-title">
          清退工单详情
          <button class="btn btn-sm btn-ghost" @click="detailVisible = false">X</button>
        </div>
        <template v-if="detailRecord">
          <div class="descriptions" style="margin-bottom:16px">
            <div class="desc-item">
              <div class="desc-label">工单号</div>
              <div class="desc-value">{{ detailRecord.caseNo }}</div>
            </div>
            <div class="desc-item">
              <div class="desc-label">花名</div>
              <div class="desc-value">{{ detailRecord.flowerName }}</div>
            </div>
            <div class="desc-item">
              <div class="desc-label">清退类型</div>
              <div class="desc-value">
                <span :class="'badge-' + typeColorCss[detailRecord.caseType]">{{ typeText[detailRecord.caseType] }}</span>
              </div>
            </div>
            <div class="desc-item">
              <div class="desc-label">发起时间</div>
              <div class="desc-value">{{ detailRecord.createTime }}</div>
            </div>
            <div class="desc-item">
              <div class="desc-label">SLA剩余</div>
              <div class="desc-value">
                <span :style="{color: detailRecord.slaHours<24?'#ff4d4f':'#666'}">{{ detailRecord.slaHours }}h</span>
              </div>
            </div>
            <div class="desc-item">
              <div class="desc-label">当前阶段</div>
              <div class="desc-value">
                <span class="badge-blue">{{ ['F级锁定','待双签','权限清零'][detailRecord.stageNum] }}</span>
              </div>
            </div>
          </div>
          <div class="steps" style="margin-bottom:20px">
            <div class="step" :class="detailRecord.stageNum >= 0 ? (detailRecord.stageNum > 0 ? 'done' : 'active') : ''">
              <span class="step-number">1</span> F级锁定
            </div>
            <div class="step" :class="detailRecord.stageNum >= 1 ? (detailRecord.stageNum > 1 ? 'done' : 'active') : ''">
              <span class="step-number">2</span> GM+HRBP双签
            </div>
            <div class="step" :class="detailRecord.stageNum >= 2 ? 'active' : ''">
              <span class="step-number">3</span> 权限清零
            </div>
          </div>
          <div style="text-align:right" v-if="detailRecord.stageNum===1">
            <button class="btn btn-primary" @click="detailVisible=false; router.push('/offboarding/dual-sign')">进入双签流程</button>
          </div>
        </template>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { toast } from '@/utils/toast'
import { listCases } from '@/api/offboarding'

const router = useRouter()
const createVisible = ref(false)
const creating = ref(false)
const detailVisible = ref(false)
const detailRecord = ref<any>(null)
const createForm = reactive({ empNo: '', caseType: '', statement: '' })
const typeColorCss: Record<string, string> = { PERF_F: 'red', VIOLATION: 'gold', NORMAL: 'gray', SUSPENDED: 'purple' }
const typeText: Record<string, string> = { PERF_F: 'F级清退', VIOLATION: '严重违规', NORMAL: '标准离职', SUSPENDED: '停薪留职' }

// 停薪留职
const suspendedCount = ref(2)
const suspendedList = ref([
  { empNo: 'L012', flowerName: '冷月', dept: '产品部', startDate: '2026-03-01', endDate: '2026-06-01', remainingDays: 49, applicant: 'Y-L5A1·墨渊' },
  { empNo: 'L019', flowerName: '星河', dept: '技术部', startDate: '2026-03-15', endDate: '2026-06-15', remainingDays: 12, applicant: 'Y-L5A1·墨渊' },
])
function resumeEmployee(record: any) { toast.success(`${record.flowerName} 已恢复在职，编制状态更新为 ACTIVE`) }
function terminateSuspended(record: any) { toast.warning(`已发起 ${record.flowerName} 的清退流程`) }

const caseData = ref<any[]>([])

function openCreate() { createVisible.value = true }
function openDetail(record: any) { detailRecord.value = record; detailVisible.value = true }
function openDualSign(_record: any) { router.push('/offboarding/dual-sign') }
async function fetchCases() {
  try {
    const res = await listCases({ page: 1, size: 20 })
    if (res && (res as any).records) {
      caseData.value = (res as any).records
    }
  } catch (e: any) {
      toast.error(`加载失败: ${e?.message || e}`)
  }
}
async function handleCreate() {
  creating.value = true
  setTimeout(() => { creating.value = false; createVisible.value = false; toast.success('清退工单已创建，等待GM+HRBP双签') }, 900)
}

onMounted(fetchCases)
</script>

<style scoped>
.page-container { padding: 0; }
.alert {
  padding: 12px 16px;
  border-radius: 6px;
  font-size: 13px;
}
.alert-info {
  background: var(--primary-light, #f0f7ff);
  border: 1px solid var(--primary-border, #91caff);
  color: var(--text, #333);
}
</style>

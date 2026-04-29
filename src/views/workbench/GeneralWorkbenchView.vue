<template>
  <div class="general-wb">
    <!-- Core 模块（4个，常驻）-->
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:16px;margin-bottom:8px">
      <!-- 全局待办中心 -->
      <div class="card">
        <div class="card-title">全局待办中心</div>
        <div style="max-height:220px;overflow-y:auto">
          <div v-if="loadingTodo" class="empty-state" style="padding:20px">加载中...</div>
          <div v-else-if="todoList.length === 0" class="empty-state" style="padding:20px">暂无待办</div>
          <div v-else>
            <div v-for="item in todoList" :key="item.id" class="list-item">
              <div style="display:flex;align-items:center;gap:6px">
                <span :class="'badge-' + priorityBadge(item.priority)">{{ item.module }}</span>
                <span style="font-size:13px">{{ item.title }}</span>
              </div>
              <div style="font-size:11px;color:var(--text2);margin-top:2px">{{ item.deadline }}</div>
            </div>
          </div>
        </div>
      </div>

      <!-- 通知中心 -->
      <div class="card">
        <div class="card-title">通知中心</div>
        <div style="max-height:220px;overflow-y:auto">
          <div v-if="loadingNotice" class="empty-state" style="padding:20px">加载中...</div>
          <div v-else-if="noticeList.length === 0" class="empty-state" style="padding:20px">暂无通知</div>
          <div v-else>
            <div v-for="item in noticeList" :key="item.id" class="list-item" style="display:flex;gap:8px;align-items:flex-start">
              <span
                class="notice-dot"
                :style="{ background: item.read ? '#d9d9d9' : '#1677ff' }"
              ></span>
              <div>
                <div style="font-size:13px">{{ item.content }}</div>
                <div style="font-size:11px;color:#999">{{ item.time }}</div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- 个人信息看板 -->
      <div class="card">
        <div class="card-title">个人信息看板</div>
        <div class="descriptions">
          <div class="desc-item">
            <div class="desc-label">本月出勤</div>
            <div class="desc-value">{{ personalInfo.attendance }} 天</div>
          </div>
          <div class="desc-item">
            <div class="desc-label">剩余年假</div>
            <div class="desc-value">{{ personalInfo.annualLeave }} 天</div>
          </div>
          <div class="desc-item">
            <div class="desc-label">合同到期</div>
            <div class="desc-value">{{ personalInfo.contractEnd }}</div>
          </div>
          <div class="desc-item">
            <div class="desc-label">绩效周期</div>
            <div class="desc-value">{{ personalInfo.perfCycle }}</div>
          </div>
          <div class="desc-item">
            <div class="desc-label">所属序列</div>
            <div class="desc-value">
              <span :class="'badge-' + seqBadge(personalInfo.seq)">{{ personalInfo.seq }}</span>
            </div>
          </div>
          <div class="desc-item">
            <div class="desc-label">当前职级</div>
            <div class="desc-value">{{ personalInfo.grade }}</div>
          </div>
        </div>
      </div>

      <!-- 公告栏 -->
      <div class="card">
        <div class="card-title">公告栏</div>
        <div style="max-height:160px;overflow-y:auto">
          <div v-for="item in bulletins" :key="item.id" class="list-item">
            <div style="display:flex;align-items:center;gap:6px">
              <span v-if="item.important" class="badge-red">重要</span>
              <span style="font-size:13px">{{ item.title }}</span>
            </div>
            <div style="font-size:11px;color:var(--text2);margin-top:2px">{{ item.date }}</div>
          </div>
        </div>
      </div>
    </div>

    <!-- Optional 模块（按配置展示）-->
    <div v-if="enabledOptional.length > 0" style="display:grid;grid-template-columns:1fr 1fr;gap:16px">
      <!-- 日历·截点预警 -->
      <div v-if="hasModule('CALENDAR_ALERT')" class="card">
        <div class="card-title">日历·截点预警</div>
        <div class="timeline">
          <div v-for="e in calendarEvents" :key="e.id" class="timeline-item"
            :style="{ '--dot-color': e.urgent ? '#ff4d4f' : '#1677ff' }">
            <div class="timeline-dot"></div>
            <div class="timeline-content">
              <span style="font-size:12px;color:#999;margin-right:6px">{{ e.date }}</span>
              {{ e.title }}
            </div>
          </div>
        </div>
      </div>

      <!-- 快捷方式面板 -->
      <div v-if="hasModule('SHORTCUT_PANEL')" class="card">
        <div class="card-title">快捷方式面板</div>
        <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px">
          <button v-for="link in shortcuts" :key="link.key"
            class="btn btn-ghost btn-sm" style="font-size:12px;width:100%">
            {{ link.label }}
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { getGeneralWorkbench } from '@/api/workbench'
import { getTodoTasks } from '@/api/workflow'
import { getMyNotifications } from '@/api/notice'

// --- State ---
const loadingTodo = ref(false)
const loadingNotice = ref(false)
const enabledOptional = ref<string[]>([])

const todoList = ref<any[]>([])

const noticeList = ref<any[]>([])

const personalInfo = ref({
  attendance: 18,
  annualLeave: 7,
  contractEnd: '2027-06-30',
  perfCycle: '2026-Q2（进行中）',
  seq: 'Z',
  grade: 'M3',
})

const bulletins = ref([
  { id: 1, title: '关于2026年Q2绩效周期启动的通知', date: '2026-04-10', important: true },
  { id: 2, title: '五一放假安排公告', date: '2026-04-08', important: false },
  { id: 3, title: '报销流程优化说明', date: '2026-04-05', important: false },
])

const calendarEvents = ref([
  { id: 1, date: '04/15', title: 'F1绩效评分截止', urgent: true },
  { id: 2, date: '04/18', title: '4月薪资审核截止', urgent: true },
  { id: 3, date: '04/25', title: '团队建设活动', urgent: false },
  { id: 4, date: '05/01', title: '劳动节假期开始', urgent: false },
])

const shortcuts = ref([
  { key: 'leave', label: '发起请假' },
  { key: 'expense', label: '报销申请' },
  { key: 'perf', label: '绩效打分' },
  { key: 'hc', label: 'HC申请' },
  { key: 'audit', label: '审计查询' },
  { key: 'salary', label: '薪资查询' },
])

// --- Helpers ---
function hasModule(key: string) {
  return enabledOptional.value.includes(key)
}

function priorityBadge(priority: string) {
  return priority === 'high' ? 'red' : priority === 'medium' ? 'gold' : 'gray'
}

function seqBadge(seq: string) {
  return seq === 'Z' ? 'blue' : seq === 'Y' ? 'gold' : 'gold'
}

// --- Init ---
onMounted(async () => {
  try {
    const res = await getGeneralWorkbench()
    const wb = res as any
    const optionals = (wb.enabledModules ?? [])
      .filter((m: any) => m.tier !== 'CORE' && m.enabled)
      .map((m: any) => m.moduleKey)
    enabledOptional.value = optionals
  } catch {
    enabledOptional.value = ['CALENDAR_ALERT', 'SHORTCUT_PANEL']
  }

  // 加载待办（接 workflow/tasks/todo）
  loadingTodo.value = true
  try {
    const res = await getTodoTasks()
    if (Array.isArray(res)) {
      todoList.value = res.slice(0, 5).map((t: any, i: number) => ({
        id: t.taskId ?? i,
        module: t.bizType ?? '审批',
        title: t.taskName ?? t.title ?? '待办事项',
        deadline: t.createTime ?? '',
        priority: t.priority === 1 ? 'high' : t.priority === 2 ? 'medium' : 'low',
      }))
    }
  } catch (e: any) {
      console.error('加载失败:', e)
  }

  // 加载通知（接 notice）
  loadingNotice.value = true
  try {
    const res = await getMyNotifications({ page: 1, size: 5 })
    const records = res?.records ?? []
    if (records.length > 0) {
      noticeList.value = records.map((n: any, i: number) => ({
        id: n.id ?? i,
        content: n.content ?? n.title ?? '通知',
        time: n.createdAt ?? '',
        read: n.isRead === true,
      }))
    } else {
      throw new Error('empty')
    }
  } catch (e: any) {
      console.error('加载失败:', e)
  }
})
</script>

<style scoped>
.general-wb { padding: 0; }
.list-item {
  padding: 8px 0;
  border-bottom: 1px solid var(--border, #e8e8e8);
}
.list-item:last-child { border-bottom: none; }
.notice-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  flex-shrink: 0;
  margin-top: 6px;
}
.timeline {
  padding-left: 16px;
}
.timeline-item {
  position: relative;
  padding: 0 0 16px 20px;
  border-left: 2px solid var(--border, #e8e8e8);
  font-size: 13px;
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
  color: var(--text3, #555);
}
</style>

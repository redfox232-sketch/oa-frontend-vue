<template>
  <div class="page-container">
    <!-- KPI -->
    <div class="kpi-row" style="grid-template-columns: repeat(3, 1fr); margin-bottom:16px">
      <div class="kpi">
        <div class="kpi-val" style="color:#52c41a">{{ kpi.onlineUsers }}</div>
        <div class="kpi-label">在线用户数</div>
      </div>
      <div class="kpi">
        <div class="kpi-val" style="color:#1890ff">{{ kpi.activeSessions }}</div>
        <div class="kpi-label">活跃会话</div>
      </div>
      <div class="kpi">
        <div class="kpi-val" style="color:#faad14">{{ kpi.todayLogins }}</div>
        <div class="kpi-label">今日登录</div>
      </div>
    </div>

    <!-- 会话列表 -->
    <div class="card">
      <div class="card-title" style="margin-bottom:12px">会话管理</div>
      <table>
        <thead>
          <tr>
            <th>会话ID</th>
            <th style="width:80px">用户名</th>
            <th style="width:120px">IP地址</th>
            <th style="width:100px">设备</th>
            <th style="width:140px">登录时间</th>
            <th style="width:140px">最后活跃</th>
            <th style="width:100px">操作</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="row in list" :key="row.sessionId">
            <td style="font-family:monospace">{{ truncateId(row.sessionId) }}</td>
            <td>{{ row.username }}</td>
            <td>{{ row.ip }}</td>
            <td>{{ row.device }}</td>
            <td>{{ row.loginTime }}</td>
            <td>{{ row.lastActive }}</td>
            <td>
              <button class="btn btn-red btn-sm" @click="handleKill(row)">踢下线</button>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { getSessionList, killSession } from '@/api/security'
import { toast } from '@/utils/toast'

interface SessionRow {
  sessionId: string
  username: string
  ip: string
  device: string
  loginTime: string
  lastActive: string
}

/* ---- KPI ---- */
const kpi = ref({ onlineUsers: 0, activeSessions: 0, todayLogins: 0 })

/* ---- 数据 ---- */
const list = ref<SessionRow[]>([])

const truncateId = (id: string) => {
  if (!id || id.length < 16) return id
  return id.slice(0, 10) + '...' + id.slice(-6)
}

const handleKill = async (row: SessionRow) => {
  try {
    await killSession(row.sessionId)
    toast.success('已踢下线')
  } catch (e: any) {
    toast.error(`踢下线失败: ${e?.message || e}`)
  }
}

/* ---- 初始化 ---- */
const fetchList = async () => {
  try {
    const res = await getSessionList()
    if (res && Array.isArray(res)) {
      list.value = res
    }
  } catch (e: any) {
    toast.error(`加载失败: ${e?.message || e}`)
  }
}
fetchList()
</script>

<template>
  <div class="login-container">
    <div class="login-card">
      <!-- Logo + 标题 -->
      <div class="login-header">
        <img src="@/assets/logo.svg" alt="OA" class="logo" />
        <h1 class="title">OA 办公管理系统</h1>
        <p class="subtitle">企业数字化协同办公平台</p>
      </div>

      <!-- Step 1: 账号密码 -->
      <form v-if="step === 1" @submit.prevent="handleStep1">
        <div class="form-group">
          <label for="login-username">账号</label>
          <input
            id="login-username"
            v-model="loginForm.username"
            type="text"
            class="input"
            placeholder="请输入工号或用户名"
            required
          />
        </div>
        <div class="form-group" style="margin-top:12px">
          <label for="login-password">密码</label>
          <input
            id="login-password"
            v-model="loginForm.password"
            type="password"
            class="input"
            placeholder="请输入密码"
            required
          />
        </div>
        <div class="form-group" style="margin-top: 24px">
          <button
            type="submit"
            class="btn btn-primary"
            style="width: 100%"
            :disabled="loading"
          >
            {{ loading ? '验证中...' : '下一步' }}
          </button>
        </div>
        <div v-if="lockoutMsg" class="alert-lock">{{ lockoutMsg }}</div>
        <div class="login-divider"><span>或</span></div>
        <div style="display:flex;gap:8px">
          <select v-model="devRole" class="input" style="flex:1">
            <option value="L6">L6 超级管理员（全权）</option>
            <option value="Z">Z-L5A1 HRBP总监</option>
            <option value="Y">Y-L4B2 技术主管</option>
            <option value="J">J-L3C1 普通员工</option>
          </select>
          <button type="button" class="btn btn-green" style="flex-shrink:0" @click="devLogin">
            快速登录
          </button>
        </div>
      </form>

      <!-- Step 2: TOTP 验证 -->
      <form v-else @submit.prevent="handleStep2">
        <div style="text-align:center;margin-bottom:20px">
          <div style="font-size:40px;margin-bottom:8px">🔐</div>
          <div style="font-size:15px;font-weight:600;color:#1a1a1a">两步验证</div>
          <div style="font-size:13px;color:#888;margin-top:4px">
            请输入 Authenticator 应用中的 6 位验证码
          </div>
        </div>
        <div class="form-group">
          <label for="totp-code">TOTP 验证码</label>
          <input
            id="totp-code"
            v-model="totpCode"
            type="text"
            class="input"
            placeholder="请输入6位验证码"
            maxlength="6"
            pattern="[0-9]{6}"
            inputmode="numeric"
            autocomplete="one-time-code"
            required
            style="text-align:center;font-size:24px;letter-spacing:8px;font-weight:700"
          />
        </div>
        <div v-if="totpError" class="alert-lock">{{ totpError }}</div>
        <div style="font-size:12px;color:#999;margin:8px 0">
          验证码每30秒刷新一次，有效期含前后各1个窗口（±60秒容错）
        </div>
        <div class="form-group" style="margin-top:16px">
          <button
            type="submit"
            class="btn btn-primary"
            style="width: 100%"
            :disabled="loading || totpCode.length !== 6"
          >
            {{ loading ? '验证中...' : '验证登录' }}
          </button>
        </div>
        <div style="text-align:center;margin-top:12px">
          <a style="color:#2C6CFF;font-size:13px;cursor:pointer" @click="backToStep1">返回重新登录</a>
        </div>
      </form>
    </div>

    <div class="login-footer">
      &copy; {{ new Date().getFullYear() }} L集团 OA系统 版权所有
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { toast } from '@/utils/toast'
import { useAuthStore } from '@/store/auth'
import axios from 'axios'

const router = useRouter()
const route = useRoute()
const authStore = useAuthStore()

const loading = ref(false)
const step = ref(1)
const devRole = ref<'L6' | 'Z' | 'Y' | 'J'>('L6')
const lockoutMsg = ref('')
const totpError = ref('')
const totpCode = ref('')
const challengeToken = ref('')

const loginForm = reactive({ username: '', password: '' })

const AUTH_BASE = `${import.meta.env.VITE_API_BASE_URL?.replace(/\/$/, '') || ''}/api/v1`

// Step 1: 密码验证 → 获取 challengeToken
async function handleStep1() {
  if (!loginForm.username.trim() || !loginForm.password.trim()) return
  loading.value = true
  lockoutMsg.value = ''
  try {
    const resp = await axios.post(`${AUTH_BASE}/auth/login`, {
      username: loginForm.username,
      password: loginForm.password,
    }, { withCredentials: true })

    if (resp.status === 202 || resp.data?.data?.challengeToken) {
      challengeToken.value = resp.data.data.challengeToken
      step.value = 2
      totpCode.value = ''
      totpError.value = ''
    } else if (resp.data?.data?.accessToken) {
      await handleDirectLogin(resp.data.data)
    }
  } catch (e: any) {
    const data = e?.response?.data
    if (data?.code === 1004) {
      lockoutMsg.value = data.message || '账号已锁定（300秒后重试）'
    } else if (data?.code === 1003) {
      lockoutMsg.value = data.message || '密码错误'
    } else {
      lockoutMsg.value = data?.message || '登录失败，请检查账号密码'
    }
  } finally {
    loading.value = false
  }
}

// Step 2: TOTP 验证 → 获取 JWT
async function handleStep2() {
  if (totpCode.value.length !== 6) return
  loading.value = true
  totpError.value = ''
  try {
    const result = await authStore.verifyTotp({
      challengeToken: challengeToken.value,
      totpCode: totpCode.value,
    })
    toast.success('登录成功！')
    const redirect = route.query.redirect as string || '/dashboard'
    router.push(redirect)
  } catch (e: any) {
    const data = e?.response?.data
    if (data?.code === 1004) {
      totpError.value = data.message || '账号已锁定（300秒后重试）'
      step.value = 1
    } else if (data?.code === 1005) {
      totpError.value = data.message || 'TOTP验证码错误'
    } else {
      totpError.value = data?.message || e?.message || 'TOTP验证失败'
    }
  } finally {
    loading.value = false
  }
}

async function handleDirectLogin(loginVO: any) {
  authStore.accessToken = loginVO.accessToken
  authStore.userInfo = loginVO.userInfo
  authStore.permissions = [
    ...(loginVO.userInfo.roles ?? []),
    ...(loginVO.userInfo.permissions ?? []),
  ]
  localStorage.setItem('userInfo', JSON.stringify(loginVO.userInfo))
  localStorage.setItem('permissions', JSON.stringify(authStore.permissions))
  toast.success('登录成功！')
  const redirect = route.query.redirect as string || '/dashboard'
  router.push(redirect)
}

function backToStep1() {
  step.value = 1
  totpCode.value = ''
  totpError.value = ''
  challengeToken.value = ''
}

// ─── 离线开发角色预设 ──────────────────────────────────────────────────────────
const Z_PERMS = [
  'workbench:view', 'hr:employee:list', 'hr:onboard:list',
  'org:chart:view', 'position:manage:view',
  'hc:roster:list', 'hc:pool:list', 'hc:dash:view', 'hc:apply:list', 'recruit:hc:list',
  'perf:scoring:view', 'perf:admin:view', 'perf:bizreview:view', 'perf:tripartite:view',
  'perf:result:view', 'perf:grade:view', 'perf:promotion:view',
  'salary:payroll:view', 'salary:payment:view', 'salary:bonus:view', 'salary:exchange:view',
  'workflow:approval:list', 'workflow:leave:apply', 'workflow:my:view',
  'attendance:checkin:view', 'attendance:report:view', 'expense:apply:view', 'notice:view',
  'offboard:case:list', 'offboard:dualsign:view',
  'audit:penetration:view', 'audit:log:view', 'audit:alert:view',
  'audit:contract:view', 'audit:blackswan:view', 'audit:sla:view', 'stats:view',
  'system:user:list', 'system:role:list', 'system:dept:list', 'system:hrbp:assist',
]
const Y_PERMS = [
  'workbench:view', 'hr:employee:list', 'org:chart:view', 'hc:roster:list',
  'perf:self:view', 'perf:scoring:view', 'perf:bizreview:view', 'perf:result:view',
  'salary:payroll:view', 'salary:exchange:view',
  'workflow:approval:list', 'workflow:leave:apply', 'workflow:my:view',
  'attendance:checkin:view', 'attendance:report:view', 'expense:apply:view', 'notice:view',
]
const J_PERMS = [
  'workbench:view', 'perf:self:view',
  'workflow:leave:apply', 'workflow:my:view', 'attendance:checkin:view',
  'expense:apply:view', 'notice:view',
]

const DEV_ROLES = {
  L6: {
    userInfo: {
      userId: 1, username: 'admin', flowerName: '墨渊', empNo: 'E000001',
      positionCode: 'L6-CEO', sequenceType: 'Z', gradeLevel: 'L6',
      roles: ['ROLE_L6'], permissions: [] as string[],
    },
    permissions: ['ROLE_L6'],
  },
  Z: {
    userInfo: {
      userId: 2, username: 'z_hrbp', flowerName: '星火', empNo: 'Z000001',
      positionCode: 'Z-L5A1', sequenceType: 'Z', gradeLevel: 'L5',
      roles: ['ROLE_HRBP_DIRECTOR'], permissions: Z_PERMS,
    },
    permissions: ['ROLE_HRBP_DIRECTOR', ...Z_PERMS],
  },
  Y: {
    userInfo: {
      userId: 3, username: 'y_manager', flowerName: '飞羽', empNo: 'Y000001',
      positionCode: 'Y-L4B2', sequenceType: 'Y', gradeLevel: 'L4',
      roles: ['ROLE_TECH_MANAGER'], permissions: Y_PERMS,
    },
    permissions: ['ROLE_TECH_MANAGER', ...Y_PERMS],
  },
  J: {
    userInfo: {
      userId: 4, username: 'j_staff', flowerName: '晨曦', empNo: 'J000001',
      positionCode: 'J-L3C1', sequenceType: 'J', gradeLevel: 'L3',
      roles: ['ROLE_STAFF'], permissions: J_PERMS,
    },
    permissions: ['ROLE_STAFF', ...J_PERMS],
  },
} as const

async function devLogin() {
  const preset = DEV_ROLES[devRole.value]
  const positionCodeMap: Record<string, string> = {
    L6: 'L6', Z: 'Z-L5A1', Y: 'Y-L4A1', J: 'J-L3C1',
  }
  loading.value = true
  try {
    await authStore.login({ username: 'admin' })
    if (devRole.value !== 'L6') {
      // 用 devSwitchRole 换取含正确 positionCode + 权限集的 JWT
      await authStore.switchRole(positionCodeMap[devRole.value])
    }
    toast.success(`已切换为 ${preset.userInfo.positionCode}（${preset.userInfo.flowerName}），正在跳转...`)
    const redirect = route.query.redirect as string || '/dashboard'
    router.push(redirect)
  } catch {
    toast.error('快速登录失败，请确认后端服务已启动（http://localhost:8090）')
  } finally {
    loading.value = false
  }
}
</script>

<style scoped>
.login-container {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  background: linear-gradient(135deg, #2C6CFF 0%, #5B8DEF 100%);
}

.login-card {
  width: 420px;
  padding: 48px 40px;
  background: #fff;
  border-radius: 12px;
  box-shadow: 0 20px 60px rgba(0, 0, 0, 0.2);
}

.login-header {
  text-align: center;
  margin-bottom: 32px;
}

.login-header .logo {
  width: 64px;
  height: 64px;
  margin-bottom: 16px;
}

.login-header .title {
  font-size: 24px;
  font-weight: 700;
  color: #1a1a1a;
  margin: 0 0 8px;
}

.login-header .subtitle {
  font-size: 14px;
  color: #888;
  margin: 0;
}

.login-divider {
  display: flex;
  align-items: center;
  margin: 16px 0;
  color: #bbb;
  font-size: 12px;
}

.login-divider::before,
.login-divider::after {
  content: '';
  flex: 1;
  height: 1px;
  background: #e8e8e8;
}

.login-divider span {
  padding: 0 12px;
}

.login-footer {
  margin-top: 24px;
  font-size: 12px;
  color: rgba(255, 255, 255, 0.7);
}

.alert-lock {
  margin-top: 12px;
  padding: 8px 12px;
  background: #fff2f0;
  border: 1px solid #ffccc7;
  border-radius: 6px;
  color: #cf1322;
  font-size: 13px;
}
</style>

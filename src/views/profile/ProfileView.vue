<template>
  <div>
    <!-- 页面标题 -->
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:20px">
      <div>
        <h2 style="font-size:18px;font-weight:700;color:var(--text);margin:0">个人信息</h2>
        <p style="font-size:13px;color:var(--text2);margin-top:4px">查看与管理个人账户信息</p>
      </div>
    </div>

    <!-- 主内容：左右两栏 -->
    <div class="profile-grid">
      <!-- 左栏：头像与基本信息 -->
      <div class="card profile-left">
        <div class="avatar-wrapper">
          <div class="avatar-circle">
            {{ user?.flowerName?.charAt(0) || '?' }}
          </div>
        </div>
        <div class="profile-basic">
          <h3 class="profile-name">{{ user?.flowerName || '—' }}</h3>
          <p class="profile-role">{{ user?.positionCode || '—' }}</p>
        </div>
        <div class="descriptions" style="margin-top:16px">
          <div class="desc-item">
            <span class="desc-label">工号</span>
            <span class="desc-value">{{ user?.empNo || '—' }}</span>
          </div>
          <div class="desc-item">
            <span class="desc-label">岗位代码</span>
            <span class="desc-value">{{ user?.positionCode || '—' }}</span>
          </div>
          <div class="desc-item">
            <span class="desc-label">序列类型</span>
            <span class="desc-value">
              <span :class="'badge-' + seqBadge[user?.sequenceType || '']">
                {{ seqText[user?.sequenceType || ''] || user?.sequenceType || '—' }}
              </span>
            </span>
          </div>
          <div class="desc-item">
            <span class="desc-label">职级</span>
            <span class="desc-value">{{ user?.gradeLevel || '—' }}</span>
          </div>
          <div class="desc-item">
            <span class="desc-label">角色</span>
            <span class="desc-value">
              <span
                v-for="role in (user?.roles || [])"
                :key="role"
                class="badge-purple"
                style="margin-right:4px"
              >{{ role }}</span>
              <span v-if="!user?.roles?.length">—</span>
            </span>
          </div>
        </div>
      </div>

      <!-- 右栏：详细信息 -->
      <div class="card">
        <div class="card-title">详细信息</div>
        <div class="descriptions">
          <div class="desc-item">
            <span class="desc-label">用户名</span>
            <span class="desc-value">{{ user?.username || '—' }}</span>
          </div>
          <div class="desc-item">
            <span class="desc-label">用户ID</span>
            <span class="desc-value">{{ user?.userId || '—' }}</span>
          </div>
          <div class="desc-item">
            <span class="desc-label">所属部门</span>
            <span class="desc-value">{{ extraInfo.department }}</span>
          </div>
          <div class="desc-item">
            <span class="desc-label">职级</span>
            <span class="desc-value">{{ user?.gradeLevel || '—' }}</span>
          </div>
          <div class="desc-item">
            <span class="desc-label">入职日期</span>
            <span class="desc-value">{{ extraInfo.hireDate }}</span>
          </div>
          <div class="desc-item">
            <span class="desc-label">邮箱</span>
            <span class="desc-value">{{ extraInfo.email }}</span>
          </div>
          <div class="desc-item">
            <span class="desc-label">手机号</span>
            <span class="desc-value">{{ extraInfo.phone }}</span>
          </div>
          <div class="desc-item">
            <span class="desc-label">Telegram ID</span>
            <span class="desc-value">{{ extraInfo.tgId }}</span>
          </div>
          <div class="desc-item">
            <span class="desc-label">地区代码</span>
            <span class="desc-value">{{ user?.regionCode || '—' }}</span>
          </div>
          <div class="desc-item">
            <span class="desc-label">权限数量</span>
            <span class="desc-value">{{ user?.permissions?.length || 0 }} 项</span>
          </div>
        </div>
      </div>
    </div>

    <!-- 底部操作 -->
    <div class="card" style="margin-top:16px">
      <div class="card-title">账户操作</div>
      <div class="form-actions" style="padding:16px">
        <button class="btn btn-primary" @click="handleChangePassword">修改密码</button>
        <button class="btn btn-ghost" @click="handleUsdtAddress">USDT 收款地址</button>
        <button class="btn btn-ghost" @click="handleTotpReset">重置 TOTP</button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, reactive } from 'vue'
import { toast } from '@/utils/toast'
import { useAuthStore } from '@/store/auth'

const authStore = useAuthStore()
const user = computed(() => authStore.userInfo)

const seqBadge: Record<string, string> = { Z: 'blue', Y: 'gold', J: 'green' }
const seqText: Record<string, string> = { Z: 'Z 序列', Y: 'Y 序列', J: 'J 序列' }

/** 后端暂未返回的额外字段 */
const extraInfo = reactive({
  department: '技术中心',
  hireDate: '2024-06-01',
  email: 'user@example.com',
  phone: '138****1234',
  tgId: '78123456',
})

function handleChangePassword() {
  toast.info('修改密码功能开发中')
}

function handleUsdtAddress() {
  toast.info('USDT 地址管理功能开发中')
}

function handleTotpReset() {
  toast.info('TOTP 重置功能开发中')
}
</script>

<style scoped>
.profile-grid {
  display: grid;
  grid-template-columns: 320px 1fr;
  gap: 16px;
}

.profile-left {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 32px 24px 24px;
}

.avatar-wrapper {
  margin-bottom: 16px;
}

.avatar-circle {
  width: 80px;
  height: 80px;
  border-radius: 50%;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  display: flex;
  align-items: center;
  justify-content: center;
  color: #fff;
  font-size: 32px;
  font-weight: 700;
  user-select: none;
}

.profile-basic {
  text-align: center;
  margin-bottom: 8px;
}

.profile-name {
  font-size: 20px;
  font-weight: 700;
  color: var(--text);
  margin: 0;
}

.profile-role {
  font-size: 13px;
  color: var(--text2);
  margin-top: 4px;
}

.profile-left .descriptions {
  width: 100%;
}
</style>

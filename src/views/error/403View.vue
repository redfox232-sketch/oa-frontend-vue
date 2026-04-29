<template>
  <div class="error-page">
    <div class="error-content">
      <div class="error-code">403</div>
      <template v-if="isGeekBlocked">
        <p class="error-msg" style="color:#ff4d4f;font-weight:600">
          J-L1 账号禁止 PC 端访问（T-265 死令）
        </p>
        <p style="font-size:13px;color:var(--text2);margin-bottom:24px">
          极客/组员账号的所有操作强制通过 Telegram Bot 完成，PC 网页端物理拦截。<br/>
          请打开 Telegram 使用 OA Bot 进行操作。
        </p>
        <div class="error-actions">
          <button class="btn btn-primary" @click="handleLogout">退出登录</button>
        </div>
      </template>
      <template v-else>
        <p class="error-msg">抱歉，您没有权限访问此页面。</p>
        <div class="error-actions">
          <button class="btn btn-primary" @click="router.push('/')">返回首页</button>
          <button class="btn" @click="router.back()">返回上一页</button>
        </div>
      </template>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/store/auth'

const router = useRouter()
const authStore = useAuthStore()

const isGeekBlocked = computed(() => {
  const pos = authStore.positionCode
  return pos && /^J-L1/i.test(pos)
})

async function handleLogout() {
  await authStore.logout()
  router.push('/login')
}
</script>

<style scoped>
.error-page {
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 80vh;
}
.error-content { text-align: center; }
.error-code {
  font-size: 72px;
  font-weight: 700;
  color: var(--primary);
  line-height: 1;
}
.error-msg {
  font-size: 15px;
  color: var(--text2);
  margin: 16px 0 24px;
}
.error-actions { display: flex; gap: 12px; justify-content: center; }
</style>

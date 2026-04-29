<template>
  <div class="error-page">
    <div class="error-content">
      <div class="error-code">404</div>
      <p class="error-msg">抱歉，您访问的页面不存在。</p>
      <div class="error-actions">
        <button class="btn btn-primary" @click="router.push('/')">返回首页</button>
        <button class="btn" @click="router.back()">返回上一页</button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { useRouter } from 'vue-router'
const router = useRouter()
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
  color: var(--text2);
  line-height: 1;
}
.error-msg {
  font-size: 15px;
  color: var(--text2);
  margin: 16px 0 24px;
}
.error-actions { display: flex; gap: 12px; justify-content: center; }
</style>

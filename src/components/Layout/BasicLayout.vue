<template>
  <div class="basic-layout">
    <TheSidebar />
    <div class="layout-main">
      <TheHeader />
      <main class="layout-content">
        <router-view v-slot="{ Component }">
          <!-- 错误 UI 在 transition 外部，避免 transition 内部状态机因崩溃卡死导致后续所有页面空白 -->
          <div v-if="routeError" class="route-error">
            <p>页面加载出错，请刷新重试</p>
            <button @click="routeError = null" class="btn">关闭</button>
          </div>
          <transition v-else name="fade">
            <component :is="Component" :key="$route.fullPath" />
          </transition>
        </router-view>
      </main>
    </div>
  </div>
</template>

<script setup lang="ts">
import { onErrorCaptured, onUnmounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import TheSidebar from './TheSidebar.vue'
import TheHeader from './TheHeader.vue'

const router = useRouter()
const routeError = ref<string | null>(null)

// 每次导航前清除错误，确保新页面能正常渲染
const removeGuard = router.beforeEach(() => { routeError.value = null })
onUnmounted(removeGuard)

// 捕获子路由组件的渲染错误，出错后绕过 transition 直接显示错误 UI
onErrorCaptured((err, _instance, info) => {
  console.error('[Layout] 路由组件渲染错误:', info, err)
  routeError.value = String(err)
  return true
})
</script>

<style scoped>
.basic-layout {
  display: flex;
  height: 100vh;
  width: 100vw;
  overflow: hidden;
  background: var(--bg);
}

.layout-main {
  flex: 1;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.layout-content {
  flex: 1;
  overflow-y: auto;
  padding: 20px 24px;
}

.fade-enter-active, .fade-leave-active { transition: opacity 0.12s ease; }
.fade-enter-from, .fade-leave-to { opacity: 0; }

.route-error {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: 200px;
  gap: 12px;
  color: var(--text2, #666);
}
</style>

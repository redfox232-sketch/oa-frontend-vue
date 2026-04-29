import { createApp } from 'vue'
import { createPinia } from 'pinia'
import './assets/design-tokens.css'
import './assets/globals.css'
import './assets/components.css'

import App from './App.vue'
import router from './router'
import './router/guards'    // 路由守卫
import { vPermission } from './directives/permission'

const app = createApp(App)

app.config.errorHandler = (err, _vm, info) => {
  console.error(`[Vue Error] ${info}:`, err)
}

app.use(createPinia())
app.use(router)
// 全局权限指令
app.directive('permission', vPermission)

app.mount('#app')

import type { Directive } from 'vue'
import { useAuthStore } from '@/store/auth'

/**
 * 权限指令 v-permission
 *
 * 用法：
 * ```html
 * <a-button v-permission="'hr:employee:create'">新增员工</a-button>
 * ```
 * 没有权限时，元素将从DOM中移除
 */
export const vPermission: Directive<HTMLElement, string> = {
  mounted(el, binding) {
    const authStore = useAuthStore()
    const perm = binding.value
    if (perm && !authStore.hasPermission(perm)) {
      el.parentNode?.removeChild(el)
    }
  },
}

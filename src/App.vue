<template>
  <router-view />
  <OaToast />
</template>

<script setup lang="ts">
import { OaToast } from '@/components/ui'
import dayjs from 'dayjs'
import 'dayjs/locale/zh-cn'
import relativeTime from 'dayjs/plugin/relativeTime'

dayjs.locale('zh-cn')
dayjs.extend(relativeTime)
</script>

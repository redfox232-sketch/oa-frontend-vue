<template>
  <div class="oa-table-wrap">
    <table>
      <thead>
        <tr>
          <th v-for="col in columns" :key="col.key" :style="col.width ? { width: col.width } : {}">
            {{ col.title }}
          </th>
        </tr>
      </thead>
      <tbody>
        <tr v-if="loading">
          <td :colspan="columns.length" class="text-center" style="padding: 32px">加载中...</td>
        </tr>
        <tr v-else-if="!data || data.length === 0">
          <td :colspan="columns.length">
            <div class="empty-state">
              <div class="empty-icon">📭</div>
              <div>暂无数据</div>
            </div>
          </td>
        </tr>
        <template v-else>
          <tr v-for="(row, idx) in data" :key="rowKey ? row[rowKey] : idx">
            <td v-for="col in columns" :key="col.key">
              <slot :name="col.key" :row="row" :index="idx">
                {{ col.render ? col.render(row) : row[col.key] }}
              </slot>
            </td>
          </tr>
        </template>
      </tbody>
    </table>
  </div>
</template>

<script setup lang="ts">
export interface TableColumn {
  key: string
  title: string
  width?: string
  render?: (row: any) => string
}

defineProps<{
  columns: TableColumn[]
  data: any[]
  rowKey?: string
  loading?: boolean
}>()
</script>

<style scoped>
.oa-table-wrap {
  overflow-x: auto;
}
</style>

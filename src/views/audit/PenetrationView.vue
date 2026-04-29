<template>
  <div class="page-container">
    <!-- 权限说明 -->
    <div class="alert alert-info" style="margin-bottom:16px">
      <strong>J2 穿透看板 &middot; Z序列全域只读视图</strong>
      <div style="font-size:12px;margin-top:4px">Z序列「全域穿透&middot;只看不动」通过角色码权限矩阵配置实现（data_scope=GLOBAL, ops=[READ]），非硬编码。写操作由服务层 Guard 统一拦截，返回 403 Z_SEQUENCE_WRITE_FORBIDDEN。</div>
    </div>

    <!-- 过滤 -->
    <div class="card" style="margin-bottom:16px;padding:12px 16px">
      <form class="form-inline">
        <div class="form-group">
          <label>序列</label>
          <select v-model="seqFilter" style="width:140px">
            <option value="">全部序列</option>
            <option value="Z">Z 大综合</option>
            <option value="Y">Y 编制</option>
            <option value="J">J 敏捷阵地</option>
          </select>
        </div>
        <div class="form-group">
          <label>层级</label>
          <select v-model="levelFilter" style="width:120px">
            <option value="">全部层级</option>
            <option v-for="l in [1,2,3,4,5,6]" :key="l" :value="l">L{{ l }}</option>
          </select>
        </div>
        <div class="form-group">
          <label>绩效</label>
          <select v-model="gradeFilter" style="width:100px">
            <option value="">全部</option>
            <option value="S">S 优秀</option>
            <option value="A">A 良好</option>
            <option value="B">B 待改进</option>
          </select>
        </div>
        <div class="form-group">
          <button type="button" class="btn btn-primary" @click="applyFilter">查询</button>
        </div>
        <div class="form-group" style="margin-left:auto">
          <span class="badge-blue" style="font-size:12px">只读模式 &middot; data_scope=GLOBAL</span>
        </div>
      </form>
    </div>

    <!-- 全域统计卡片 -->
    <div class="grid grid-4" style="margin-bottom:16px">
      <div class="card stat-card" v-for="stat in globalStats" :key="stat.title">
        <div class="stat-inner">
          <div>
            <div class="stat-title">{{ stat.title }}</div>
            <div class="stat-value" :style="{ color: stat.color }">
              {{ stat.value }}<span class="stat-suffix">{{ stat.suffix }}</span>
            </div>
            <div class="stat-desc">{{ stat.desc }}</div>
          </div>
          <div class="stat-icon" :style="{ background: stat.color + '18', color: stat.color }">
            {{ stat.iconText }}
          </div>
        </div>
      </div>
    </div>

    <!-- 图表区 -->
    <div class="grid" style="grid-template-columns:1.4fr 1fr;gap:16px;margin-bottom:16px">
      <div class="card">
        <div class="card-header">三序列人员&amp;绩效分布</div>
        <div class="card-body">
          <v-chart :option="seqDistOption" style="height:260px" autoresize />
        </div>
      </div>
      <div class="card">
        <div class="card-header">绩效等级分布（全域）</div>
        <div class="card-body">
          <v-chart :option="perfPieOption" style="height:260px" autoresize />
        </div>
      </div>
    </div>

    <!-- 全域员工列表 -->
    <div class="card">
      <div class="card-header" style="display:flex;justify-content:space-between;align-items:center">
        <span>全域员工明细（只读）</span>
        <div style="display:flex;gap:8px;align-items:center">
          <span class="badge-orange">共 {{ filteredList.length }} 条</span>
          <button class="btn btn-sm" disabled title="Z序列只读，不可导出敏感字段">导出（需 Z-L5A1+L6 双签）</button>
        </div>
      </div>
      <div class="card-body">
        <table class="table">
          <thead>
            <tr>
              <th style="width:90px">工号</th>
              <th style="width:80px">花名</th>
              <th style="width:100px">真实姓名</th>
              <th style="width:80px">序列</th>
              <th style="width:120px">角色码</th>
              <th style="width:70px">层级</th>
              <th>部门</th>
              <th style="width:80px">绩效</th>
              <th style="width:90px">操作</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="record in filteredList" :key="record.id">
              <td>{{ record.empNo }}</td>
              <td>{{ record.flowerName }}</td>
              <td><span style="color:#bbb;font-size:12px">已脱敏</span></td>
              <td><span :class="'badge-' + seqBadge[record.seq]">{{ record.seq }}</span></td>
              <td>{{ record.positionCode }}</td>
              <td>{{ record.level }}</td>
              <td>{{ record.dept }}</td>
              <td><span :class="'badge-' + gradeBadge[record.perfGrade]">{{ record.perfGrade }}</span></td>
              <td>
                <button class="btn btn-sm" disabled title="Z序列只读，无写操作权限（ops=[READ]）">只读</button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- 穿透权实现机制说明 -->
    <div class="card" style="margin-top:16px;background:#f0f5ff">
      <div class="card-header">穿透权实现机制</div>
      <div class="card-body">
        <div class="grid" style="grid-template-columns:1fr 1fr;gap:16px">
          <div>
            <h4 style="margin-bottom:8px">权限双维度模型</h4>
            <table class="descriptions">
              <tr><th>数据权限(data_scope)</th><td><span class="badge-blue">GLOBAL</span> &mdash; 跨Y/J所有序列全量可见</td></tr>
              <tr><th>操作权限(ops)</th><td><span class="badge-green">READ</span> &mdash; 仅读，CUD灰锁禁用</td></tr>
              <tr><th>实现方式</th><td>配置化权限矩阵（非硬编码）</td></tr>
              <tr><th>服务层兜底</th><td>PermissionMatrixValidator &middot; 优先级最高</td></tr>
            </table>
          </div>
          <div>
            <h4 style="margin-bottom:8px">Z序列穿透分层</h4>
            <table class="descriptions">
              <tr><th>Z-L5A1/L5B/L5C1</th><td>全域穿透（所有Y/J序列）</td></tr>
              <tr><th>Z-L4A1~A4</th><td>按职能条线穿透（本条线）</td></tr>
              <tr><th>Z-L4A5（法务）</th><td>仅制度文件库+合同模板库</td></tr>
              <tr><th>Z-L3A*</th><td>受区域绑定限制+本职能条线</td></tr>
            </table>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { use } from 'echarts/core'
import { CanvasRenderer } from 'echarts/renderers'
import { BarChart, PieChart } from 'echarts/charts'
import { GridComponent, TooltipComponent, LegendComponent } from 'echarts/components'
import VChart from 'vue-echarts'
import { getPenetration } from '@/api/audit'

use([CanvasRenderer, BarChart, PieChart, GridComponent, TooltipComponent, LegendComponent])

const seqFilter = ref('')
const levelFilter = ref<number | string>('')
const gradeFilter = ref('')

const seqBadge: Record<string, string> = { Z: 'blue', Y: 'yellow', J: 'orange' }
const gradeBadge: Record<string, string> = { S: 'green', A: 'blue', B: 'orange' }

const globalStats = [
  { title: '全域员工总数', value: 5238, suffix: '人', color: '#1677ff', desc: 'Z/Y/J三序列合计', iconText: 'T' },
  { title: '本季绩效完成率', value: 89, suffix: '%', color: '#52c41a', desc: 'F1周期已提交', iconText: 'P' },
  { title: '穿透数据范围', value: '全域', suffix: '', color: '#722ed1', desc: 'data_scope=GLOBAL', iconText: 'G' },
  { title: '安全防线', value: 5, suffix: '道', color: '#faad14', desc: 'API/服务/实体/DB/审计', iconText: 'S' },
]

const seqDistOption = ref({
  tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } },
  legend: { data: ['在职人数', 'S优秀', 'A良好', 'B待改进'], top: 0 },
  grid: { left: 60, right: 20, top: 36, bottom: 20 },
  xAxis: { type: 'category', data: ['Z序列', 'Y序列', 'J序列'] },
  yAxis: { type: 'value' },
  series: [
    { name: '在职人数', type: 'bar', data: [103, 3082, 2053], itemStyle: { color: '#1677ff' }, barGap: '10%' },
    { name: 'S优秀', type: 'bar', data: [62, 1849, 1232], itemStyle: { color: '#52c41a' } },
    { name: 'A良好', type: 'bar', data: [31, 924, 616], itemStyle: { color: '#4096ff' } },
    { name: 'B待改进', type: 'bar', data: [10, 309, 205], itemStyle: { color: '#faad14' } },
  ],
})

const perfPieOption = ref({
  tooltip: { trigger: 'item', formatter: '{b}: {c}人 ({d}%)' },
  legend: { orient: 'vertical', right: 0, top: 'middle' },
  series: [{
    type: 'pie', radius: ['40%', '65%'], center: ['40%', '50%'],
    data: [
      { value: 3143, name: 'S 优秀', itemStyle: { color: '#52c41a' } },
      { value: 1571, name: 'A 良好', itemStyle: { color: '#1677ff' } },
      { value: 524, name: 'B 待改进', itemStyle: { color: '#faad14' } },
    ],
    label: { show: false },
  }],
})

const allEmployees = ref<any[]>([])

const filteredList = computed(() => {
  return allEmployees.value.filter(e => {
    if (seqFilter.value && e.seq !== seqFilter.value) return false
    if (levelFilter.value && e.level !== Number(levelFilter.value)) return false
    if (gradeFilter.value && e.perfGrade !== gradeFilter.value) return false
    return true
  })
})

function applyFilter() {}

async function fetchPenetration() {
  try {
    const res = await getPenetration({ page: 1, size: 50, seq: seqFilter.value || undefined })
    if (res && (res as any).records?.length > 0) {
      allEmployees.value = (res as any).records
    }
  } catch (e: any) {
      console.error('加载失败:', e)
  }
}

onMounted(fetchPenetration)
</script>

<style scoped>
.page-container { padding: 0; }
.stat-card .stat-inner {
  display: flex; align-items: center; justify-content: space-between;
}
.stat-card .stat-title { font-size: 13px; color: #666; margin-bottom: 8px; }
.stat-card .stat-value { font-size: 26px; font-weight: 700; line-height: 1; }
.stat-card .stat-suffix { font-size: 13px; margin-left: 4px; font-weight: 400; }
.stat-card .stat-desc { font-size: 12px; color: #999; margin-top: 6px; }
.stat-card .stat-icon {
  width: 48px; height: 48px; border-radius: 12px;
  display: flex; align-items: center; justify-content: center;
  font-size: 18px; font-weight: 700;
}
</style>

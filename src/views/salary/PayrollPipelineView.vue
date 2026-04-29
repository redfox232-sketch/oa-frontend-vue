<template>
  <div class="page-container">
    <!-- 流水线节点 Steps -->
    <div class="card" style="margin-bottom:16px">
      <div class="card-title" style="margin-bottom:12px">薪酬结算流水线</div>
      <div class="steps">
        <div
          v-for="(node, idx) in pipelineNodes"
          :key="node.id"
          class="step"
          :class="{
            'step-finish': idx < currentNodeIdx,
            'step-active': idx === currentNodeIdx,
            'step-wait': idx > currentNodeIdx
          }"
        >
          <div class="step-indicator">{{ idx < currentNodeIdx ? '✓' : idx + 1 }}</div>
          <div class="step-content">
            <div class="step-title">{{ node.title }}</div>
            <div class="step-desc">{{ node.deadline }}</div>
          </div>
        </div>
      </div>
    </div>

    <!-- 当前节点详情 -->
    <div class="card" style="margin-bottom:16px">
      <div class="card-title" style="margin-bottom:12px">当前节点详情</div>
      <div class="descriptions">
        <div class="desc-item">
          <span class="desc-label">节点名称</span>
          <span class="desc-value">{{ activeNode.title }}</span>
        </div>
        <div class="desc-item">
          <span class="desc-label">节点状态</span>
          <span class="desc-value">
            <span :class="'badge-' + activeNode.badgeClass">{{ activeNode.statusLabel }}</span>
          </span>
        </div>
        <div class="desc-item">
          <span class="desc-label">负责角色</span>
          <span class="desc-value">{{ activeNode.owner }}</span>
        </div>
        <div class="desc-item">
          <span class="desc-label">截止时间</span>
          <span class="desc-value">{{ activeNode.deadline }}</span>
        </div>
        <div class="desc-item">
          <span class="desc-label">说明</span>
          <span class="desc-value">{{ activeNode.description }}</span>
        </div>
      </div>
      <div style="margin-top:12px;text-align:right">
        <button
          class="btn btn-primary"
          :disabled="currentNodeIdx >= pipelineNodes.length - 1"
          @click="handleAdvance"
        >
          推进至下一节点
        </button>
      </div>
    </div>

    <!-- 员工明细表格 -->
    <div class="card">
      <div class="card-title" style="margin-bottom:12px">员工薪酬明细</div>
      <table>
        <thead>
          <tr>
            <th style="width:80px">工号</th>
            <th style="width:80px">花名</th>
            <th>部门</th>
            <th style="width:100px">底薪(CNY)</th>
            <th style="width:100px">绩效奖金</th>
            <th style="width:100px">USDT折算</th>
            <th style="width:80px">状态</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="row in employeeList" :key="row.empNo">
            <td>{{ row.empNo }}</td>
            <td>{{ row.name }}</td>
            <td>{{ row.dept }}</td>
            <td>¥{{ (row.baseSalary ?? 0).toLocaleString() }}</td>
            <td>¥{{ (row.bonus ?? 0).toLocaleString() }}</td>
            <td>{{ (row.usdtAmount ?? 0).toLocaleString() }} USDT</td>
            <td><span :class="'badge-' + row.badgeClass">{{ row.statusLabel }}</span></td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { getPayrollPipeline, advancePipelineNode } from '@/api/finance'
import { toast } from '@/utils/toast'

const pipelineNodes = ref<any[]>([])

const currentNodeIdx = ref(0)

const activeNode = ref<any>({})

const employeeList = ref<any[]>([])

/* ---- 推进节点 ---- */
const handleAdvance = async () => {
  try {
    await advancePipelineNode('2026-04', currentNodeIdx.value + 1)
    toast.success('节点已推进')
  } catch (e: any) {
    toast.error(`操作失败: ${e?.message || e}`)
  }
}

/* ---- 初始化加载 ---- */
const fetchPipeline = async () => {
  try {
    await getPayrollPipeline('2026-04')
  } catch (e: any) {
    toast.error(`加载失败: ${e?.message || e}`)
  }
}
fetchPipeline()
</script>

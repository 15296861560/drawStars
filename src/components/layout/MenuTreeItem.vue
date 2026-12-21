<template>
  <el-sub-menu
    v-if="node.children && node.children.length"
    :index="indexPrefix + node.id"
  >
    <template #title>
      <menu-icon :name="node.icon" />
      <span>{{ node.name }}</span>
    </template>
    <menu-tree-item
      v-for="child in node.children"
      :key="child.id"
      :node="child"
      :index-prefix="indexPrefix"
    />
  </el-sub-menu>
  <el-menu-item v-else :index="node.path || indexPrefix + node.id">
    <menu-icon :name="node.icon" />
    <template #title>{{ node.name }}</template>
  </el-menu-item>
</template>

<script setup lang="ts">
import MenuIcon from './MenuIcon.vue'
import type { MenuNode } from '@/stores/permission'

withDefaults(
  defineProps<{
    node: MenuNode
    /** 子菜单 index 前缀，需与顶层菜单渲染保持一致 */
    indexPrefix?: string
  }>(),
  { indexPrefix: 'rbac-' }
)
</script>

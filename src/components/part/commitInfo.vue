<!--
 * @Description:
 * @Version: 2.0
 * @Autor: lgy
 * @Date: 2022-11-26 14:38:11
 * @LastEditors: lgy
 * @LastEditTime: 2023-07-30 02:19:58
-->
<template>
  <div class="commit">
    <div class="title-row">
      <div class="commit-title">{{ $t('commit.updateLog') }}</div>
    </div>
    <div class="commit-main">
      <el-timeline :reverse="false">
        <el-timeline-item
          v-for="(item, index) in commitInfoList"
          :key="index"
          :timestamp="formatDate(item.date)"
          :color="index == 0 ? '#0bbd87' : ''"
        >
          {{ item.feat }}
        </el-timeline-item>
      </el-timeline>
    </div>
  </div>
</template>

<script setup>
import axios from 'axios'
import { onMounted, reactive } from 'vue'
import { showTips } from '@/utils/message/showTips.js'
import formatDate from '@/utils/commom/formatDate.js'

const commitInfoList = reactive([])

async function getCommitInfoList() {
  const accout = 15296861560
  const warehouse = 'drawStars'
  const url = `https://api.github.com/repos/${accout}/${warehouse}/commits?sha=vue3`
  let res = await axios.get(url).catch(e => {
    showTips('error', e.toString())
  })
  if (res.status === 200) {
    res.data.forEach(c => {
      let message = c.commit?.message
      if (message && message.startsWith('feat')) {
        commitInfoList.push({
          date: c.commit?.author?.date,
          feat: message.slice(5)
        })
      }
    })
  } else {
    showTips('error', res.toString())
  }
}

onMounted(() => {
  getCommitInfoList()
})
</script>

<style lang="less" scoped>
/* 与依赖信息卡片对齐：标题 5vh + 上下边距 4vh + 11 行 × 5vh */
.commit {
  display: flex;
  width: 100%;
  height: calc(5vh + 4vh + 55vh);
  background-color: white;
  flex-direction: column;
  border-radius: 5px;
  text-align: left;
  .title-row {
    display: flex;
    flex-shrink: 0;
    padding-left: 2vw;
    align-items: center;
    height: 5vh;
    border-bottom: solid;
    border-color: #e6e6e6;
    border-width: 1px;
    .commit-title {
      color: black;
    }
  }
  .commit-main {
    flex: 1;
    min-height: 0;
    overflow-y: auto;
    padding-left: 2vw;
    padding-right: 2vw;
    margin-top: 2vh;
    margin-bottom: 2vh;
  }
}
</style>

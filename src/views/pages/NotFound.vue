<!--
 * @Description:
 * @Version: 2.0
 * @Autor: lgy
 * @Date: 2022-08-07 21:19:26
 * @LastEditors: lgy
 * @LastEditTime: 2022-11-13 14:04:15
-->
<template>
  <div class="not-found">
    <!-- 星夜背景装饰 -->
    <div class="not-found-decor" aria-hidden="true">
      <span class="glow glow-primary"></span>
      <span class="glow glow-secondary"></span>
      <span
        v-for="star in stars"
        :key="star.id"
        class="star"
        :style="star.style"
      ></span>
      <svg class="orbit orbit-a" viewBox="0 0 600 600" fill="none">
        <ellipse
          cx="300"
          cy="300"
          rx="262"
          ry="104"
          transform="rotate(-16 300 300)"
          stroke="var(--el-color-primary)"
          stroke-opacity="0.16"
          stroke-width="1.5"
          stroke-dasharray="3 9"
        />
      </svg>
      <svg class="orbit orbit-b" viewBox="0 0 600 600" fill="none">
        <ellipse
          cx="300"
          cy="300"
          rx="212"
          ry="84"
          transform="rotate(22 300 300)"
          stroke="var(--el-color-primary)"
          stroke-opacity="0.12"
          stroke-width="1.5"
        />
      </svg>
    </div>

    <div class="not-found-body">
      <div class="code-wrap">
        <span class="code-text" aria-hidden="true">404</span>
        <svg
          class="code-orbit"
          viewBox="0 0 460 180"
          fill="none"
          aria-hidden="true"
        >
          <defs>
            <linearGradient
              id="notFoundOrbit"
              x1="30"
              y1="90"
              x2="430"
              y2="90"
              gradientUnits="userSpaceOnUse"
            >
              <stop stop-color="var(--el-color-primary)" stop-opacity="0" />
              <stop
                offset="0.5"
                stop-color="var(--el-color-primary)"
                stop-opacity="0.55"
              />
              <stop
                offset="1"
                stop-color="var(--el-color-primary)"
                stop-opacity="0"
              />
            </linearGradient>
          </defs>
          <ellipse
            cx="230"
            cy="90"
            rx="222"
            ry="62"
            transform="rotate(-10 230 90)"
            stroke="url(#notFoundOrbit)"
            stroke-width="1.5"
            stroke-dasharray="4 8"
          />
          <circle
            cx="449"
            cy="52"
            r="10"
            stroke="var(--el-color-primary)"
            stroke-opacity="0.3"
          />
          <circle cx="449" cy="52" r="4.5" fill="var(--el-color-primary)" />
          <circle
            cx="40"
            cy="118"
            r="2.5"
            fill="var(--el-color-primary)"
            fill-opacity="0.5"
          />
        </svg>
      </div>

      <h1 class="title">{{ $t('notFound.title') }}</h1>
      <p class="desc">{{ $t('notFound.description') }}</p>

      <div class="actions">
        <el-button type="primary" size="large" round @click="goHome">
          <el-icon class="btn-icon"><House /></el-icon>
          <span>{{ $t('notFound.backHome') }}</span>
        </el-button>
        <el-button size="large" round @click="goBack">
          <el-icon class="btn-icon"><ArrowLeft /></el-icon>
          <span>{{ $t('notFound.goBack') }}</span>
        </el-button>
      </div>
    </div>
  </div>
</template>
<script>
import { House, ArrowLeft } from '@element-plus/icons-vue'

const HOME_PATH = '/home/homepage'

export default {
  name: 'NotFound',
  components: {
    House,
    ArrowLeft
  },
  data() {
    return {
      // 使用确定性公式生成星点，避免每次进页面布局随机变化
      stars: Array.from({ length: 26 }, (_, i) => {
        const size = i % 5 === 0 ? 3 : i % 3 === 0 ? 2 : 1.5
        return {
          id: i,
          style: {
            left: `${(i * 37 + 13) % 100}%`,
            top: `${(i * 53 + 7) % 100}%`,
            width: `${size}px`,
            height: `${size}px`,
            opacity: 0.25 + (i % 4) * 0.12,
            animationDelay: `${(i % 7) * 0.45}s`,
            animationDuration: `${2.4 + (i % 5) * 0.7}s`
          }
        }
      })
    }
  },
  methods: {
    goHome() {
      this.$router.push(HOME_PATH)
    },
    goBack() {
      if (window.history.length > 1) {
        this.$router.back()
      } else {
        this.$router.replace(HOME_PATH)
      }
    }
  }
}
</script>
<style scoped lang="less">
.not-found {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  min-height: 78vh;
  padding: 48px 24px 64px;
  box-sizing: border-box;
  overflow: hidden;
  isolation: isolate;
  font-family: var(--ds-font-family);
  color: var(--ds-text-normal);
}

.not-found-decor {
  position: absolute;
  inset: 0;
  z-index: 0;
  pointer-events: none;
}

.glow {
  position: absolute;
  border-radius: 50%;
  filter: blur(90px);
  pointer-events: none;
}

.glow-primary {
  left: 50%;
  top: 36%;
  width: 420px;
  height: 420px;
  transform: translate(-50%, -50%);
  background: var(--el-color-primary);
  opacity: 0.14;
}

.glow-secondary {
  left: calc(50% + 240px);
  top: 62%;
  width: 300px;
  height: 300px;
  background: var(--el-color-primary-light-5);
  opacity: 0.4;
}

.star {
  position: absolute;
  border-radius: 50%;
  background: var(--el-color-primary);
  animation: star-twinkle 3s ease-in-out infinite;
}

.orbit {
  position: absolute;
  left: 50%;
  top: 46%;
  width: min(680px, 92vw);
  height: auto;
  transform: translate(-50%, -50%);
}

.orbit-a {
  animation: orbit-spin 46s linear infinite;
}

.orbit-b {
  animation: orbit-spin-reverse 60s linear infinite;
}

.not-found-body {
  position: relative;
  z-index: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  width: 100%;
  max-width: 640px;
  text-align: center;
}

.code-wrap {
  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  margin-bottom: 4px;
  user-select: none;
}

.code-text {
  position: relative;
  z-index: 1;
  font-size: clamp(7rem, 24vw, 15rem);
  font-weight: 800;
  line-height: 1;
  letter-spacing: 0.04em;
  background-image: linear-gradient(
    135deg,
    var(--el-color-primary) 0%,
    var(--el-color-primary-light-3) 50%,
    var(--el-color-primary) 100%
  );
  background-size: 200% 100%;
  -webkit-background-clip: text;
  background-clip: text;
  -webkit-text-fill-color: transparent;
  color: transparent;
  animation:
    code-float 6s ease-in-out infinite,
    code-shimmer 8s linear infinite;
}

.code-orbit {
  position: absolute;
  left: 50%;
  top: 52%;
  z-index: 2;
  width: 118%;
  height: auto;
  transform: translate(-50%, -50%) rotate(-4deg);
  overflow: visible;
  pointer-events: none;
}

.title {
  margin: 0 0 12px;
  font-size: clamp(22px, 2.6vw, 30px);
  font-weight: 600;
  line-height: 1.4;
  letter-spacing: 0.02em;
  color: var(--ds-text-normal);
}

.desc {
  max-width: 460px;
  margin: 0;
  font-size: 14px;
  line-height: 1.8;
  color: var(--ds-text-secondary);
}

.actions {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  justify-content: center;
  margin-top: 32px;

  :deep(.el-button) {
    height: 44px;
    padding: 0 26px;
    margin: 0;
    border-radius: var(--ds-radius-round);
    font-size: 14px;
    font-weight: 500;
    transition:
      transform var(--ds-duration-base) var(--ds-ease-out),
      box-shadow var(--ds-duration-base) var(--ds-ease-out),
      background-color var(--ds-duration-base) var(--ds-ease-out),
      border-color var(--ds-duration-base) var(--ds-ease-out);

    &:hover {
      transform: translateY(-2px);
    }

    &:active {
      transform: translateY(0);
    }

    .btn-icon {
      margin-right: 6px;
      font-size: 16px;
    }
  }

  :deep(.el-button--primary) {
    border: none;
    background-image: linear-gradient(
      135deg,
      var(--el-color-primary) 0%,
      var(--el-color-primary-light-3) 100%
    );
    box-shadow: 0 10px 22px -12px var(--el-color-primary);

    &:hover,
    &:focus {
      background-image: linear-gradient(
        135deg,
        var(--el-color-primary-hover) 0%,
        var(--el-color-primary) 100%
      );
      box-shadow: 0 14px 26px -12px var(--el-color-primary);
    }

    &:active {
      background-image: linear-gradient(
        135deg,
        var(--el-color-primary-active) 0%,
        var(--el-color-primary) 100%
      );
    }
  }
}

@keyframes star-twinkle {
  0%,
  100% {
    transform: scale(1);
    opacity: 0.3;
  }

  50% {
    transform: scale(1.5);
    opacity: 0.85;
  }
}

@keyframes orbit-spin {
  from {
    transform: translate(-50%, -50%) rotate(0deg);
  }

  to {
    transform: translate(-50%, -50%) rotate(360deg);
  }
}

@keyframes orbit-spin-reverse {
  from {
    transform: translate(-50%, -50%) rotate(360deg);
  }

  to {
    transform: translate(-50%, -50%) rotate(0deg);
  }
}

@keyframes code-float {
  0%,
  100% {
    transform: translateY(0);
  }

  50% {
    transform: translateY(-8px);
  }
}

@keyframes code-shimmer {
  from {
    background-position: 0% 50%;
  }

  to {
    background-position: 200% 50%;
  }
}

@media (max-width: 768px) {
  .not-found {
    min-height: 70vh;
    padding: 32px 16px 48px;
  }

  .glow-primary {
    width: 300px;
    height: 300px;
  }

  .glow-secondary {
    display: none;
  }

  .actions {
    margin-top: 24px;

    :deep(.el-button) {
      height: 42px;
      padding: 0 20px;
    }
  }
}

@media (prefers-reduced-motion: reduce) {
  .star,
  .orbit,
  .code-text {
    animation: none;
  }
}
</style>

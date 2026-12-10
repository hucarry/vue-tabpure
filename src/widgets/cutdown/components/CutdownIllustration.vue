<script setup lang="ts">
import type { IllustrationType } from '../types'

withDefaults(
  defineProps<{
    type?: IllustrationType | string
    size?: number | string
    animated?: boolean
  }>(),
  {
    type: 'love-heart',
    size: 64,
    animated: true,
  },
)
</script>

<template>
  <div
    class="cutdown-illustration-container"
    :class="{ 'is-animated': animated }"
    :style="{
      width: typeof size === 'number' ? `${size}px` : size,
      height: typeof size === 'number' ? `${size}px` : size,
    }"
  >
    <!-- 恋爱：双心相印 (love-heart) -->
    <svg
      v-if="type === 'love-heart'"
      viewBox="0 0 100 100"
      class="illustration-svg"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      <defs>
        <linearGradient id="heartGrad1" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#ff758c" />
          <stop offset="100%" stop-color="#ff4b2b" />
        </linearGradient>
        <linearGradient id="heartGrad2" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#ff9a9e" />
          <stop offset="100%" stop-color="#fecfef" />
        </linearGradient>
        <filter id="heartGlow" x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation="4" result="blur" />
          <feComposite in="SourceGraphic" in2="blur" operator="over" />
        </filter>
      </defs>
      <!-- 光晕背景 -->
      <circle cx="50" cy="50" r="38" fill="url(#heartGrad1)" opacity="0.15" filter="url(#heartGlow)" />
      <!-- 小爱心 -->
      <path
        class="floating-elem-1"
        d="M28 42 C28 34 36 30 42 37 C48 30 56 34 56 42 C56 52 42 62 42 62 C42 62 28 52 28 42 Z"
        fill="url(#heartGrad2)"
        opacity="0.85"
      />
      <!-- 主爱心 -->
      <path
        class="pulse-elem"
        d="M42 52 C42 40 54 34 62 44 C70 34 82 40 82 52 C82 66 62 80 62 80 C62 80 42 66 42 52 Z"
        fill="url(#heartGrad1)"
        filter="drop-shadow(0 6px 12px rgba(255, 75, 43, 0.35))"
      />
      <!-- 星光闪烁 -->
      <path class="sparkle-1" d="M30 22 L32 26 L36 28 L32 30 L30 34 L28 30 L24 28 L28 26 Z" fill="#ffd166" />
      <path class="sparkle-2" d="M72 26 L73 29 L76 30 L73 31 L72 34 L71 31 L68 30 L71 29 Z" fill="#ffffff" />
      <circle cx="20" cy="52" r="2.5" fill="#ffb7b2" opacity="0.8" />
    </svg>

    <!-- 恋爱：牵手与气球 (love-couple) -->
    <svg
      v-else-if="type === 'love-couple'"
      viewBox="0 0 100 100"
      class="illustration-svg"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      <defs>
        <linearGradient id="balloonGrad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#ff758c" />
          <stop offset="100%" stop-color="#e11d48" />
        </linearGradient>
      </defs>
      <!-- 爱心气球 -->
      <g class="float-slow">
        <path
          d="M50 18 C50 10 58 6 64 12 C70 6 78 10 78 18 C78 28 64 36 64 36 C64 36 50 28 50 18 Z"
          fill="url(#balloonGrad)"
          filter="drop-shadow(0 4px 8px rgba(225, 29, 72, 0.3))"
        />
        <path d="M64 36 Q61 46 62 55" stroke="rgba(255,255,255,0.6)" stroke-width="1.5" fill="none" stroke-dasharray="2 2" />
      </g>
      <!-- 两个依偎的人影简笔画 -->
      <!-- 左边角色 -->
      <circle cx="38" cy="48" r="7" fill="#fb7185" />
      <path d="M30 68 C30 57 46 57 46 68 Z" fill="#f43f5e" />
      <!-- 右边角色 -->
      <circle cx="56" cy="50" r="7" fill="#fda4af" />
      <path d="M48 70 C48 59 64 59 64 70 Z" fill="#fb7185" />
      <!-- 地平线草地/星月 -->
      <ellipse cx="50" cy="84" rx="36" ry="6" fill="rgba(255,255,255,0.12)" />
      <circle cx="22" cy="24" r="1.5" fill="#fef08a" />
      <circle cx="82" cy="40" r="2" fill="#fed7aa" />
    </svg>

    <!-- 恋爱：浪漫花束 (love-bouquet) -->
    <svg
      v-else-if="type === 'love-bouquet'"
      viewBox="0 0 100 100"
      class="illustration-svg"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      <defs>
        <linearGradient id="roseRed" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#fb7185" />
          <stop offset="100%" stop-color="#e11d48" />
        </linearGradient>
        <linearGradient id="rosePink" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#f472b6" />
          <stop offset="100%" stop-color="#db2777" />
        </linearGradient>
        <linearGradient id="leafGrad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#4ade80" />
          <stop offset="100%" stop-color="#16a34a" />
        </linearGradient>
      </defs>
      <!-- 绿叶 -->
      <path d="M32 46 C22 40 26 28 38 36 Z" fill="url(#leafGrad)" />
      <path d="M68 46 C78 40 74 28 62 36 Z" fill="url(#leafGrad)" />
      <!-- 花朵组 -->
      <circle cx="50" cy="34" r="12" fill="url(#roseRed)" filter="drop-shadow(0 4px 6px rgba(225, 29, 72, 0.3))" />
      <circle cx="36" cy="44" r="10" fill="url(#rosePink)" />
      <circle cx="64" cy="44" r="10" fill="url(#roseRed)" />
      <circle cx="50" cy="48" r="9" fill="#f43f5e" />
      <!-- 花束包装纸 -->
      <path d="M34 54 L44 86 L56 86 L66 54 Z" fill="#fef3c7" stroke="#fde68a" stroke-width="1.5" />
      <!-- 蝴蝶结彩带 -->
      <path d="M42 66 C35 62 35 72 45 68 C55 72 55 62 48 66 Z" fill="#f43f5e" />
      <path d="M46 68 L42 80 M54 68 L58 80" stroke="#f43f5e" stroke-width="2" stroke-linecap="round" />
    </svg>

    <!-- 恋爱：钻戒承诺 (love-ring) -->
    <svg
      v-else-if="type === 'love-ring'"
      viewBox="0 0 100 100"
      class="illustration-svg"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      <defs>
        <linearGradient id="goldRing" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#fde047" />
          <stop offset="50%" stop-color="#eab308" />
          <stop offset="100%" stop-color="#ca8a04" />
        </linearGradient>
        <linearGradient id="diamondGrad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#e0f2fe" />
          <stop offset="50%" stop-color="#38bdf8" />
          <stop offset="100%" stop-color="#0284c7" />
        </linearGradient>
      </defs>
      <!-- 金戒指环 -->
      <circle cx="50" cy="58" r="24" stroke="url(#goldRing)" stroke-width="6" fill="none" filter="drop-shadow(0 6px 12px rgba(234, 179, 8, 0.3))" />
      <!-- 钻石底座爪 -->
      <path d="M42 36 L58 36 L54 42 L46 42 Z" fill="#fef08a" />
      <!-- 钻石 -->
      <polygon points="50,16 66,28 50,40 34,28" fill="url(#diamondGrad)" class="pulse-elem" />
      <line x1="34" y1="28" x2="66" y2="28" stroke="#ffffff" stroke-width="1" opacity="0.8" />
      <line x1="50" y1="16" x2="50" y2="40" stroke="#ffffff" stroke-width="1" opacity="0.8" />
      <!-- 闪光点 -->
      <path class="sparkle-1" d="M68 18 L70 21 L73 22 L70 23 L68 26 L67 23 L64 22 L67 21 Z" fill="#ffffff" />
    </svg>

    <!-- 考试：挑灯夜读·书本台灯 (exam-study) -->
    <svg
      v-else-if="type === 'exam-study'"
      viewBox="0 0 100 100"
      class="illustration-svg"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      <defs>
        <linearGradient id="lampGrad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#60a5fa" />
          <stop offset="100%" stop-color="#2563eb" />
        </linearGradient>
        <linearGradient id="lampLight" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stop-color="#fef08a" stop-opacity="0.6" />
          <stop offset="100%" stop-color="#fef08a" stop-opacity="0.0" />
        </linearGradient>
        <linearGradient id="bookGrad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#38bdf8" />
          <stop offset="100%" stop-color="#0284c7" />
        </linearGradient>
      </defs>
      <!-- 台灯投射出的温暖光束 -->
      <polygon points="40,24 16,84 68,84 52,24" fill="url(#lampLight)" />
      <!-- 台灯 -->
      <path d="M46 16 L38 24 L54 26 L56 18 Z" fill="url(#lampGrad)" />
      <path d="M52 20 Q64 32 62 52 L62 76" stroke="#93c5fd" stroke-width="3" stroke-linecap="round" fill="none" />
      <ellipse cx="62" cy="78" rx="8" ry="3" fill="#1e3a8a" />
      <!-- 翻开的书本 -->
      <path d="M22 68 Q36 64 50 68 Q64 64 78 68 L76 80 Q64 76 50 80 Q36 76 24 80 Z" fill="#ffffff" stroke="#e2e8f0" stroke-width="1.5" />
      <line x1="50" y1="68" x2="50" y2="80" stroke="#94a3b8" stroke-width="1.5" />
      <!-- 书本页码文字纹理 -->
      <line x1="28" y1="72" x2="44" y2="72" stroke="#cbd5e1" stroke-width="1.5" stroke-linecap="round" />
      <line x1="28" y1="75" x2="40" y2="75" stroke="#cbd5e1" stroke-width="1.5" stroke-linecap="round" />
      <line x1="56" y1="72" x2="72" y2="72" stroke="#cbd5e1" stroke-width="1.5" stroke-linecap="round" />
      <!-- 铅笔 -->
      <path d="M72 58 L78 64 L74 68 L68 62 Z" fill="#fbbf24" />
      <polygon points="68,62 65,65 68,64" fill="#334155" />
    </svg>

    <!-- 考试：学士帽与麦穗 (exam-grad) -->
    <svg
      v-else-if="type === 'exam-grad'"
      viewBox="0 0 100 100"
      class="illustration-svg"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      <defs>
        <linearGradient id="capGrad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#3b82f6" />
          <stop offset="100%" stop-color="#1d4ed8" />
        </linearGradient>
        <linearGradient id="tasselGrad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#fde047" />
          <stop offset="100%" stop-color="#eab308" />
        </linearGradient>
      </defs>
      <!-- 学士帽主体菱形面 -->
      <polygon points="50,22 84,36 50,50 16,36" fill="url(#capGrad)" filter="drop-shadow(0 6px 12px rgba(29, 78, 216, 0.35))" />
      <!-- 顶部帽边与下沿 -->
      <path d="M28 42 L28 54 C28 62 72 62 72 54 L72 42" fill="#1e40af" stroke="#1d4ed8" stroke-width="1.5" />
      <!-- 流苏金纽扣与绳穗 -->
      <circle cx="50" cy="36" r="3" fill="url(#tasselGrad)" />
      <path d="M50 36 Q68 40 76 56" stroke="url(#tasselGrad)" stroke-width="2" fill="none" />
      <rect x="73" y="56" width="6" height="12" rx="2" fill="url(#tasselGrad)" />
      <!-- 毕业证书卷轴 -->
      <rect x="26" y="70" width="48" height="12" rx="4" fill="#f8fafc" stroke="#e2e8f0" stroke-width="1.5" />
      <rect x="46" y="69" width="8" height="14" rx="2" fill="#ef4444" />
      <!-- 闪耀小星 -->
      <path class="sparkle-1" d="M18 20 L19 23 L22 24 L19 25 L18 28 L17 25 L14 24 L17 23 Z" fill="#fbbf24" />
    </svg>

    <!-- 考试：火箭冲刺 (exam-rocket) -->
    <svg
      v-else-if="type === 'exam-rocket'"
      viewBox="0 0 100 100"
      class="illustration-svg"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      <defs>
        <linearGradient id="rocketBody" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#f8fafc" />
          <stop offset="100%" stop-color="#cbd5e1" />
        </linearGradient>
        <linearGradient id="rocketFlame" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#fef08a" />
          <stop offset="50%" stop-color="#f97316" />
          <stop offset="100%" stop-color="#ef4444" />
        </linearGradient>
      </defs>
      <!-- 火箭喷射火焰 -->
      <path
        class="pulse-elem"
        d="M38 68 Q50 94 50 94 Q50 94 62 68 Z"
        fill="url(#rocketFlame)"
        filter="drop-shadow(0 4px 10px rgba(239, 68, 68, 0.6))"
      />
      <!-- 火箭尾翼 -->
      <path d="M28 58 L38 52 L38 66 L26 70 Z" fill="#ef4444" />
      <path d="M72 58 L62 52 L62 66 L74 70 Z" fill="#ef4444" />
      <!-- 火箭主舱身 -->
      <path d="M50 14 C40 28 38 48 38 66 L62 66 C62 48 60 28 50 14 Z" fill="url(#rocketBody)" />
      <!-- 尖端与舷窗 -->
      <path d="M50 14 C44 23 42 32 40 36 L60 36 C58 32 56 23 50 14 Z" fill="#ef4444" />
      <circle cx="50" cy="46" r="6" fill="#38bdf8" stroke="#0284c7" stroke-width="2" />
      <!-- 环绕星轨与星光 -->
      <circle cx="22" cy="30" r="2" fill="#ffd166" />
      <circle cx="78" cy="24" r="2.5" fill="#ffd166" />
      <circle cx="82" cy="52" r="1.5" fill="#93c5fd" />
    </svg>

    <!-- 考试：满分靶心 (exam-target) -->
    <svg
      v-else-if="type === 'exam-target'"
      viewBox="0 0 100 100"
      class="illustration-svg"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      <circle cx="50" cy="50" r="38" fill="#eff6ff" stroke="#3b82f6" stroke-width="3" />
      <circle cx="50" cy="50" r="28" fill="#ffffff" stroke="#ef4444" stroke-width="3" />
      <circle cx="50" cy="50" r="16" fill="#fee2e2" stroke="#ef4444" stroke-width="3" />
      <circle cx="50" cy="50" r="8" fill="#ef4444" />
      <!-- 命中箭矢 -->
      <line x1="68" y1="28" x2="52" y2="48" stroke="#1e293b" stroke-width="3" stroke-linecap="round" />
      <polygon points="68,28 76,22 74,32" fill="#3b82f6" />
      <!-- 100分勋章 -->
      <circle cx="26" cy="26" r="14" fill="#f59e0b" filter="drop-shadow(0 2px 6px rgba(245, 158, 11, 0.4))" />
      <text x="26" y="30" fill="#ffffff" font-size="10" font-weight="900" text-anchor="middle" font-family="sans-serif">100</text>
    </svg>

    <!-- 纪念日：生日蛋糕 (special-cake) -->
    <svg
      v-else-if="type === 'special-cake'"
      viewBox="0 0 100 100"
      class="illustration-svg"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      <defs>
        <linearGradient id="cakeCream" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#fff1f2" />
          <stop offset="100%" stop-color="#ffe4e6" />
        </linearGradient>
        <linearGradient id="cakeBase" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#f43f5e" />
          <stop offset="100%" stop-color="#be123c" />
        </linearGradient>
        <linearGradient id="candleFlame" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stop-color="#fef08a" />
          <stop offset="50%" stop-color="#f59e0b" />
          <stop offset="100%" stop-color="#ef4444" />
        </linearGradient>
      </defs>
      <!-- 蛋糕托盘 -->
      <ellipse cx="50" cy="84" rx="42" ry="6" fill="rgba(255,255,255,0.2)" />
      <!-- 蛋糕下层 -->
      <rect x="20" y="56" width="60" height="24" rx="6" fill="url(#cakeBase)" />
      <path d="M20 58 Q27 64 35 58 Q42 64 50 58 Q57 64 65 58 Q72 64 80 58 L80 56 L20 56 Z" fill="url(#cakeCream)" />
      <!-- 蛋糕上层 -->
      <rect x="30" y="38" width="40" height="18" rx="4" fill="url(#cakeCream)" />
      <path d="M30 40 Q35 44 40 40 Q45 44 50 40 Q55 44 60 40 Q65 44 70 40 L70 38 L30 38 Z" fill="#f43f5e" />
      <!-- 3支小蜡烛 -->
      <rect x="38" y="24" width="4" height="14" rx="1" fill="#38bdf8" />
      <rect x="48" y="22" width="4" height="16" rx="1" fill="#facc15" />
      <rect x="58" y="24" width="4" height="14" rx="1" fill="#a855f7" />
      <!-- 烛火 -->
      <ellipse class="flicker-flame" cx="40" cy="19" rx="2.5" ry="5" fill="url(#candleFlame)" />
      <ellipse class="flicker-flame" cx="50" cy="16" rx="3" ry="6" fill="url(#candleFlame)" />
      <ellipse class="flicker-flame" cx="60" cy="19" rx="2.5" ry="5" fill="url(#candleFlame)" />
      <!-- 散落草莓与糖粒 -->
      <circle cx="34" cy="56" r="2.5" fill="#be123c" />
      <circle cx="50" cy="56" r="2.5" fill="#be123c" />
      <circle cx="66" cy="56" r="2.5" fill="#be123c" />
    </svg>

    <!-- 纪念日：惊喜礼盒 (special-gift) -->
    <svg
      v-else-if="type === 'special-gift'"
      viewBox="0 0 100 100"
      class="illustration-svg"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      <defs>
        <linearGradient id="boxGrad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#a855f7" />
          <stop offset="100%" stop-color="#6b21a8" />
        </linearGradient>
        <linearGradient id="ribbonGold" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#fde047" />
          <stop offset="100%" stop-color="#d97706" />
        </linearGradient>
      </defs>
      <!-- 礼盒本体盒子 -->
      <rect x="22" y="44" width="56" height="42" rx="8" fill="url(#boxGrad)" filter="drop-shadow(0 6px 14px rgba(107, 33, 168, 0.35))" />
      <!-- 盒子盖子 -->
      <rect x="18" y="34" width="64" height="14" rx="5" fill="#c084fc" />
      <!-- 金色丝带（竖条与横条） -->
      <rect x="44" y="44" width="12" height="42" fill="url(#ribbonGold)" />
      <rect x="44" y="34" width="12" height="14" fill="url(#ribbonGold)" />
      <!-- 顶端大蝴蝶结 -->
      <path d="M50 34 C40 20 30 30 46 34 Z" fill="url(#ribbonGold)" />
      <path d="M50 34 C60 20 70 30 54 34 Z" fill="url(#ribbonGold)" />
      <circle cx="50" cy="34" r="4" fill="#fef08a" />
      <!-- 漂浮的小彩屑 -->
      <circle cx="16" cy="26" r="2.5" fill="#fb7185" />
      <rect x="76" y="24" width="4" height="4" rx="1" fill="#38bdf8" transform="rotate(25 76 24)" />
      <circle cx="82" cy="46" r="2" fill="#fde047" />
    </svg>

    <!-- 纪念日：欢庆气球 (special-balloon) -->
    <svg
      v-else-if="type === 'special-balloon'"
      viewBox="0 0 100 100"
      class="illustration-svg"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      <defs>
        <linearGradient id="balPink" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#f43f5e" />
          <stop offset="100%" stop-color="#be123c" />
        </linearGradient>
        <linearGradient id="balYellow" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#facc15" />
          <stop offset="100%" stop-color="#ca8a04" />
        </linearGradient>
        <linearGradient id="balCyan" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#38bdf8" />
          <stop offset="100%" stop-color="#0284c7" />
        </linearGradient>
      </defs>
      <!-- 气球绳子 -->
      <path d="M36 50 Q46 68 50 86" stroke="rgba(255,255,255,0.4)" stroke-width="1.5" fill="none" />
      <path d="M64 50 Q54 68 50 86" stroke="rgba(255,255,255,0.4)" stroke-width="1.5" fill="none" />
      <path d="M50 44 L50 86" stroke="rgba(255,255,255,0.5)" stroke-width="1.5" fill="none" />
      <!-- 左气球 -->
      <ellipse cx="36" cy="36" rx="16" ry="19" fill="url(#balPink)" />
      <polygon points="36,55 33,58 39,58" fill="#be123c" />
      <!-- 右气球 -->
      <ellipse cx="64" cy="36" rx="16" ry="19" fill="url(#balCyan)" />
      <polygon points="64,55 61,58 67,58" fill="#0284c7" />
      <!-- 主中间黄色气球 -->
      <ellipse cx="50" cy="28" rx="18" ry="21" fill="url(#balYellow)" filter="drop-shadow(0 6px 12px rgba(202, 138, 4, 0.35))" />
      <polygon points="50,49 47,52 53,52" fill="#ca8a04" />
      <!-- 高光 -->
      <ellipse cx="44" cy="20" rx="4" ry="7" fill="#ffffff" opacity="0.6" transform="rotate(-20 44 20)" />
    </svg>

    <!-- 纪念日：荣耀金星 (special-star) -->
    <svg
      v-else-if="type === 'special-star'"
      viewBox="0 0 100 100"
      class="illustration-svg"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      <defs>
        <linearGradient id="starGold" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#fef08a" />
          <stop offset="50%" stop-color="#f59e0b" />
          <stop offset="100%" stop-color="#d97706" />
        </linearGradient>
      </defs>
      <!-- 金星大徽章 -->
      <polygon
        class="pulse-elem"
        points="50,14 62,38 88,40 68,58 74,84 50,70 26,84 32,58 12,40 38,38"
        fill="url(#starGold)"
        filter="drop-shadow(0 8px 16px rgba(217, 119, 6, 0.45))"
      />
      <!-- 内部星芒立体反射 -->
      <polygon points="50,14 50,70 62,38" fill="#fde047" opacity="0.6" />
      <polygon points="50,70 74,84 68,58" fill="#b45309" opacity="0.4" />
      <polygon points="50,70 26,84 32,58" fill="#b45309" opacity="0.4" />
      <!-- 环绕微光 -->
      <circle cx="20" cy="22" r="2.5" fill="#fde047" />
      <circle cx="80" cy="26" r="3" fill="#fde047" />
    </svg>

    <!-- 自定义：流光沙漏 (custom-hourglass) -->
    <svg
      v-else-if="type === 'custom-hourglass'"
      viewBox="0 0 100 100"
      class="illustration-svg"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      <defs>
        <linearGradient id="sandGold" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stop-color="#fef08a" />
          <stop offset="100%" stop-color="#f59e0b" />
        </linearGradient>
      </defs>
      <!-- 顶部与底部木座 -->
      <rect x="22" y="16" width="56" height="8" rx="4" fill="#78350f" stroke="#92400e" stroke-width="1.5" />
      <rect x="22" y="76" width="56" height="8" rx="4" fill="#78350f" stroke="#92400e" stroke-width="1.5" />
      <!-- 玻璃沙漏外壳 -->
      <path
        d="M28 24 C28 42 46 48 48 50 C46 52 28 58 28 76 L72 76 C72 58 54 52 52 50 C54 48 72 42 72 24 Z"
        fill="rgba(255,255,255,0.12)"
        stroke="rgba(255,255,255,0.6)"
        stroke-width="2"
      />
      <!-- 上部流沙 -->
      <path d="M34 28 C34 40 46 46 50 48 C54 46 66 40 66 28 Z" fill="url(#sandGold)" />
      <!-- 流沙细线 -->
      <line x1="50" y1="48" x2="50" y2="70" stroke="#fde047" stroke-width="2" stroke-dasharray="2 2" />
      <!-- 下部堆积的沙堆 -->
      <path d="M34 74 C34 66 42 62 50 62 C58 62 66 66 66 74 Z" fill="url(#sandGold)" />
    </svg>

    <!-- 自定义：金色罗盘 (custom-compass) -->
    <svg
      v-else-if="type === 'custom-compass'"
      viewBox="0 0 100 100"
      class="illustration-svg"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      <circle cx="50" cy="50" r="38" fill="#1e293b" stroke="#f59e0b" stroke-width="3" filter="drop-shadow(0 6px 12px rgba(0,0,0,0.3))" />
      <circle cx="50" cy="50" r="32" fill="#0f172a" stroke="rgba(245, 158, 11, 0.3)" stroke-width="1" />
      <!-- 刻度点 -->
      <circle cx="50" cy="22" r="2" fill="#fde047" />
      <circle cx="78" cy="50" r="2" fill="#fde047" />
      <circle cx="50" cy="78" r="2" fill="#fde047" />
      <circle cx="22" cy="50" r="2" fill="#fde047" />
      <!-- 指针 -->
      <polygon points="50,22 45,50 50,46" fill="#ef4444" />
      <polygon points="50,22 55,50 50,46" fill="#f87171" />
      <polygon points="50,78 45,50 50,54" fill="#cbd5e1" />
      <polygon points="50,78 55,50 50,54" fill="#f1f5f9" />
      <circle cx="50" cy="50" r="4" fill="#f59e0b" />
    </svg>

    <!-- 自定义：日历翻页 (custom-calendar) -->
    <svg
      v-else
      viewBox="0 0 100 100"
      class="illustration-svg"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      <!-- 日历底板 -->
      <rect x="20" y="24" width="60" height="60" rx="10" fill="#ffffff" filter="drop-shadow(0 8px 16px rgba(0,0,0,0.15))" />
      <!-- 顶部红色横条 -->
      <rect x="20" y="24" width="60" height="20" rx="8" fill="#ef4444" />
      <rect x="20" y="34" width="60" height="10" fill="#ef4444" />
      <!-- 挂环 -->
      <rect x="32" y="16" width="6" height="14" rx="3" fill="#cbd5e1" />
      <rect x="62" y="16" width="6" height="14" rx="3" fill="#cbd5e1" />
      <!-- 日期数字或网格 -->
      <circle cx="50" cy="62" r="14" fill="#fee2e2" />
      <text x="50" y="67" fill="#ef4444" font-size="14" font-weight="900" text-anchor="middle" font-family="sans-serif">★</text>
    </svg>
  </div>
</template>

<style scoped>
.cutdown-illustration-container {
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  position: relative;
  user-select: none;
}

.illustration-svg {
  width: 100%;
  height: 100%;
  overflow: visible;
}

/* 动效增强 */
.is-animated .pulse-elem {
  transform-origin: center;
  animation: svg-pulse 2.4s ease-in-out infinite;
}

.is-animated .floating-elem-1 {
  transform-origin: center;
  animation: svg-float 3s ease-in-out infinite;
}

.is-animated .float-slow {
  transform-origin: center;
  animation: svg-float-slow 4s ease-in-out infinite;
}

.is-animated .sparkle-1 {
  transform-origin: center;
  animation: svg-twinkle 1.8s ease-in-out infinite;
}

.is-animated .sparkle-2 {
  transform-origin: center;
  animation: svg-twinkle 2.2s ease-in-out infinite 0.6s;
}

.is-animated .flicker-flame {
  transform-origin: bottom center;
  animation: svg-flame 1.2s ease-in-out infinite alternate;
}

@keyframes svg-pulse {
  0%, 100% {
    transform: scale(1);
  }
  50% {
    transform: scale(1.06);
  }
}

@keyframes svg-float {
  0%, 100% {
    transform: translateY(0px) rotate(0deg);
  }
  50% {
    transform: translateY(-4px) rotate(-3deg);
  }
}

@keyframes svg-float-slow {
  0%, 100% {
    transform: translateY(0px);
  }
  50% {
    transform: translateY(-5px);
  }
}

@keyframes svg-twinkle {
  0%, 100% {
    opacity: 0.3;
    transform: scale(0.7);
  }
  50% {
    opacity: 1;
    transform: scale(1.2);
  }
}

@keyframes svg-flame {
  0% {
    transform: scale(0.95) skewX(-2deg);
    opacity: 0.85;
  }
  100% {
    transform: scale(1.08) skewX(2deg);
    opacity: 1;
  }
}
</style>

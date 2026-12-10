<template>
  <svg
    viewBox="0 0 160 155"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    class="work-cat-svg"
    aria-hidden="true"
  >
    <defs>
      <linearGradient id="catBodyGrad" x1="40" y1="25" x2="105" y2="140" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stop-color="#ffd584" />
        <stop offset="55%" stop-color="#f7b255" />
        <stop offset="100%" stop-color="#e39234" />
      </linearGradient>
      <linearGradient id="brickGrad" x1="95" y1="20" x2="150" y2="105" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stop-color="#d69e6e" />
        <stop offset="100%" stop-color="#b47343" />
      </linearGradient>
      <linearGradient id="brickSideGrad" x1="115" y1="20" x2="150" y2="100" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stop-color="#b7794a" />
        <stop offset="100%" stop-color="#93592f" />
      </linearGradient>
      <radialGradient id="floorShadow" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stop-color="rgba(0,0,0,0.14)" />
        <stop offset="100%" stop-color="rgba(0,0,0,0)" />
      </radialGradient>
    </defs>

    <!-- 地面阴影 -->
    <ellipse cx="82" cy="146" rx="46" ry="7" fill="url(#floorShadow)" />

    <!-- 背上的砖块堆 -->
    <g transform="rotate(-18 118 65)">
      <rect x="92" y="22" width="38" height="16" rx="3" fill="url(#brickGrad)" stroke="#9a5c32" stroke-width="1.2" />
      <rect x="92" y="38" width="38" height="16" rx="3" fill="url(#brickGrad)" stroke="#9a5c32" stroke-width="1.2" />
      <rect x="92" y="54" width="38" height="16" rx="3" fill="url(#brickGrad)" stroke="#9a5c32" stroke-width="1.2" />
      <rect x="92" y="70" width="38" height="16" rx="3" fill="url(#brickGrad)" stroke="#9a5c32" stroke-width="1.2" />
      <!-- 砖块侧面立体感 -->
      <path d="M126 22 L134 26 L134 86 L126 86 Z" fill="url(#brickSideGrad)" opacity="0.85" />
    </g>

    <!-- 尾巴 -->
    <path
      d="M104 114 C122 114 128 96 118 86"
      stroke="#e5973c"
      stroke-width="11"
      stroke-linecap="round"
    />

    <!-- 身体与双腿 -->
    <rect x="52" y="114" width="17" height="30" rx="8.5" fill="#ea9e42" />
    <rect x="82" y="114" width="17" height="30" rx="8.5" fill="#ea9e42" />
    <ellipse cx="77" cy="104" rx="31" ry="30" fill="url(#catBodyGrad)" />
    <!-- 白色肚皮 -->
    <ellipse cx="70" cy="107" rx="14" ry="18" fill="#fff8ec" />

    <!-- 左耳与右耳 -->
    <path d="M35 50 L31 24 Q32 20 37 23 L56 36 Z" fill="#f7b255" />
    <path d="M37 44 L35 28 L49 37 Z" fill="#f4978e" opacity="0.7" />
    <path d="M79 34 L94 17 Q99 15 99 21 L95 48 Z" fill="#f7b255" />
    <path d="M84 35 L94 23 L92 43 Z" fill="#f4978e" opacity="0.7" />

    <!-- 头部 -->
    <ellipse cx="66" cy="59" rx="35" ry="29" fill="url(#catBodyGrad)" />

    <!-- 额头橘猫条纹 -->
    <path d="M58 31 Q60 39 59 42" stroke="#d88227" stroke-width="3" stroke-linecap="round" />
    <path d="M66 30 Q68 38 67 41" stroke="#d88227" stroke-width="3" stroke-linecap="round" />
    <path d="M74 32 Q75 39 74 42" stroke="#d88227" stroke-width="3" stroke-linecap="round" />

    <!-- 脸颊红晕 -->
    <ellipse cx="44" cy="67" rx="5.5" ry="3.2" fill="#f08066" opacity="0.55" />
    <ellipse cx="83" cy="65" rx="5.5" ry="3.2" fill="#f08066" opacity="0.55" />

    <!-- 认真小眼神 + 皱眉 -->
    <circle cx="52" cy="59" r="3.8" fill="#3a2314" />
    <circle cx="53.2" cy="57.6" r="1.3" fill="#ffffff" />
    <circle cx="77" cy="57" r="3.8" fill="#3a2314" />
    <circle cx="78.2" cy="55.6" r="1.3" fill="#ffffff" />
    <path d="M47 52 L55 54" stroke="#8b4d1d" stroke-width="2" stroke-linecap="round" />
    <path d="M81 51 L73 53" stroke="#8b4d1d" stroke-width="2" stroke-linecap="round" />

    <!-- 小鼻子与瘪嘴 -->
    <ellipse cx="64.5" cy="64" rx="2.5" ry="1.8" fill="#5c3317" />
    <path d="M60 69 Q64.5 66 69 69" stroke="#5c3317" stroke-width="1.8" stroke-linecap="round" fill="none" />

    <!-- 小胡须 -->
    <path d="M34 62 L24 61 M34 66 L24 68" stroke="#b96d27" stroke-width="1.4" stroke-linecap="round" />
    <path d="M94 59 L104 57 M94 63 L104 65" stroke="#b96d27" stroke-width="1.4" stroke-linecap="round" />

    <!-- 一滴汗珠 -->
    <path d="M86 44 Q89 49 86 52 Q83 49 86 44 Z" fill="#fff9eb" stroke="#e5c896" stroke-width="0.8" />

    <!-- 背砖背带与小爪子 -->
    <path d="M84 78 Q97 86 95 104" stroke="#9b6036" stroke-width="4" stroke-linecap="round" fill="none" />
    <circle cx="91" cy="96" r="7.5" fill="#f7b255" />
    <circle cx="54" cy="98" r="7" fill="#f7b255" />
  </svg>
</template>

<style scoped>
.work-cat-svg {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: contain;
}
</style>

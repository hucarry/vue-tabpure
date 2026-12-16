<script setup lang="ts">
import type { WeatherSceneType } from '../composables/useWeatherParticleEngine'

defineProps<{
  scene: WeatherSceneType
}>()
</script>

<template>
  <svg
    v-if="scene === 'sunny'"
    viewBox="0 0 100 100"
    class="weather-svg svg-bob"
    style="filter: drop-shadow(0 2px 10px rgba(253, 224, 71, 0.75))"
    aria-hidden="true"
  >
    <circle class="svg-sun-core" cx="50" cy="50" r="23" fill="#fde047" />
    <g class="svg-sun-rays" stroke="#fef08a" stroke-width="5.5" stroke-linecap="round">
      <line x1="50" y1="10" x2="50" y2="18" />
      <line x1="50" y1="82" x2="50" y2="90" />
      <line x1="10" y1="50" x2="18" y2="50" />
      <line x1="82" y1="50" x2="90" y2="50" />
      <line x1="21.7" y1="21.7" x2="27.4" y2="27.4" />
      <line x1="72.6" y1="72.6" x2="78.3" y2="78.3" />
      <line x1="78.3" y1="21.7" x2="72.6" y2="27.4" />
      <line x1="27.4" y1="72.6" x2="21.7" y2="78.3" />
    </g>
  </svg>

  <svg
    v-else-if="scene === 'cloudy'"
    viewBox="0 0 100 100"
    class="weather-svg svg-bob"
    aria-hidden="true"
  >
    <circle class="svg-sun-core" cx="38" cy="38" r="17" fill="#facc15" />
    <path
      class="svg-cloud-front"
      d="M30 73 H72 A15 15 0 0 0 72 43 A20 20 0 0 0 34 39 A17 17 0 0 0 30 73 Z"
      fill="#ffffff"
      fill-opacity="0.96"
    />
  </svg>

  <svg
    v-else-if="scene === 'overcast'"
    viewBox="0 0 100 100"
    class="weather-svg svg-bob"
    aria-hidden="true"
  >
    <path
      class="svg-cloud-back"
      d="M22 65 H76 A14 14 0 0 0 76 37 A19 19 0 0 0 40 33 A16 16 0 0 0 22 65 Z"
      fill="#cbd5e1"
      fill-opacity="0.85"
    />
    <path
      class="svg-cloud-front"
      d="M32 76 H80 A13 13 0 0 0 80 50 A17 17 0 0 0 48 47 A15 15 0 0 0 32 76 Z"
      fill="#f8fafc"
      fill-opacity="0.96"
    />
  </svg>

  <svg
    v-else-if="scene === 'lightRain' || scene === 'heavyRain'"
    viewBox="0 0 100 100"
    class="weather-svg svg-bob"
    aria-hidden="true"
  >
    <path
      class="svg-cloud-front"
      d="M24 58 H76 A14 14 0 0 0 76 30 A19 19 0 0 0 38 26 A16 16 0 0 0 24 58 Z"
      fill="#f8fafc"
    />
    <g stroke="#7dd3fc" stroke-width="5" stroke-linecap="round">
      <line class="svg-rain-1" x1="36" y1="63" x2="31" y2="79" />
      <line class="svg-rain-2" x1="50" y1="63" x2="45" y2="81" />
      <line class="svg-rain-3" x1="64" y1="63" x2="59" y2="79" />
    </g>
  </svg>

  <svg
    v-else-if="scene === 'thunderstorm'"
    viewBox="0 0 100 100"
    class="weather-svg svg-bob"
    aria-hidden="true"
  >
    <path
      class="svg-cloud-front"
      d="M24 55 H76 A14 14 0 0 0 76 27 A19 19 0 0 0 38 23 A16 16 0 0 0 24 55 Z"
      fill="#94a3b8"
    />
    <polygon class="svg-bolt" points="52,54 37,74 49,74 44,92 65,68 52,68" fill="#fde047" />
  </svg>

  <svg
    v-else-if="scene === 'snow'"
    viewBox="0 0 100 100"
    class="weather-svg svg-bob"
    aria-hidden="true"
  >
    <path
      class="svg-cloud-front"
      d="M26 58 H74 A14 14 0 0 0 74 30 A19 19 0 0 0 38 26 A16 16 0 0 0 26 58 Z"
      fill="#f8fafc"
    />
    <g fill="#ffffff">
      <circle class="svg-snow-1" cx="36" cy="68" r="4.2" />
      <circle class="svg-snow-2" cx="50" cy="72" r="4.8" />
      <circle class="svg-snow-3" cx="64" cy="68" r="4.2" />
    </g>
  </svg>

  <svg
    v-else-if="scene === 'windy'"
    viewBox="0 0 100 100"
    class="weather-svg svg-bob"
    aria-hidden="true"
  >
    <g fill="none" stroke="#ffffff" stroke-width="5.5" stroke-linecap="round">
      <path class="svg-wind-line" d="M18 38 H68 A9 9 0 1 0 60 26" />
      <path
        class="svg-wind-line"
        style="animation-delay: -0.55s"
        d="M14 53 H80 A10 10 0 1 1 71 67"
      />
      <path class="svg-wind-line" style="animation-delay: -1.1s" d="M24 68 H56 A8 8 0 1 1 49 79" />
    </g>
  </svg>

  <svg
    v-else-if="scene === 'fog'"
    viewBox="0 0 100 100"
    class="weather-svg svg-bob"
    aria-hidden="true"
  >
    <path
      class="svg-cloud-back"
      d="M28 52 H72 A12 12 0 0 0 72 28 A16 16 0 0 0 40 25 A14 14 0 0 0 28 52 Z"
      fill="#e2e8f0"
      fill-opacity="0.9"
    />
    <g stroke="#f8fafc" stroke-width="5.5" stroke-linecap="round">
      <line class="svg-cloud-front" x1="20" y1="63" x2="80" y2="63" />
      <line class="svg-cloud-back" x1="28" y1="74" x2="74" y2="74" />
      <line class="svg-cloud-front" x1="22" y1="85" x2="78" y2="85" />
    </g>
  </svg>

  <svg
    v-else
    viewBox="0 0 100 100"
    class="weather-svg svg-bob"
    style="filter: drop-shadow(0 0 10px rgba(254, 240, 138, 0.55))"
    aria-hidden="true"
  >
    <path d="M62 20 A28 28 0 1 0 82 66 A22 22 0 1 1 62 20 Z" fill="#fef08a" />
    <circle class="svg-star-1" cx="72" cy="28" r="3" fill="#ffffff" />
    <circle class="svg-star-2" cx="82" cy="42" r="2.2" fill="#fef08a" />
  </svg>
</template>

<style scoped>
.weather-svg {
  width: 100%;
  height: 100%;
  display: block;
}
.svg-bob {
  animation: iconFloat 3.4s ease-in-out infinite;
  translate: var(--px, 0px) var(--py, 0px);
  transition: translate 0.22s ease-out;
}
.svg-sun-rays {
  transform-origin: 50px 50px;
  animation: sunSpin 20s linear infinite;
}
.svg-sun-core {
  transform-origin: 50px 50px;
  animation: sunPulse 3.2s ease-in-out infinite;
}
.svg-cloud-front {
  animation: cloudFront 4s ease-in-out infinite;
}
.svg-cloud-back {
  animation: cloudBack 4.8s ease-in-out infinite;
}
.svg-rain-1 {
  animation: rainDropSvg 1.05s linear infinite;
}
.svg-rain-2 {
  animation: rainDropSvg 1.05s linear 0.35s infinite;
}
.svg-rain-3 {
  animation: rainDropSvg 1.05s linear 0.7s infinite;
}
.svg-bolt {
  animation: boltFlashSvg 2.6s infinite;
}
.svg-snow-1 {
  animation: snowFallSvg 1.7s ease-in-out infinite;
}
.svg-snow-2 {
  animation: snowFallSvg 1.7s ease-in-out 0.55s infinite;
}
.svg-snow-3 {
  animation: snowFallSvg 1.7s ease-in-out 1.1s infinite;
}
.svg-wind-line {
  stroke-dasharray: 24 24;
  animation: windFlowSvg 1.6s linear infinite;
}
.svg-star-1 {
  transform-origin: 72px 28px;
  animation: starTwinkleSvg 2.2s ease-in-out infinite;
}
.svg-star-2 {
  transform-origin: 82px 42px;
  animation: starTwinkleSvg 2.2s ease-in-out 1.1s infinite;
}
@keyframes iconFloat {
  0%,
  100% {
    transform: translateY(0px);
  }
  50% {
    transform: translateY(-2.5px);
  }
}
@keyframes sunSpin {
  from {
    transform: rotate(0deg);
  }
  to {
    transform: rotate(360deg);
  }
}
@keyframes sunPulse {
  0%,
  100% {
    transform: scale(1);
  }
  50% {
    transform: scale(1.07);
  }
}
@keyframes cloudFront {
  0%,
  100% {
    transform: translateX(0px);
  }
  50% {
    transform: translateX(3px);
  }
}
@keyframes cloudBack {
  0%,
  100% {
    transform: translateX(0px);
  }
  50% {
    transform: translateX(-3px);
  }
}
@keyframes rainDropSvg {
  0% {
    transform: translate(0, -5px);
    opacity: 0;
  }
  25% {
    opacity: 1;
  }
  85% {
    opacity: 1;
  }
  100% {
    transform: translate(-4px, 11px);
    opacity: 0;
  }
}
@keyframes boltFlashSvg {
  0%,
  82%,
  100% {
    opacity: 1;
    filter: drop-shadow(0 0 4px rgba(253, 224, 71, 0.6));
  }
  86% {
    opacity: 0.2;
  }
  90% {
    opacity: 1;
    filter: drop-shadow(0 0 12px rgba(254, 240, 138, 1));
  }
  94% {
    opacity: 0.35;
  }
}
@keyframes snowFallSvg {
  0% {
    transform: translateY(-4px) scale(0.8);
    opacity: 0;
  }
  30% {
    opacity: 1;
  }
  85% {
    opacity: 0.95;
  }
  100% {
    transform: translateY(10px) scale(1);
    opacity: 0;
  }
}
@keyframes windFlowSvg {
  to {
    stroke-dashoffset: -48;
  }
}
@keyframes starTwinkleSvg {
  0%,
  100% {
    opacity: 0.35;
    transform: scale(0.85);
  }
  50% {
    opacity: 1;
    transform: scale(1.25);
  }
}
@media (prefers-reduced-motion: reduce) {
  .svg-bob,
  .svg-sun-rays,
  .svg-sun-core,
  .svg-cloud-front,
  .svg-cloud-back,
  .svg-rain-1,
  .svg-rain-2,
  .svg-rain-3,
  .svg-bolt,
  .svg-snow-1,
  .svg-snow-2,
  .svg-snow-3,
  .svg-wind-line,
  .svg-star-1,
  .svg-star-2 {
    animation: none !important;
  }
}
</style>

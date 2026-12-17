import { onScopeDispose, ref, type Ref } from 'vue'

export type WeatherSceneType =
  | 'sunny'
  | 'cloudy'
  | 'overcast'
  | 'lightRain'
  | 'heavyRain'
  | 'thunderstorm'
  | 'snow'
  | 'windy'
  | 'fog'
  | 'clearNight'

const spriteCache = new Map<string, HTMLCanvasElement>()

function getGlowSprite(key: string, size: number, stops: Array<[number, string]>) {
  const cached = spriteCache.get(key)
  if (cached) return cached
  const off = document.createElement('canvas')
  off.width = size
  off.height = size
  const ctx = off.getContext('2d')
  if (!ctx) return off
  const half = size / 2
  const g = ctx.createRadialGradient(half, half, 1, half, half, half)
  for (const [offset, color] of stops) g.addColorStop(offset, color)
  ctx.fillStyle = g
  ctx.fillRect(0, 0, size, size)
  spriteCache.set(key, off)
  return off
}

export function useWeatherParticleEngine(
  shellRef: Ref<HTMLElement | null>,
  canvasRef: Ref<HTMLCanvasElement | null>,
) {
  const isLightningFlash = ref(false)
  const isShaking = ref(false)

  let weatherType: WeatherSceneType = 'sunny'
  let width = 200
  let height = 200
  let dpr = 1
  let areaRatio = 1
  let time = Math.random() * 12
  let inView = true
  let rafId: number | null = null
  let lastTime = performance.now()
  let lightningTimer = 0
  let boltAlpha = 0
  let sheetFlash = 0
  let snowBank = 0
  let gustBoost = 0
  const pointer = { x: 0, y: 0, active: false }

  // Scene particle pools
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let particles: any[] = []
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let glassDrops: any[] = []
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let ripples: any[] = []
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let clouds: any[] = []
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let stars: any[] = []
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let shootingStars: any[] = []
  let boltBranches: Array<{
    segments: Array<{ x1: number; y1: number; x2: number; y2: number }>
    width: number
  }> = []

  const reducedMotion =
    typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

  function resize() {
    const shell = shellRef.value
    const canvas = canvasRef.value
    if (!shell || !canvas) return
    const w = shell.offsetWidth || 98
    const h = shell.offsetHeight || 98
    if (w === width && h === height && canvas.width > 0) return
    const prevW = width
    const prevH = height
    dpr = Math.min(window.devicePixelRatio || 1, 2)
    width = w
    height = h
    canvas.width = Math.round(w * dpr)
    canvas.height = Math.round(h * dpr)
    const ctx = canvas.getContext('2d')
    ctx?.setTransform(dpr, 0, 0, dpr, 0, 0)
    areaRatio = Math.max(0.25, (width * height) / (263 * 275))
    if (Math.abs(prevW - w) > 20 || Math.abs(prevH - h) > 20) initScene()
  }

  function initScene() {
    particles = []
    glassDrops = []
    ripples = []
    clouds = []
    stars = []
    shootingStars = []

    const w = width
    const h = height
    const scale = areaRatio

    switch (weatherType) {
      case 'sunny': {
        const count = Math.max(10, Math.round(30 * scale))
        for (let i = 0; i < count; i++) {
          particles.push({
            x: Math.random() * w,
            y: Math.random() * h,
            r: 0.9 + Math.random() * 2.1,
            vx: (Math.random() - 0.5) * 0.3,
            vy: -0.1 - Math.random() * 0.32,
            phase: Math.random() * Math.PI * 2,
          })
        }
        break
      }
      case 'cloudy':
      case 'overcast': {
        const isOvercast = weatherType === 'overcast'
        const count = isOvercast ? 7 : 5
        for (let i = 0; i < count; i++) {
          const depth = i / count
          clouds.push({
            x: Math.random() * w,
            y: Math.random() * (h * 0.72),
            scale: (w / 240) * (0.55 + depth * 0.65),
            speed: (0.1 + depth * 0.24) * (isOvercast ? 1.2 : 1),
            alpha: isOvercast ? 0.18 + depth * 0.16 : 0.14 + depth * 0.14,
          })
        }
        const moteCount = Math.min(40, Math.max(18, Math.round(28 * scale)))
        for (let i = 0; i < moteCount; i++) {
          particles.push({
            x: Math.random() * w,
            y: Math.random() * h,
            r: 1.6 + Math.random() * 2.6,
            vx: 0.24 + Math.random() * 0.45,
            vy: (Math.random() - 0.5) * 0.14,
            alpha: (isOvercast ? 0.28 : 0.24) + Math.random() * 0.26,
            phase: Math.random() * Math.PI * 2,
          })
        }
        break
      }
      case 'lightRain':
      case 'heavyRain':
      case 'thunderstorm': {
        const isHeavy = weatherType !== 'lightRain'
        const count = Math.max(18, Math.round((isHeavy ? 110 : 52) * scale))
        for (let i = 0; i < count; i++) {
          const fg = i % 3 === 0
          particles.push({
            x: Math.random() * (w + 60),
            y: Math.random() * h,
            len: isHeavy ? (fg ? 18 : 11) : fg ? 11 : 7,
            vy: isHeavy ? (fg ? 14 : 9.5) : fg ? 7.5 : 5,
            vx: isHeavy ? (fg ? -3.3 : -2.1) : -1.2,
            lw: fg ? 1.5 : 0.85,
            alpha: fg ? 0.45 + Math.random() * 0.35 : 0.2 + Math.random() * 0.2,
          })
        }
        const dropCount = Math.max(3, Math.round((isHeavy ? 13 : 7) * scale))
        for (let i = 0; i < dropCount; i++) {
          const y = Math.random() * h
          glassDrops.push({
            x: Math.random() * w,
            y,
            trailY: y,
            r: 1.3 + Math.random() * 1.5,
            vy: 0.25 + Math.random() * 0.55,
            pause: Math.random() * 1.2,
            wobble: Math.random() * Math.PI * 2,
          })
        }
        if (weatherType === 'thunderstorm') {
          for (let i = 0; i < 5; i++) {
            clouds.push({
              x: Math.random() * w,
              y: Math.random() * (h * 0.35),
              scale: (w / 220) * (0.8 + Math.random() * 0.4),
              speed: 0.22 + Math.random() * 0.2,
              alpha: 0.28,
            })
          }
        }
        break
      }
      case 'snow': {
        const count = Math.max(18, Math.round(70 * scale))
        for (let i = 0; i < count; i++) {
          const layer = i % 3
          particles.push({
            layer,
            x: Math.random() * w,
            y: Math.random() * h,
            r: layer === 2 ? 2.8 + Math.random() * 1.3 : layer === 1 ? 1.9 : 1.1,
            vy: layer === 2 ? 1.1 + Math.random() * 0.55 : 0.55 + Math.random() * 0.4,
            sway: 0.4 + Math.random() * 0.8,
            phase: Math.random() * Math.PI * 2,
            angle: Math.random() * Math.PI * 2,
            spin: (Math.random() - 0.5) * 0.04,
            alpha: layer === 2 ? 0.9 : layer === 1 ? 0.65 : 0.4,
          })
        }
        break
      }
      case 'windy': {
        const streaks = Math.max(7, Math.round(18 * scale))
        for (let i = 0; i < streaks; i++) {
          particles.push({
            kind: 'streak',
            x: Math.random() * w,
            y: Math.random() * h,
            len: w * 0.32 + Math.random() * (w * 0.35),
            vx: 6 + Math.random() * 6,
            alpha: 0.16 + Math.random() * 0.24,
            wave: Math.random() * Math.PI * 2,
            amp: 4 + Math.random() * 6,
          })
        }
        const leaves = Math.max(4, Math.round(14 * scale))
        const palette = ['#a7f3d0', '#fde68a', '#6ee7b7', '#fed7aa']
        for (let i = 0; i < leaves; i++) {
          particles.push({
            kind: 'leaf',
            x: Math.random() * w,
            y: Math.random() * h,
            size: 3.3 + Math.random() * 2.2,
            vx: 4 + Math.random() * 3.5,
            vy: (Math.random() - 0.4) * 1.7,
            angle: Math.random() * Math.PI * 2,
            vAngle: (Math.random() - 0.5) * 0.18,
            color: palette[i % palette.length],
          })
        }
        break
      }
      case 'fog': {
        const banks = Math.max(6, Math.round(12 * scale))
        for (let i = 0; i < banks; i++) {
          particles.push({
            kind: 'bank',
            x: Math.random() * w,
            y: Math.random() * h,
            r: Math.max(42, w * 0.42 + Math.random() * 35),
            vx: (Math.random() - 0.35) * 0.32,
            alpha: 0.11 + Math.random() * 0.09,
          })
        }
        const motes = Math.max(8, Math.round(20 * scale))
        for (let i = 0; i < motes; i++) {
          particles.push({
            kind: 'mote',
            x: Math.random() * w,
            y: Math.random() * h,
            r: 0.8 + Math.random() * 1.1,
            vx: (Math.random() - 0.5) * 0.2,
            vy: (Math.random() - 0.5) * 0.15,
            alpha: 0.25 + Math.random() * 0.3,
          })
        }
        break
      }
      case 'clearNight': {
        const count = Math.max(16, Math.round(66 * scale))
        for (let i = 0; i < count; i++) {
          stars.push({
            x: Math.random() * w,
            y: Math.random() * h,
            r: 0.6 + Math.random() * 1.25,
            bright: i % 8 === 0,
            phase: Math.random() * Math.PI * 2,
            speed: 0.02 + Math.random() * 0.035,
          })
        }
        break
      }
    }
  }

  function applyPointerForce(p: { x: number; y: number }, radius: number, strength: number) {
    if (!pointer.active) return
    const dx = p.x - pointer.x
    const dy = p.y - pointer.y
    const distSq = dx * dx + dy * dy
    if (distSq > 1 && distSq < radius * radius) {
      const dist = Math.sqrt(distSq)
      const force = (1 - dist / radius) * strength
      p.x += (dx / dist) * force * 2.2
      p.y += (dy / dist) * force * 1.4
    }
  }

  function triggerLightning() {
    isLightningFlash.value = true
    window.setTimeout(() => (isLightningFlash.value = false), 75)
    window.setTimeout(() => {
      isLightningFlash.value = true
      window.setTimeout(() => (isLightningFlash.value = false), 60)
    }, 120)

    isShaking.value = true
    window.setTimeout(() => (isShaking.value = false), 160)

    sheetFlash = 0.85
    boltBranches = []

    const mainSegs: Array<{ x1: number; y1: number; x2: number; y2: number }> = []
    let cx = width * (0.25 + Math.random() * 0.5)
    let cy = 0
    const endY = height * 0.78

    while (cy < endY) {
      const nx = cx + (Math.random() - 0.5) * 26
      const ny = cy + 10 + Math.random() * 13
      mainSegs.push({ x1: cx, y1: cy, x2: nx, y2: ny })
      if (Math.random() < 0.35 && cy < endY * 0.6) {
        const subSegs: Array<{ x1: number; y1: number; x2: number; y2: number }> = []
        let sx = nx
        let sy = ny
        const dir = Math.random() < 0.5 ? -1 : 1
        for (let k = 0; k < 3; k++) {
          const nsx = sx + dir * (6 + Math.random() * 9)
          const nsy = sy + 8 + Math.random() * 9
          subSegs.push({ x1: sx, y1: sy, x2: nsx, y2: nsy })
          sx = nsx
          sy = nsy
        }
        boltBranches.push({ segments: subSegs, width: 1.0 })
      }
      cx = nx
      cy = ny
    }
    boltBranches.unshift({ segments: mainSegs, width: 2.2 })
    boltAlpha = 1.0
  }

  function spawnShootingStar() {
    shootingStars.push({
      x: Math.random() * (width * 0.72),
      y: Math.random() * (height * 0.35),
      vx: 5.5 + Math.random() * 3,
      vy: 2.8 + Math.random() * 1.8,
      life: 1.0,
    })
  }

  function drawCloud(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    scale: number,
    alpha: number,
    dark: boolean,
  ) {
    ctx.save()
    ctx.translate(x, y)
    ctx.scale(scale, scale)
    ctx.fillStyle = dark ? `rgba(15, 23, 42, ${alpha})` : `rgba(255, 255, 255, ${alpha})`
    ctx.beginPath()
    ctx.arc(0, 0, 26, 0, Math.PI * 2)
    ctx.arc(22, -6, 32, 0, Math.PI * 2)
    ctx.arc(48, 0, 24, 0, Math.PI * 2)
    ctx.arc(-18, 5, 18, 0, Math.PI * 2)
    ctx.fill()
    ctx.restore()
  }

  function drawCrystal(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    r: number,
    angle: number,
    alpha: number,
  ) {
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(angle)
    ctx.strokeStyle = `rgba(255, 255, 255, ${alpha})`
    ctx.lineWidth = 1
    ctx.beginPath()
    for (let i = 0; i < 3; i++) {
      const a = (i * Math.PI) / 3
      const dx = Math.cos(a) * r
      const dy = Math.sin(a) * r
      ctx.moveTo(-dx, -dy)
      ctx.lineTo(dx, dy)
    }
    ctx.stroke()
    ctx.restore()
  }

  function tick(dtScale = 1) {
    const canvas = canvasRef.value
    const ctx = canvas?.getContext('2d')
    if (!ctx) return
    const w = width
    const h = height
    time += 0.016 * dtScale
    if (gustBoost > 0) gustBoost = Math.max(0, gustBoost - 0.015 * dtScale)
    ctx.clearRect(0, 0, w, h)

    switch (weatherType) {
      case 'sunny': {
        const sx = w * 0.84
        const sy = h * 0.18
        const maxDim = Math.max(w, h)
        ctx.save()
        ctx.translate(sx, sy)
        ctx.rotate(time * 0.06)
        const rayGrad = ctx.createRadialGradient(0, 0, 4, 0, 0, maxDim * 1.15)
        rayGrad.addColorStop(0, 'rgba(254, 249, 195, 0.28)')
        rayGrad.addColorStop(0.5, 'rgba(253, 224, 71, 0.09)')
        rayGrad.addColorStop(1, 'rgba(253, 224, 71, 0)')
        ctx.fillStyle = rayGrad
        for (let i = 0; i < 8; i++) {
          ctx.rotate(Math.PI / 4)
          ctx.beginPath()
          ctx.moveTo(0, 0)
          ctx.lineTo(maxDim * 1.2, -15)
          ctx.lineTo(maxDim * 1.2, 15)
          ctx.closePath()
          ctx.fill()
        }
        ctx.restore()

        const rad = maxDim * 0.72 + Math.sin(time * 2) * 8
        const sunSprite = getGlowSprite('sunHalo', 160, [
          [0, 'rgba(254, 249, 195, 0.65)'],
          [0.35, 'rgba(253, 224, 71, 0.24)'],
          [1, 'rgba(253, 224, 71, 0)'],
        ])
        ctx.drawImage(sunSprite, sx - rad, sy - rad, rad * 2, rad * 2)

        for (const p of particles) {
          p.x += p.vx * dtScale
          p.y += p.vy * dtScale
          applyPointerForce(p, 52, 0.45)
          if (p.y < -4) p.y = h + 4
          if (p.x < -4) p.x = w + 4
          if (p.x > w + 4) p.x = -4
          const a = 0.28 + Math.abs(Math.sin(time * 2 + p.phase)) * 0.52
          ctx.fillStyle = `rgba(254, 249, 195, ${a})`
          ctx.beginPath()
          ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2)
          ctx.fill()
        }
        break
      }
      case 'cloudy':
      case 'overcast': {
        const isDark = weatherType === 'overcast'
        if (!isDark) {
          const beam = ctx.createLinearGradient(w * 0.7, 0, w * 0.2, h)
          beam.addColorStop(0, 'rgba(254, 249, 195, 0.18)')
          beam.addColorStop(1, 'rgba(254, 249, 195, 0)')
          ctx.fillStyle = beam
          ctx.beginPath()
          ctx.moveTo(w * 0.55, 0)
          ctx.lineTo(w * 0.9, 0)
          ctx.lineTo(w * 0.45, h)
          ctx.lineTo(w * 0.05, h)
          ctx.closePath()
          ctx.fill()
        }
        for (const c of clouds) {
          c.x += c.speed * (1 + gustBoost * 2) * dtScale
          if (c.x - 85 > w) c.x = -95
          drawCloud(ctx, c.x, c.y, c.scale, c.alpha, false)
        }
        for (const p of particles) {
          p.x += p.vx * (1 + gustBoost * 2.2) * dtScale
          p.y += (p.vy + Math.sin(time * 0.9 + p.phase) * 0.08) * dtScale
          if (p.x - p.r > w) p.x = -p.r
          if (p.y < -p.r) p.y = h + p.r
          if (p.y > h + p.r) p.y = -p.r
          const a = p.alpha * (0.7 + 0.3 * Math.sin(time * 1.4 + p.phase))
          ctx.fillStyle = `rgba(255, 255, 255, ${a})`
          ctx.beginPath()
          ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2)
          ctx.fill()
        }
        break
      }
      case 'lightRain':
      case 'heavyRain':
      case 'thunderstorm': {
        for (const c of clouds) {
          c.x += c.speed
          if (c.x - 85 > w) c.x = -95
          drawCloud(ctx, c.x, c.y, c.scale, c.alpha, true)
        }
        if (sheetFlash > 0) {
          const sg = ctx.createRadialGradient(w * 0.5, h * 0.15, 4, w * 0.5, h * 0.15, w * 0.8)
          sg.addColorStop(0, `rgba(199, 210, 254, ${sheetFlash * 0.45})`)
          sg.addColorStop(1, 'rgba(199, 210, 254, 0)')
          ctx.fillStyle = sg
          ctx.fillRect(0, 0, w, h)
          sheetFlash -= 0.07
        }
        const windMul = 1 + gustBoost * 1.4
        ctx.lineCap = 'round'
        for (const p of particles) {
          p.x += p.vx * windMul * dtScale
          p.y += p.vy * dtScale
          if (p.y > h - 2) {
            if (ripples.length < 18 && Math.random() < 0.35) {
              ripples.push({ x: p.x, y: h - 3 - Math.random() * 4, rx: 1, alpha: 0.65 })
            }
            p.y = -p.len
            p.x = Math.random() * (w + 60)
          }
          ctx.strokeStyle = `rgba(224, 242, 254, ${p.alpha})`
          ctx.lineWidth = p.lw
          ctx.beginPath()
          ctx.moveTo(p.x, p.y)
          ctx.lineTo(p.x + p.vx * windMul * 1.2, p.y + p.len)
          ctx.stroke()
        }
        for (let i = ripples.length - 1; i >= 0; i--) {
          const rp = ripples[i]
          rp.rx += 0.45 * dtScale
          rp.alpha -= 0.045 * dtScale
          if (rp.alpha <= 0) {
            ripples.splice(i, 1)
            continue
          }
          ctx.strokeStyle = `rgba(186, 230, 253, ${rp.alpha})`
          ctx.lineWidth = 1
          ctx.beginPath()
          ctx.ellipse(rp.x, rp.y, rp.rx, rp.rx * 0.32, 0, 0, Math.PI * 2)
          ctx.stroke()
        }
        for (const d of glassDrops) {
          if (d.pause > 0) d.pause -= 0.016 * dtScale
          else {
            d.wobble += 0.1 * dtScale
            d.y += d.vy * (1 + gustBoost * 0.8) * dtScale
            d.x += Math.sin(d.wobble) * 0.16 * dtScale
            if (Math.random() < 0.012) d.pause = 0.25 + Math.random() * 0.65
          }
          d.trailY += (d.y - d.trailY) * 0.08
          if (d.y > h + 6) {
            d.y = -6
            d.trailY = -6
            d.x = Math.random() * w
            d.pause = Math.random() * 0.8
          }
          ctx.fillStyle = 'rgba(255, 255, 255, 0.32)'
          ctx.beginPath()
          ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2)
          ctx.fill()
        }
        if (boltAlpha > 0) {
          ctx.save()
          ctx.shadowColor = '#93c5fd'
          ctx.shadowBlur = 12
          for (const b of boltBranches) {
            ctx.strokeStyle = `rgba(254, 249, 195, ${boltAlpha})`
            ctx.lineWidth = b.width
            ctx.beginPath()
            b.segments.forEach((s, idx) => {
              if (idx === 0) ctx.moveTo(s.x1, s.y1)
              ctx.lineTo(s.x2, s.y2)
            })
            ctx.stroke()
          }
          ctx.restore()
          boltAlpha -= 0.075 * dtScale
        }
        break
      }
      case 'snow': {
        snowBank = Math.min(8, snowBank + 0.008 * dtScale)
        for (const p of particles) {
          p.phase += 0.025 * dtScale
          p.angle += p.spin * dtScale
          p.y += (p.vy + gustBoost * 1.2) * dtScale
          p.x += (Math.sin(p.phase) * p.sway + gustBoost * 1.5) * dtScale
          applyPointerForce(p, 56, 0.5)
          if (p.y > h + 4) {
            p.y = -4
            p.x = Math.random() * w
          }
          if (p.x > w + 4) p.x = -4
          if (p.x < -4) p.x = w + 4
          if (p.layer === 2) drawCrystal(ctx, p.x, p.y, p.r, p.angle, p.alpha)
          else {
            ctx.fillStyle = `rgba(255, 255, 255, ${p.alpha})`
            ctx.beginPath()
            ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2)
            ctx.fill()
          }
        }
        if (snowBank > 0.2) {
          const baseY = h - snowBank
          const sg = ctx.createLinearGradient(0, baseY - 4, 0, h)
          sg.addColorStop(0, 'rgba(255, 255, 255, 0.42)')
          sg.addColorStop(1, 'rgba(241, 245, 249, 0.78)')
          ctx.fillStyle = sg
          ctx.beginPath()
          ctx.moveTo(0, h)
          ctx.lineTo(0, baseY)
          const steps = 6
          for (let s = 1; s <= steps; s++) {
            const sx = (w / steps) * s
            const prevX = (w / steps) * (s - 1)
            const midX = (prevX + sx) * 0.5
            const wave = Math.sin(s * 1.7) * (snowBank * 0.35)
            ctx.quadraticCurveTo(midX, baseY - wave, sx, baseY + Math.cos(s * 1.3) * 1.2)
          }
          ctx.lineTo(w, h)
          ctx.closePath()
          ctx.fill()
        }
        break
      }
      case 'windy': {
        const boost = 1 + gustBoost * 1.8
        for (const p of particles) {
          if (p.kind === 'streak') {
            p.x += p.vx * boost * dtScale
            p.wave += 0.07 * dtScale
            if (p.x - p.len > w) {
              p.x = -p.len
              p.y = Math.random() * h
            }
            const g = ctx.createLinearGradient(p.x, p.y, p.x + p.len, p.y)
            g.addColorStop(0, 'rgba(255, 255, 255, 0)')
            g.addColorStop(0.7, `rgba(255, 255, 255, ${p.alpha})`)
            g.addColorStop(1, 'rgba(255, 255, 255, 0)')
            ctx.strokeStyle = g
            ctx.lineWidth = 1.4
            ctx.beginPath()
            ctx.moveTo(p.x, p.y)
            ctx.quadraticCurveTo(
              p.x + p.len * 0.5,
              p.y + Math.sin(p.wave) * p.amp,
              p.x + p.len,
              p.y,
            )
            ctx.stroke()
          } else {
            p.x += p.vx * boost * dtScale
            p.y += (p.vy + Math.sin(time * 4.5 + p.angle) * 1.1) * dtScale
            p.angle += p.vAngle * boost * dtScale
            applyPointerForce(p, 60, 0.7)
            if (p.x > w + 10) {
              p.x = -10
              p.y = Math.random() * h
            }
            ctx.save()
            ctx.translate(p.x, p.y)
            ctx.rotate(p.angle)
            ctx.fillStyle = p.color
            ctx.beginPath()
            ctx.ellipse(0, 0, p.size, p.size * 0.45, 0, 0, Math.PI * 2)
            ctx.fill()
            ctx.restore()
          }
        }
        break
      }
      case 'fog': {
        const fogSprite = getGlowSprite('fogBank', 128, [
          [0, 'rgba(248, 250, 252, 1)'],
          [1, 'rgba(248, 250, 252, 0)'],
        ])
        for (const p of particles) {
          if (p.kind === 'bank') {
            p.x += p.vx * dtScale
            if (p.x - p.r > w) p.x = -p.r
            if (p.x + p.r < 0) p.x = w + p.r
            ctx.save()
            ctx.globalAlpha = p.alpha
            ctx.drawImage(fogSprite, p.x - p.r, p.y - p.r, p.r * 2, p.r * 2)
            ctx.restore()
          } else {
            p.x += p.vx * dtScale
            p.y += p.vy * dtScale
            if (p.x < 0) p.x = w
            if (p.x > w) p.x = 0
            if (p.y < 0) p.y = h
            if (p.y > h) p.y = 0
            ctx.fillStyle = `rgba(255, 255, 255, ${p.alpha})`
            ctx.beginPath()
            ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2)
            ctx.fill()
          }
        }
        break
      }
      case 'clearNight': {
        const mx = w * 0.82
        const my = h * 0.2
        const mr = Math.max(w, h) * 0.65
        const moonSprite = getGlowSprite('moonHalo', 160, [
          [0, 'rgba(254, 249, 195, 0.26)'],
          [0.45, 'rgba(165, 180, 252, 0.1)'],
          [1, 'rgba(165, 180, 252, 0)'],
        ])
        ctx.drawImage(moonSprite, mx - mr, my - mr, mr * 2, mr * 2)
        for (const s of stars) {
          s.phase += s.speed
          const a = 0.25 + Math.abs(Math.sin(s.phase)) * 0.75
          ctx.fillStyle = `rgba(255, 255, 255, ${a})`
          ctx.beginPath()
          ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2)
          ctx.fill()
        }
        if (Math.random() < 0.008 && shootingStars.length < 2) spawnShootingStar()
        for (let i = shootingStars.length - 1; i >= 0; i--) {
          const ss = shootingStars[i]
          ss.x += ss.vx
          ss.y += ss.vy
          ss.life -= 0.032
          if (ss.life <= 0) {
            shootingStars.splice(i, 1)
            continue
          }
          const tg = ctx.createLinearGradient(ss.x, ss.y, ss.x - ss.vx * 5, ss.y - ss.vy * 5)
          tg.addColorStop(0, `rgba(255, 255, 255, ${ss.life})`)
          tg.addColorStop(1, 'rgba(255, 255, 255, 0)')
          ctx.strokeStyle = tg
          ctx.lineWidth = 1.6
          ctx.beginPath()
          ctx.moveTo(ss.x, ss.y)
          ctx.lineTo(ss.x - ss.vx * 5, ss.y - ss.vy * 5)
          ctx.stroke()
        }
        break
      }
    }
  }

  function frame(now: number) {
    if (document.hidden || reducedMotion) {
      rafId = null
      return
    }
    const elapsed = now - lastTime
    if (elapsed >= 15.5) {
      const dtScale = Math.min(2.5, elapsed / 16.667)
      lastTime = now
      if (weatherType === 'thunderstorm') {
        lightningTimer += 0.016 * dtScale
        if (lightningTimer > 2.6 && Math.random() < 0.03) {
          lightningTimer = 0
          if (inView) triggerLightning()
        }
      }
      if (inView) tick(dtScale)
    }
    rafId = requestAnimationFrame(frame)
  }

  function start(initialWeather: WeatherSceneType) {
    weatherType = initialWeather
    inView = true
    resize()
    initScene()
    tick(1)
    if (!reducedMotion && !rafId) {
      lastTime = performance.now()
      rafId = requestAnimationFrame(frame)
    }
  }

  function setWeather(next: WeatherSceneType) {
    if (next === weatherType && particles.length + clouds.length + stars.length > 0) return
    weatherType = next
    boltAlpha = 0
    sheetFlash = 0
    snowBank = 0
    gustBoost = 0
    initScene()
    tick(1)
  }

  function setPointer(x: number, y: number, active: boolean) {
    pointer.x = x
    pointer.y = y
    pointer.active = active
  }

  function triggerBurst() {
    gustBoost = 1.0
    if (
      weatherType === 'thunderstorm' ||
      weatherType === 'heavyRain' ||
      weatherType === 'lightRain'
    ) {
      triggerLightning()
    } else if (weatherType === 'clearNight') {
      spawnShootingStar()
    }
  }

  let ro: ResizeObserver | undefined
  let io: IntersectionObserver | undefined
  const onVisibility = () => {
    if (!document.hidden && !rafId && !reducedMotion) {
      lastTime = performance.now()
      rafId = requestAnimationFrame(frame)
    }
  }

  function observe() {
    const shell = shellRef.value
    if (!shell) return
    if (typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(() => resize())
      ro.observe(shell)
    }
    if (typeof IntersectionObserver !== 'undefined') {
      io = new IntersectionObserver(
        (entries) => {
          if (entries[0]) inView = entries[0].isIntersecting
        },
        { threshold: 0.01 },
      )
      io.observe(shell)
    }
    document.addEventListener('visibilitychange', onVisibility)
  }

  function stop() {
    if (rafId !== null) {
      cancelAnimationFrame(rafId)
      rafId = null
    }
  }

  onScopeDispose(() => {
    stop()
    ro?.disconnect()
    io?.disconnect()
    document.removeEventListener('visibilitychange', onVisibility)
  })

  return {
    isLightningFlash,
    isShaking,
    start,
    stop,
    observe,
    setWeather,
    setPointer,
    triggerBurst,
  }
}

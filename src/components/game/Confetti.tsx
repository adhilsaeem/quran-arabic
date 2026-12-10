import { useEffect, useRef } from 'react'

/** A one-off confetti burst on a full-screen canvas. Skipped for people who prefer reduced motion. */
export default function Confetti() {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const c = ref.current!, g = c.getContext('2d')!
    const dpr = devicePixelRatio || 1
    c.width = innerWidth * dpr; c.height = innerHeight * dpr; g.scale(dpr, dpr)
    const colors = ['#0f766e', '#f59e0b', '#ef4444', '#3b82f6', '#a855f7', '#22c55e']
    const ps = Array.from({ length: 140 }, () => ({
      x: innerWidth / 2 + (Math.random() - 0.5) * 80, y: innerHeight * 0.35,
      vx: (Math.random() - 0.5) * 14, vy: -Math.random() * 14 - 4, r: Math.random() * Math.PI, vr: (Math.random() - 0.5) * 0.3,
      w: 6 + Math.random() * 6, h: 8 + Math.random() * 8, c: colors[Math.floor(Math.random() * colors.length)],
    }))
    let raf = 0, t = 0
    const tick = () => {
      g.clearRect(0, 0, innerWidth, innerHeight)
      for (const p of ps) {
        p.vy += 0.35; p.vx *= 0.99; p.x += p.vx; p.y += p.vy; p.r += p.vr
        g.save(); g.translate(p.x, p.y); g.rotate(p.r); g.fillStyle = p.c; g.fillRect(-p.w / 2, -p.h / 2, p.w, p.h); g.restore()
      }
      if (++t < 180) raf = requestAnimationFrame(tick)
      else g.clearRect(0, 0, innerWidth, innerHeight)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [])
  return <canvas ref={ref} className="confetti" aria-hidden />
}

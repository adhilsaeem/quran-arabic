import { useEffect, useRef } from 'react'

/** A one-off confetti burst on a full-screen canvas. Skipped for people who prefer reduced motion. */
export default function Confetti() {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const c = ref.current!, g = c.getContext('2d')!
    const dpr = devicePixelRatio || 1
    c.width = innerWidth * dpr; c.height = innerHeight * dpr; g.scale(dpr, dpr)
    // calm: a light drift of gold and emerald flecks from the top, fading out
    const colors = ['#C9A24E', '#E2C98A', '#0E5C4E', '#2F8A72', '#F1E2B6']
    const N = 70, LIFE = 200
    const ps = Array.from({ length: N }, () => ({
      x: Math.random() * innerWidth, y: -20 - Math.random() * innerHeight * 0.3,
      vy: 1 + Math.random() * 1.6, sway: Math.random() * Math.PI * 2, r: Math.random() * Math.PI, vr: (Math.random() - 0.5) * 0.06,
      w: 4 + Math.random() * 5, h: 6 + Math.random() * 6, c: colors[Math.floor(Math.random() * colors.length)],
    }))
    let raf = 0, t = 0
    const tick = () => {
      g.clearRect(0, 0, innerWidth, innerHeight)
      g.globalAlpha = Math.min(1, (LIFE - t) / 60)
      for (const p of ps) {
        p.sway += 0.04; p.y += p.vy; p.x += Math.sin(p.sway) * 0.8; p.r += p.vr
        g.save(); g.translate(p.x, p.y); g.rotate(p.r); g.fillStyle = p.c; g.fillRect(-p.w / 2, -p.h / 2, p.w, p.h); g.restore()
      }
      if (++t < LIFE) raf = requestAnimationFrame(tick)
      else g.clearRect(0, 0, innerWidth, innerHeight)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [])
  return <canvas ref={ref} className="confetti" aria-hidden />
}

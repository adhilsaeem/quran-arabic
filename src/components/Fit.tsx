import { useEffect, useRef, useState, type ReactNode, type RefObject } from 'react'

/** The part of a feed card that gives way when the card is taller than the screen: it scrolls inside the card (the rest
 *  stays in view), with a fade at the edge where there is more. Where there is room it is an ordinary box. */
export default function Fit({ children, className = '', box }: { children: ReactNode; className?: string; box?: RefObject<HTMLDivElement | null> }) {
  const own = useRef<HTMLDivElement>(null), ref = box ?? own, [more, setMore] = useState('')
  const look = () => { const e = ref.current; if (e) setMore((e.scrollTop > 4 ? ' up' : '') + (e.scrollHeight - e.clientHeight - e.scrollTop > 4 ? ' down' : '')) }
  const now = useRef(look); now.current = look
  useEffect(() => {
    const e = ref.current; if (!e || typeof ResizeObserver === 'undefined') return
    const o = new ResizeObserver(() => now.current()); o.observe(e); for (const c of e.children) o.observe(c)
    return () => o.disconnect()
  }, [ref])
  return <div className={`fit${more} ${className}`} ref={ref} onScroll={look}>{children}</div>
}

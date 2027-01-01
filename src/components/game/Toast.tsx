import { useSyncExternalStore } from 'react'
import { Icon, type IconName } from '../Icon'
import { t as tr } from '../../lib/i18n'

export interface ToastMsg { id: number; icon: IconName; title: string; body?: string; action?: { label: string; run: () => void } }
let toasts: ToastMsg[] = []
let n = 0
const subs = new Set<() => void>()
const emit = () => { toasts = [...toasts]; subs.forEach(f => f()) }

export function toast(t: Omit<ToastMsg, 'id'>, ms = 4000) {
  const id = ++n
  toasts.push({ ...t, id }); emit()
  if (ms) setTimeout(() => dismiss(id), ms)
}
export const dismiss = (id: number) => { toasts = toasts.filter(t => t.id !== id); emit() }

export default function Toasts() {
  const list = useSyncExternalStore(f => (subs.add(f), () => subs.delete(f)), () => toasts)
  return (
    <div className="toasts" aria-live="polite">
      {list.map(t => (
        <div key={t.id} className="toast" role="status">
          <span className="toast-icon"><Icon name={t.icon} /></span>
          <div><strong>{t.title}</strong>{t.body && <div className="small">{t.body}</div>}</div>
          {t.action && <button className="btn primary small-btn" onClick={() => { t.action!.run(); dismiss(t.id) }}>{t.action.label}</button>}
          <button className="icon-btn" aria-label={tr('Dismiss')} onClick={() => dismiss(t.id)}><Icon name="close" /></button>
        </div>
      ))}
    </div>
  )
}

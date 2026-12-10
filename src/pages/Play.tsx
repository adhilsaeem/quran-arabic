import { Navigate, useNavigate } from 'react-router-dom'
import Feed from '../components/Feed'
import { useData } from '../lib/DataContext'
import { useStore } from '../lib/store'

/** /play: the learning feed. */
export default function Play() {
  const d = useData()
  const s = useStore()
  const nav = useNavigate()
  if (!s.onboarded) return <Navigate to="/welcome" replace />
  return <Feed d={d} onClose={() => nav('/', { replace: true })} />
}

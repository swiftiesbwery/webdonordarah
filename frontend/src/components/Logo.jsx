import { Link } from 'react-router'
import Icon from './Icon.jsx'

export default function Logo({ to = '/' }) {
  return (
    <Link to={to} className="flex items-center gap-3">
      <span className="grid size-11 place-items-center rounded-xl bg-linear-to-br from-darah-500 to-darah-700 text-white shadow-[0_6px_14px_-4px_rgba(184,31,51,0.55)]">
        <Icon name="droplet" className="size-5" strokeWidth={2.2} />
      </span>
      <span className="font-display text-xl font-bold tracking-tight">DarahKita</span>
    </Link>
  )
}

import { NavLink } from 'react-router-dom'

const tabs = [
  { to: '/', label: 'Collection', end: true },
  { to: '/new', label: 'Add', end: false },
  { to: '/settings', label: 'Settings', end: false },
]

export default function TabBar() {
  return (
    <nav className="tab-bar" aria-label="Main">
      {tabs.map((tab) => (
        <NavLink key={tab.to} to={tab.to} end={tab.end}>
          {tab.label}
        </NavLink>
      ))}
    </nav>
  )
}

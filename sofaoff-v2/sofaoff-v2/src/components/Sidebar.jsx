import { supabase } from '../lib/supabase'

const COLORS = ['#4F46E5','#7C3AED','#DB2777','#059669','#0891B2','#D97706','#DC2626']
export const gc = id => COLORS[Math.abs(id?.charCodeAt(0) ?? 0) % COLORS.length]
export const gi = name => (name || '').split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase()

export default function Sidebar({ profile, view, setView }) {
  const nav = [
    { id: 'my', label: 'My leave', icon: '🏠' },
    { id: 'calendar', label: 'Team calendar', icon: '📅' },
    ...(profile.role === 'manager' ? [{ id: 'admin', label: 'Requests', icon: '✅' }] : []),
  ]

  return (
    <aside style={{ width: 220, background: '#1B2A44', display: 'flex', flexDirection: 'column', flexShrink: 0 }}>
      <div style={{ padding: '22px 18px 18px', borderBottom: '1px solid rgba(255,255,255,0.07)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
          <span style={{ fontSize: 20 }}>🛋️</span>
          <span style={{ color: '#fff', fontWeight: 700, fontSize: 15 }}>SofaOff</span>
        </div>
      </div>

      <nav style={{ flex: 1, padding: '16px 10px' }}>
        {nav.map(n => (
          <button
            key={n.id}
            onClick={() => setView(n.id)}
            style={{
              display: 'flex', alignItems: 'center', gap: 9, width: '100%',
              padding: '9px 12px', borderRadius: 7, border: 'none', cursor: 'pointer',
              fontSize: 13, textAlign: 'left', marginBottom: 2,
              background: view === n.id ? 'rgba(249,115,22,0.15)' : 'transparent',
              color: view === n.id ? '#F97316' : 'rgba(255,255,255,0.45)',
              fontWeight: view === n.id ? 700 : 400,
            }}
          >
            <span>{n.icon}</span>{n.label}
          </button>
        ))}
      </nav>

      <div style={{ padding: '16px 14px', borderTop: '1px solid rgba(255,255,255,0.07)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 9, marginBottom: 12 }}>
          <div style={{
            width: 32, height: 32, borderRadius: '50%', background: gc(profile.id),
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: 12, fontWeight: 700, color: '#fff', flexShrink: 0,
          }}>
            {gi(profile.name)}
          </div>
          <div style={{ minWidth: 0 }}>
            <div style={{ color: '#fff', fontSize: 12, fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{profile.name}</div>
            <div style={{ color: 'rgba(255,255,255,0.35)', fontSize: 11 }}>{profile.role === 'manager' ? 'Manager' : 'Team member'}</div>
          </div>
        </div>
        <button
          onClick={() => supabase.auth.signOut()}
          style={{ width: '100%', padding: '7px', background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: 6, color: 'rgba(255,255,255,0.4)', fontSize: 11, cursor: 'pointer' }}
        >
          Sign out
        </button>
      </div>
    </aside>
  )
}

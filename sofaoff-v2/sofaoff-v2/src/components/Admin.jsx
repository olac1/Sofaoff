import { useState } from 'react'
import { gc, gi } from './Sidebar'

const LEAVE_CONFIG = {
  annual:         { label: 'Annual leave',    icon: '🌴', color: '#4F46E5', bg: '#EEF2FF' },
  public_holiday: { label: 'Public holidays', icon: '🎉', color: '#059669', bg: '#ECFDF5' },
  sick:           { label: 'Sick leave',      icon: '🤒', color: '#DC2626', bg: '#FEF2F2' },
  birthday:       { label: 'Birthday leave',  icon: '🎂', color: '#D97706', bg: '#FFFBEB' },
}

function fmt(d) {
  if (!d) return ''
  return new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
}

function LeaveTag({ type }) {
  const c = LEAVE_CONFIG[type]
  if (!c) return null
  return <span style={{ fontSize: 11, padding: '2px 7px', borderRadius: 4, background: c.bg, color: c.color, fontWeight: 600 }}>{c.icon} {c.label}</span>
}

function StatusBadge({ status }) {
  const map = {
    pending:  { bg: '#FEF3C7', color: '#92400E', label: '⏳ Pending' },
    approved: { bg: '#DCFCE7', color: '#166534', label: '✅ Approved' },
    rejected: { bg: '#FEF2F2', color: '#DC2626', label: '❌ Rejected' },
  }
  const s = map[status] || map.pending
  return <span style={{ fontSize: 11, padding: '3px 10px', borderRadius: 99, background: s.bg, color: s.color, fontWeight: 600, whiteSpace: 'nowrap' }}>{s.label}</span>
}

export default function Admin({ requests, profiles, getBalance, onReview }) {
  const [tab, setTab] = useState('pending')
  const [reviewing, setReviewing] = useState(null)

  const pending = requests.filter(r => r.status === 'pending')
  const all = [...requests].sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
  const shown = tab === 'pending' ? pending : all

  async function handleReview(id, status) {
    setReviewing(id + status)
    try { await onReview(id, status) }
    catch {}
    finally { setReviewing(null) }
  }

  function getProfile(userId) {
    return profiles.find(p => p.id === userId) || {}
  }

  const card = { background: '#fff', borderRadius: 14, border: '1px solid #F1F5F9', boxShadow: '0 1px 4px rgba(0,0,0,0.05)' }

  return (
    <div>
      <div style={{ marginBottom: 24 }}>
        <h1 style={{ fontSize: 22, fontWeight: 700, color: '#1E293B', margin: '0 0 4px' }}>Leave requests</h1>
        <p style={{ fontSize: 13, color: '#64748B', margin: 0 }}>
          {pending.length} pending request{pending.length !== 1 ? 's' : ''} need{pending.length === 1 ? 's' : ''} your review
        </p>
      </div>

      {/* Team balance overview */}
      <div style={{ ...card, padding: 20, marginBottom: 22 }}>
        <div style={{ fontSize: 14, fontWeight: 600, color: '#1E293B', marginBottom: 14 }}>Team balances — {new Date().getFullYear()}</div>
        <div style={{ display: 'grid', gap: 10 }}>
          {profiles.filter(p => p.role !== 'manager').map(p => (
            <div key={p.id} style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <div style={{ width: 30, height: 30, borderRadius: '50%', background: gc(p.id), display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 11, fontWeight: 700, color: '#fff', flexShrink: 0 }}>
                {gi(p.name)}
              </div>
              <div style={{ flex: 1, fontSize: 13, color: '#374151', fontWeight: 500 }}>{p.name}</div>
              <div style={{ display: 'flex', gap: 6 }}>
                {Object.entries(LEAVE_CONFIG).map(([type, cfg]) => {
                  const b = getBalance(p.id, type)
                  return (
                    <span key={type} title={cfg.label} style={{ fontSize: 11, padding: '3px 7px', borderRadius: 5, background: '#F8FAFC', color: '#374151' }}>
                      {cfg.icon} {b.remaining}d
                    </span>
                  )
                })}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Tabs */}
      <div style={{ display: 'flex', gap: 6, marginBottom: 14 }}>
        {[['pending', `Pending (${pending.length})`], ['all', 'All requests']].map(([id, label]) => (
          <button key={id} onClick={() => setTab(id)} style={{
            padding: '8px 16px', borderRadius: 8, border: 'none', cursor: 'pointer', fontSize: 12, fontWeight: 600,
            background: tab === id ? '#F97316' : '#F1F5F9', color: tab === id ? '#fff' : '#64748B',
          }}>
            {label}
          </button>
        ))}
      </div>

      <div style={card}>
        {shown.length === 0 ? (
          <div style={{ padding: 40, textAlign: 'center', color: '#94A3B8', fontSize: 13 }}>
            {tab === 'pending' ? '🎉 All caught up — no pending requests!' : 'No requests yet.'}
          </div>
        ) : (
          shown.map((req, i) => {
            const person = getProfile(req.user_id)
            return (
              <div key={req.id} style={{ padding: '16px 20px', borderBottom: i < shown.length - 1 ? '1px solid #F8FAFC' : 'none', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12 }}>
                <div style={{ display: 'flex', gap: 11, flex: 1, minWidth: 0 }}>
                  <div style={{ width: 36, height: 36, borderRadius: '50%', background: gc(person.id), display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 12, fontWeight: 700, color: '#fff', flexShrink: 0, marginTop: 2 }}>
                    {gi(person.name)}
                  </div>
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontWeight: 600, color: '#1E293B', fontSize: 14, marginBottom: 4 }}>{person.name}</div>
                    <div style={{ display: 'flex', gap: 7, alignItems: 'center', flexWrap: 'wrap', marginBottom: 4 }}>
                      <LeaveTag type={req.leave_type} />
                      <span style={{ fontSize: 12, color: '#64748B' }}>{fmt(req.start_date)} → {fmt(req.end_date)} · {req.days} day{req.days !== 1 ? 's' : ''}</span>
                    </div>
                    {req.reason && <div style={{ fontSize: 12, color: '#94A3B8', fontStyle: 'italic' }}>"{req.reason}"</div>}
                    <div style={{ fontSize: 11, color: '#CBD5E1', marginTop: 4 }}>Submitted {fmt(req.created_at)}</div>
                  </div>
                </div>
                <div style={{ display: 'flex', gap: 7, alignItems: 'center', flexShrink: 0, paddingTop: 2 }}>
                  {req.status === 'pending' ? (
                    <>
                      <button
                        onClick={() => handleReview(req.id, 'approved')}
                        disabled={reviewing !== null}
                        style={{ padding: '7px 14px', background: '#DCFCE7', color: '#166534', border: '1px solid #86EFAC', borderRadius: 7, fontSize: 12, fontWeight: 600, cursor: 'pointer' }}
                      >
                        {reviewing === req.id + 'approved' ? '…' : 'Approve'}
                      </button>
                      <button
                        onClick={() => handleReview(req.id, 'rejected')}
                        disabled={reviewing !== null}
                        style={{ padding: '7px 14px', background: '#FEF2F2', color: '#DC2626', border: '1px solid #FCA5A5', borderRadius: 7, fontSize: 12, fontWeight: 600, cursor: 'pointer' }}
                      >
                        {reviewing === req.id + 'rejected' ? '…' : 'Reject'}
                      </button>
                    </>
                  ) : (
                    <StatusBadge status={req.status} />
                  )}
                </div>
              </div>
            )
          })
        )}
      </div>
    </div>
  )
}

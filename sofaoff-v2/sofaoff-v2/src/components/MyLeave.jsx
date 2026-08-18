import { useState } from 'react'

const LEAVE_CONFIG = {
  annual:         { label: 'Annual leave',         icon: '🌴', color: '#4F46E5', bg: '#EEF2FF' },
  public_holiday: { label: 'Public holidays',      icon: '🎉', color: '#059669', bg: '#ECFDF5' },
  sick:           { label: 'Sick leave',            icon: '🤒', color: '#DC2626', bg: '#FEF2F2' },
  birthday:       { label: 'Birthday leave',        icon: '🎂', color: '#D97706', bg: '#FFFBEB' },
}

function countDays(start, end) {
  if (!start || !end) return 0
  return Math.max(0, Math.round((new Date(end) - new Date(start)) / 86400000) + 1)
}

function fmt(d) {
  if (!d) return ''
  return new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
}

function LeaveTag({ type }) {
  const c = LEAVE_CONFIG[type]
  return (
    <span style={{ fontSize: 11, padding: '2px 7px', borderRadius: 4, background: c.bg, color: c.color, fontWeight: 600 }}>
      {c.label}
    </span>
  )
}

function StatusBadge({ status }) {
  const map = {
    pending:  { bg: '#FEF3C7', color: '#92400E', label: '⏳ Pending' },
    approved: { bg: '#DCFCE7', color: '#166534', label: '✅ Approved' },
    rejected: { bg: '#FEF2F2', color: '#DC2626', label: '❌ Rejected' },
  }
  const s = map[status] || map.pending
  return (
    <span style={{ fontSize: 11, padding: '3px 10px', borderRadius: 99, background: s.bg, color: s.color, fontWeight: 600, whiteSpace: 'nowrap' }}>
      {s.label}
    </span>
  )
}

export default function MyLeave({ profile, requests, getBalance, onSubmit }) {
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState({ type: 'annual', start: '', end: '', reason: '' })
  const [busy, setBusy] = useState(false)
  const [ok, setOk] = useState(false)
  const [err, setErr] = useState('')
  const days = countDays(form.start, form.end)
  const bal = getBalance(form.type)
  const upd = patch => setForm(f => ({ ...f, ...patch }))

  async function submit() {
    if (!form.start || !form.end || days < 1) { setErr('Please select valid dates.'); return }
    if (days > bal.remaining) { setErr(`Only ${bal.remaining} days remaining for this leave type.`); return }
    setErr('')
    setBusy(true)
    try {
      await onSubmit({ type: form.type, startDate: form.start, endDate: form.end, reason: form.reason, days })
      setOk(true)
      setShowForm(false)
      setForm({ type: 'annual', start: '', end: '', reason: '' })
      setTimeout(() => setOk(false), 6000)
    } catch (e) {
      setErr('Something went wrong. Please try again.')
    } finally {
      setBusy(false)
    }
  }

  const card = { background: '#fff', borderRadius: 14, border: '1px solid #F1F5F9', boxShadow: '0 1px 4px rgba(0,0,0,0.05)' }

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
        <div>
          <h1 style={{ fontSize: 22, fontWeight: 700, color: '#1E293B', margin: 0 }}>My leave</h1>
          <p style={{ color: '#64748B', margin: '4px 0 0', fontSize: 13 }}>{new Date().getFullYear()} leave year</p>
        </div>
        <button
          onClick={() => setShowForm(v => !v)}
          style={{ padding: '10px 20px', background: '#F97316', color: '#fff', border: 'none', borderRadius: 8, fontWeight: 600, cursor: 'pointer', fontSize: 13 }}
        >
          + Request leave
        </button>
      </div>

      {ok && (
        <div style={{ background: '#DCFCE7', border: '1px solid #86EFAC', borderRadius: 10, padding: '12px 16px', marginBottom: 18, fontSize: 13, color: '#166534', fontWeight: 500 }}>
          ✅ Request submitted — Ola will review it shortly and you'll get an email update.
        </div>
      )}

      {/* Balance cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 14, marginBottom: 24 }}>
        {Object.entries(LEAVE_CONFIG).map(([type, cfg]) => {
          const b = getBalance(type)
          const pct = b.total > 0 ? Math.round((b.remaining / b.total) * 100) : 0
          return (
            <div key={type} style={{ ...card, padding: 20 }}>
              <div style={{ fontSize: 24, marginBottom: 10 }}>{cfg.icon}</div>
              <div style={{ fontSize: 12, color: '#64748B', marginBottom: 4 }}>{cfg.label}</div>
              <div style={{ display: 'flex', alignItems: 'baseline', gap: 5, marginBottom: 10 }}>
                <span style={{ fontSize: 32, fontWeight: 700, color: '#1E293B' }}>{b.remaining}</span>
                <span style={{ fontSize: 12, color: '#94A3B8' }}>/ {b.total} days</span>
              </div>
              <div style={{ height: 5, background: '#F1F5F9', borderRadius: 99 }}>
                <div style={{ height: '100%', background: b.remaining > 0 ? cfg.color : '#EF4444', width: `${pct}%`, borderRadius: 99, transition: 'width 0.4s' }} />
              </div>
            </div>
          )
        })}
      </div>

      {/* Request form */}
      {showForm && (
        <div style={{ ...card, padding: 24, marginBottom: 24 }}>
          <h3 style={{ margin: '0 0 18px', fontSize: 15, fontWeight: 600, color: '#1E293B' }}>New leave request</h3>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14, marginBottom: 14 }}>
            <div>
              <label style={{ fontSize: 12, fontWeight: 600, color: '#374151', display: 'block', marginBottom: 5 }}>Leave type</label>
              <select value={form.type} onChange={e => upd({ type: e.target.value })} style={{ marginBottom: 0 }}>
                {Object.entries(LEAVE_CONFIG).map(([k, v]) => (
                  <option key={k} value={k}>{v.icon} {v.label}</option>
                ))}
              </select>
            </div>
            <div style={{ display: 'flex', alignItems: 'flex-end' }}>
              <div style={{ fontSize: 13, color: '#374151', padding: '9px 12px', background: '#FFFBEB', border: '1.5px solid #FDE68A', borderRadius: 8, width: '100%' }}>
                <span style={{ fontWeight: 700, color: LEAVE_CONFIG[form.type].color }}>{bal.remaining}</span>
                <span style={{ color: '#92400E' }}> days remaining</span>
              </div>
            </div>
            <div>
              <label style={{ fontSize: 12, fontWeight: 600, color: '#374151', display: 'block', marginBottom: 5 }}>Start date</label>
              <input type="date" value={form.start} onChange={e => upd({ start: e.target.value })} style={{ marginBottom: 0 }} />
            </div>
            <div>
              <label style={{ fontSize: 12, fontWeight: 600, color: '#374151', display: 'block', marginBottom: 5 }}>End date</label>
              <input type="date" value={form.end} min={form.start} onChange={e => upd({ end: e.target.value })} style={{ marginBottom: 0 }} />
            </div>
          </div>
          {days > 0 && !err && (
            <div style={{ fontSize: 12, color: '#1D4ED8', background: '#EFF6FF', border: '1px solid #BFDBFE', borderRadius: 7, padding: '9px 12px', marginBottom: 14 }}>
              📅 {days} calendar day{days !== 1 ? 's' : ''} selected
            </div>
          )}
          {err && <div style={{ fontSize: 12, color: '#DC2626', marginBottom: 12 }}>{err}</div>}
          <div style={{ marginBottom: 16 }}>
            <label style={{ fontSize: 12, fontWeight: 600, color: '#374151', display: 'block', marginBottom: 5 }}>Reason <span style={{ fontWeight: 400, color: '#94A3B8' }}>(optional)</span></label>
            <textarea value={form.reason} onChange={e => upd({ reason: e.target.value })} placeholder="Add a note for your manager…" rows={2} style={{ marginBottom: 0 }} />
          </div>
          <div style={{ display: 'flex', gap: 10 }}>
            <button onClick={submit} disabled={busy} style={{ padding: '10px 20px', background: '#F97316', color: '#fff', border: 'none', borderRadius: 8, fontWeight: 600, cursor: 'pointer', fontSize: 13 }}>
              {busy ? 'Submitting…' : 'Submit request'}
            </button>
            <button onClick={() => { setShowForm(false); setErr('') }} style={{ padding: '10px 16px', background: '#F8FAFC', color: '#64748B', border: '1px solid #E2E8F0', borderRadius: 8, cursor: 'pointer', fontSize: 13 }}>
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* My requests */}
      <div style={card}>
        <div style={{ padding: '16px 20px', borderBottom: '1px solid #F1F5F9', fontSize: 14, fontWeight: 600, color: '#1E293B' }}>My requests</div>
        {requests.length === 0 ? (
          <div style={{ padding: 40, textAlign: 'center', color: '#94A3B8', fontSize: 13 }}>
            No requests yet — use the button above to submit your first one.
          </div>
        ) : (
          requests.map((req, i) => (
            <div key={req.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '14px 20px', borderBottom: i < requests.length - 1 ? '1px solid #F8FAFC' : 'none', gap: 12 }}>
              <div>
                <div style={{ marginBottom: 5 }}><LeaveTag type={req.leave_type} /></div>
                <div style={{ fontSize: 13, color: '#374151' }}>
                  {fmt(req.start_date)} → {fmt(req.end_date)}
                  <span style={{ color: '#94A3B8', marginLeft: 6 }}>({req.days}d)</span>
                </div>
                {req.reason && <div style={{ fontSize: 12, color: '#94A3B8', marginTop: 2 }}>{req.reason}</div>}
              </div>
              <StatusBadge status={req.status} />
            </div>
          ))
        )}
      </div>
    </div>
  )
}

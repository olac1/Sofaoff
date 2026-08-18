import { useState } from 'react'
import { supabase } from '../lib/supabase'

export default function Login() {
  const [email, setEmail] = useState('')
  const [sent, setSent] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  async function handleSubmit(e) {
    e.preventDefault()
    if (!email.trim()) { setError('Please enter your email.'); return }
    setLoading(true)
    setError('')
    const { error } = await supabase.auth.signInWithOtp({
      email: email.trim(),
      options: { emailRedirectTo: window.location.origin },
    })
    setLoading(false)
    if (error) { setError(error.message); return }
    setSent(true)
  }

  const card = {
    background: '#fff', borderRadius: 16, padding: 40, width: 360,
    boxShadow: '0 4px 24px rgba(0,0,0,0.08)', border: '1px solid #F1F5F9',
  }

  return (
    <div style={{ display: 'flex', height: '100vh', alignItems: 'center', justifyContent: 'center', background: '#F1F5F9' }}>
      <div style={card}>
        <div style={{ textAlign: 'center', marginBottom: 32 }}>
          <div style={{ fontSize: 44, marginBottom: 12 }}>🛋️</div>
          <h1 style={{ fontSize: 22, fontWeight: 700, color: '#1E293B', margin: 0 }}>SofaOff</h1>
          <p style={{ margin: '6px 0 0', fontSize: 13, color: '#64748B' }}>Leave management — FMP</p>
        </div>

        {sent ? (
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontSize: 36, marginBottom: 12 }}>📬</div>
            <p style={{ fontWeight: 600, color: '#1E293B', marginBottom: 6 }}>Check your inbox</p>
            <p style={{ fontSize: 13, color: '#64748B', lineHeight: 1.6 }}>
              We sent a sign-in link to<br />
              <strong style={{ color: '#1E293B' }}>{email}</strong>.<br />
              Click the link to sign in.
            </p>
            <button
              onClick={() => setSent(false)}
              style={{ marginTop: 20, background: 'none', border: 'none', color: '#F97316', cursor: 'pointer', fontSize: 13, fontWeight: 600 }}
            >
              Use a different email
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit}>
            <label style={{ fontSize: 12, fontWeight: 600, color: '#374151', display: 'block', marginBottom: 6 }}>
              Work email
            </label>
            <input
              type="email"
              value={email}
              onChange={e => { setEmail(e.target.value); setError('') }}
              placeholder="you@furnituremarketingpros.com"
              style={{ marginBottom: error ? 6 : 14 }}
              autoFocus
            />
            {error && <p style={{ fontSize: 12, color: '#EF4444', marginBottom: 12 }}>{error}</p>}
            <button
              type="submit"
              disabled={loading}
              style={{
                width: '100%', padding: '11px', background: loading ? '#CBD5E1' : '#F97316',
                color: '#fff', border: 'none', borderRadius: 8, fontWeight: 600,
                cursor: loading ? 'default' : 'pointer', fontSize: 14,
              }}
            >
              {loading ? 'Sending…' : 'Send sign-in link'}
            </button>
            <p style={{ fontSize: 11, color: '#94A3B8', textAlign: 'center', marginTop: 14 }}>
              No password needed — we'll email you a link.
            </p>
          </form>
        )}
      </div>
    </div>
  )
}

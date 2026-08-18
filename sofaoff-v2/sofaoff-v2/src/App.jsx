import { useState, useEffect, useCallback } from 'react'
import { supabase } from './lib/supabase'
import Login from './components/Login'
import Sidebar from './components/Sidebar'
import MyLeave from './components/MyLeave'
import Calendar from './components/Calendar'
import Admin from './components/Admin'

const YEAR = new Date().getFullYear()

export default function App() {
  const [session, setSession] = useState(null)
  const [profile, setProfile] = useState(null)
  const [profiles, setProfiles] = useState([])
  const [requests, setRequests] = useState([])
  const [balances, setBalances] = useState([])
  const [view, setView] = useState('my')
  const [loading, setLoading] = useState(true)

  const loadData = useCallback(async (userId) => {
    try {
      const [{ data: profs }, { data: reqs }, { data: bals }] = await Promise.all([
        supabase.from('profiles').select('*'),
        supabase.from('leave_requests').select('*').order('created_at', { ascending: false }),
        supabase.from('leave_balances').select('*').eq('year', YEAR),
      ])
      setProfiles(profs || [])
      setRequests(reqs || [])
      setBalances(bals || [])
      const me = (profs || []).find(p => p.id === userId)
      setProfile(me || null)
    } catch (err) {
      console.error('Load error:', err)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session)
      if (session) {
        supabase.rpc('init_leave_balances', { p_user_id: session.user.id, p_year: YEAR })
          .then(() => loadData(session.user.id))
      } else {
        setLoading(false)
      }
    })

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session)
      if (session) {
        supabase.rpc('init_leave_balances', { p_user_id: session.user.id, p_year: YEAR })
          .then(() => loadData(session.user.id))
      } else {
        setProfile(null)
        setLoading(false)
      }
    })

    return () => subscription.unsubscribe()
  }, [loadData])

  // Real-time: reload when any request or balance changes
  useEffect(() => {
    if (!session) return
    const channel = supabase.channel('sofaoff-rt')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'leave_requests' },
        () => loadData(session.user.id))
      .on('postgres_changes', { event: '*', schema: 'public', table: 'leave_balances' },
        () => loadData(session.user.id))
      .subscribe()
    return () => supabase.removeChannel(channel)
  }, [session, loadData])

  async function submitRequest(req) {
    const { error } = await supabase.from('leave_requests').insert({
      user_id: session.user.id,
      leave_type: req.type,
      start_date: req.startDate,
      end_date: req.endDate,
      days: req.days,
      reason: req.reason || null,
      status: 'pending',
    })
    if (error) throw error

    // Email notification to manager
    await supabase.functions.invoke('notify-leave', {
      body: {
        type: 'new_request',
        requesterName: profile.name,
        requesterEmail: profile.email,
        leaveType: req.type,
        startDate: req.startDate,
        endDate: req.endDate,
        days: req.days,
        reason: req.reason || '',
        appUrl: window.location.origin,
      },
    })
  }

  async function reviewRequest(id, status) {
    const req = requests.find(r => r.id === id)
    if (!req) return

    const { error } = await supabase.from('leave_requests')
      .update({ status, reviewed_by: session.user.id, reviewed_at: new Date().toISOString() })
      .eq('id', id)
    if (error) throw error

    if (status === 'approved') {
      await supabase.rpc('deduct_leave', {
        p_user_id: req.user_id,
        p_leave_type: req.leave_type,
        p_days: req.days,
        p_year: YEAR,
      })
    }

    // Notify the requester
    const requester = profiles.find(p => p.id === req.user_id)
    if (requester) {
      await supabase.functions.invoke('notify-leave', {
        body: {
          type: 'request_reviewed',
          requesterName: requester.name,
          requesterEmail: requester.email,
          leaveType: req.leave_type,
          startDate: req.start_date,
          endDate: req.end_date,
          days: req.days,
          status,
          appUrl: window.location.origin,
        },
      })
    }
  }

  function getBalance(userId, type) {
    const b = balances.find(x => x.user_id === userId && x.leave_type === type)
    if (!b) return { total: 0, used: 0, remaining: 0 }
    return { total: b.total_days, used: b.used_days, remaining: b.total_days - b.used_days }
  }

  if (loading) return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100vh', flexDirection: 'column', gap: 12, color: '#64748B' }}>
      <span style={{ fontSize: 40 }}>🛋️</span>
      <span style={{ fontSize: 14 }}>Loading SofaOff…</span>
    </div>
  )

  if (!session || !profile) return <Login />

  return (
    <div style={{ display: 'flex', height: '100vh', overflow: 'hidden' }}>
      <Sidebar profile={profile} view={view} setView={setView} />
      <main style={{ flex: 1, overflow: 'auto', padding: 28, background: '#F1F5F9' }}>
        {view === 'my' && (
          <MyLeave
            profile={profile}
            requests={requests.filter(r => r.user_id === session.user.id)}
            getBalance={type => getBalance(session.user.id, type)}
            onSubmit={submitRequest}
          />
        )}
        {view === 'calendar' && (
          <Calendar
            requests={requests.filter(r => r.status === 'approved')}
            profiles={profiles}
          />
        )}
        {view === 'admin' && profile.role === 'manager' && (
          <Admin
            requests={requests}
            profiles={profiles}
            getBalance={getBalance}
            onReview={reviewRequest}
          />
        )}
      </main>
    </div>
  )
}

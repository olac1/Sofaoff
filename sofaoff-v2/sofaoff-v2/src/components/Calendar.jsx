import { useState } from 'react'
import { gc, gi } from './Sidebar'

export default function Calendar({ requests, profiles }) {
  const now = new Date()
  const [year, setYear] = useState(now.getFullYear())
  const [month, setMonth] = useState(now.getMonth())

  const monthLabel = new Date(year, month, 1).toLocaleString('default', { month: 'long' })
  const totalDays = new Date(year, month + 1, 0).getDate()
  const firstDow = (new Date(year, month, 1).getDay() + 6) % 7 // Mon = 0

  function prev() { if (month === 0) { setMonth(11); setYear(y => y - 1) } else setMonth(m => m - 1) }
  function next() { if (month === 11) { setMonth(0); setYear(y => y + 1) } else setMonth(m => m + 1) }

  function dateStr(d) {
    return `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`
  }

  function getReqsOnDay(d) {
    const s = dateStr(d)
    return requests.filter(r => s >= r.start_date && s <= r.end_date)
  }

  function getProfileColor(userId) {
    const p = profiles.find(x => x.id === userId)
    return gc(p?.id || userId)
  }

  function getFirstName(userId) {
    const p = profiles.find(x => x.id === userId)
    return (p?.name || '?').split(' ')[0]
  }

  const btn = { padding: '7px 12px', borderRadius: 7, border: '1px solid #E2E8F0', background: '#fff', cursor: 'pointer', fontSize: 16, color: '#374151' }

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
        <div>
          <h1 style={{ fontSize: 22, fontWeight: 700, color: '#1E293B', margin: 0 }}>Team calendar</h1>
          <p style={{ color: '#64748B', margin: '4px 0 0', fontSize: 13 }}>Who's off and when</p>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <button onClick={prev} style={btn}>←</button>
          <span style={{ fontWeight: 700, color: '#1E293B', minWidth: 130, textAlign: 'center', fontSize: 14 }}>
            {monthLabel} {year}
          </span>
          <button onClick={next} style={btn}>→</button>
        </div>
      </div>

      {/* Legend */}
      <div style={{ display: 'flex', gap: 10, marginBottom: 18, flexWrap: 'wrap' }}>
        {profiles.map(p => (
          <div key={p.id} style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 12, color: '#64748B' }}>
            <div style={{ width: 10, height: 10, borderRadius: 3, background: gc(p.id) }} />
            {p.name.split(' ')[0]}
          </div>
        ))}
      </div>

      {/* Calendar grid */}
      <div style={{ background: '#fff', borderRadius: 14, border: '1px solid #F1F5F9', boxShadow: '0 1px 4px rgba(0,0,0,0.05)', overflow: 'hidden' }}>
        {/* Day headers */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', background: '#F8FAFC' }}>
          {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(d => (
            <div key={d} style={{ padding: '10px 0', textAlign: 'center', fontSize: 12, fontWeight: 600, color: '#64748B', borderBottom: '1px solid #F1F5F9' }}>
              {d}
            </div>
          ))}
        </div>

        {/* Day cells */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)' }}>
          {/* Offset cells */}
          {Array.from({ length: firstDow }).map((_, i) => (
            <div key={`e${i}`} style={{ minHeight: 80, borderBottom: '1px solid #F8FAFC', borderRight: '1px solid #F8FAFC', background: '#FAFAFA' }} />
          ))}

          {/* Day cells */}
          {Array.from({ length: totalDays }, (_, i) => i + 1).map(day => {
            const isToday = day === now.getDate() && month === now.getMonth() && year === now.getFullYear()
            const col = (firstDow + day - 1) % 7
            const isWeekend = col >= 5
            const reqs = getReqsOnDay(day)

            return (
              <div key={day} style={{ minHeight: 80, padding: '7px 6px 4px', borderBottom: '1px solid #F8FAFC', borderRight: '1px solid #F8FAFC', background: isWeekend ? '#FAFAFA' : '#fff' }}>
                <div style={{
                  fontSize: 12, fontWeight: isToday ? 700 : 400,
                  width: 24, height: 24, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 4,
                  background: isToday ? '#F97316' : 'transparent',
                  color: isToday ? '#fff' : isWeekend ? '#CBD5E1' : '#374151',
                }}>
                  {day}
                </div>
                {reqs.slice(0, 3).map(r => (
                  <div key={r.id} style={{
                    fontSize: 10, fontWeight: 500, color: '#fff', background: getProfileColor(r.user_id),
                    borderRadius: 3, padding: '1px 5px', marginBottom: 2,
                    overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
                  }}>
                    {getFirstName(r.user_id)}
                  </div>
                ))}
                {reqs.length > 3 && <div style={{ fontSize: 10, color: '#94A3B8' }}>+{reqs.length - 3} more</div>}
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}

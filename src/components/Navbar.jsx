import { useState, useEffect, useRef } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { io } from 'socket.io-client'

export default function Navbar() {
  const { user, logout, getToken, socketRef } = useAuth()
  const { showToast } = useToast()
  const location = useLocation()
  const navigate = useNavigate()
  const [notifOpen, setNotifOpen] = useState(false)
  const [notifications, setNotifications] = useState([])
  const [unread, setUnread] = useState(0)
  const bellRef = useRef(null)

  const isActive = (path) => location.pathname === path ? 'active' : ''

  useEffect(() => {
    const token = getToken()
    if (!token || socketRef.current) return
    const socket = io('https://rentwheels-api.onrender.com')
    socketRef.current = socket
    try {
      const payload = JSON.parse(atob(token.split('.')[1]))
      socket.emit('join', payload.id)
    } catch {}
    socket.on('bookingUpdate', (data) => {
      const icons = { Active: '✅', Cancelled: '❌', Completed: '🏁' }
      const notif = { id: Date.now(), title: `Booking ${data.status === 'Active' ? 'Approved' : data.status}`, message: data.message, icon: icons[data.status] || '🔔', read: false, time: 'Just now' }
      setNotifications(prev => [notif, ...prev])
      setUnread(u => u + 1)
      showToast(data.message, 'info')
    })
    return () => { socket.disconnect(); socketRef.current = null }
  }, [user])

  useEffect(() => {
    const handler = (e) => { if (bellRef.current && !bellRef.current.contains(e.target)) setNotifOpen(false) }
    document.addEventListener('click', handler)
    return () => document.removeEventListener('click', handler)
  }, [])

  function handleNotifOpen() {
    setNotifOpen(o => !o)
    setUnread(0)
    setNotifications(prev => prev.map(n => ({ ...n, read: true })))
  }

  function handleLogout() {
    logout()
    showToast('Signed out successfully.')
    navigate('/')
  }

  return (
    <nav className="navbar">
      <Link to="/" className="logo">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="1" y="3" width="15" height="13" rx="2"/><path d="M16 8h4l3 5v3h-7V8z"/><circle cx="5.5" cy="18.5" r="2.5"/><circle cx="18.5" cy="18.5" r="2.5"/></svg>
        RentWheels<span className="logo-dot">.</span>
      </Link>

      <ul className="nav-links">
        <li><Link to="/" className={isActive('/')}>Home</Link></li>
        <li><Link to="/vehicles" className={isActive('/vehicles')}>Vehicles</Link></li>
        <li><Link to="/my-bookings" className={isActive('/my-bookings')}>My Bookings</Link></li>
      </ul>

      <div className="nav-actions">
        {user ? (
          <>
            <span style={{ fontSize: '0.875rem', color: 'var(--muted)' }}>Hi, {user.name.split(' ')[0]}</span>
            <div ref={bellRef} onClick={handleNotifOpen} style={{ position: 'relative', cursor: 'pointer', width: 36, height: 36, display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: 6, border: '1px solid var(--border)', background: '#fff' }}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M18 8A6 6 0 006 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 01-3.46 0"/></svg>
              {unread > 0 && <span style={{ position: 'absolute', top: 4, right: 4, width: 16, height: 16, background: '#ef4444', color: '#fff', fontSize: 10, fontWeight: 700, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{unread > 9 ? '9+' : unread}</span>}
              {notifOpen && (
                <div style={{ position: 'absolute', top: 42, right: 0, width: 300, background: '#fff', border: '1px solid var(--border)', borderRadius: 8, boxShadow: '0 8px 24px rgba(0,0,0,0.12)', zIndex: 200, overflow: 'hidden' }}>
                  <div style={{ padding: '0.75rem 1rem', borderBottom: '1px solid var(--border)', fontSize: '0.875rem', fontWeight: 600 }}>Notifications</div>
                  <div style={{ maxHeight: 280, overflowY: 'auto' }}>
                    {notifications.length === 0
                      ? <p style={{ textAlign: 'center', color: 'var(--muted)', fontSize: '0.8125rem', padding: '2rem 1rem' }}>No notifications yet</p>
                      : notifications.slice(0, 10).map(n => (
                        <div key={n.id} style={{ padding: '0.75rem 1rem', borderBottom: '1px solid var(--border)', background: n.read ? '#fff' : '#eff6ff' }}>
                          <p style={{ fontSize: '0.8125rem', fontWeight: 600, marginBottom: '0.2rem' }}>{n.icon} {n.title}</p>
                          <p style={{ fontSize: '0.75rem', color: 'var(--muted)' }}>{n.message}</p>
                          <p style={{ fontSize: '0.7rem', color: '#94a3b8', marginTop: '0.2rem' }}>{n.time}</p>
                        </div>
                      ))
                    }
                  </div>
                </div>
              )}
            </div>
            <button className="btn btn-ghost" onClick={handleLogout}>Sign out</button>
          </>
        ) : (
          <>
            <button className="btn btn-ghost" onClick={() => navigate('/login')}>Sign in</button>
            <button className="btn btn-primary" onClick={() => navigate('/signup')}>Get Started</button>
          </>
        )}
      </div>
    </nav>
  )
}

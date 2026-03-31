import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import Navbar from '../components/Navbar'
import Footer from '../components/Footer'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { formatINR } from '../utils'

const STATUSES = ['all', 'confirmed', 'pending', 'completed', 'cancelled']

const CarIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
    <path d="M5 17H3a2 2 0 01-2-2V9a2 2 0 012-2h1l3-4h8l3 4h1a2 2 0 012 2v6a2 2 0 01-2 2h-2"/>
    <circle cx="7.5" cy="17.5" r="2.5"/><circle cx="16.5" cy="17.5" r="2.5"/>
  </svg>
)

export default function MyBookings() {
  const navigate = useNavigate()
  const { user, apiFetch, getToken } = useAuth()
  const { showToast } = useToast()
  const [bookings, setBookings] = useState([])
  const [activeStatus, setActiveStatus] = useState('all')
  const [cancelTarget, setCancelTarget] = useState(null)

  async function fetchBookings() {
    if (!getToken()) return
    try {
      const res = await apiFetch('/api/bookings/my')
      const data = await res.json()
      setBookings(res.ok ? data : [])
    } catch { setBookings([]) }
  }

  useEffect(() => { fetchBookings() }, [user])

  async function confirmCancel() {
    await apiFetch(`/api/bookings/${cancelTarget}/status`, {
      method: 'PUT',
      body: JSON.stringify({ status: 'Cancelled' }),
    })
    setCancelTarget(null)
    showToast('Booking cancelled.', 'info')
    fetchBookings()
  }

  const list = activeStatus === 'all' ? bookings : bookings.filter(b => b.status.toLowerCase() === activeStatus)

  return (
    <>
      <Navbar />
      <div className="section">
        <div className="section-header">
          <div className="eyebrow">Account</div>
          <h2>My bookings</h2>
        </div>

        <div className="filters-bar">
          {STATUSES.map(s => (
            <button key={s} className={`filter-chip ${activeStatus === s ? 'active' : ''}`} onClick={() => setActiveStatus(s)}>
              {s.charAt(0).toUpperCase() + s.slice(1)}
            </button>
          ))}
        </div>

        {!getToken() ? (
          <div className="empty-state">
            <h3>Please sign in</h3>
            <p>You need to be signed in to view your bookings.</p>
            <button className="btn btn-primary btn-sm" style={{ marginTop: '1rem' }} onClick={() => navigate('/login')}>Sign in</button>
          </div>
        ) : list.length === 0 ? (
          <div className="empty-state">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>
            <h3>No bookings found</h3>
            <p>You have no {activeStatus !== 'all' ? activeStatus + ' ' : ''}bookings yet.</p>
            <button className="btn btn-primary btn-sm" style={{ marginTop: '1rem' }} onClick={() => navigate('/vehicles')}>Browse vehicles</button>
          </div>
        ) : (
          <div className="bookings-list">
            {list.map(b => {
              const vName = b.vehicleId?.name || 'Vehicle'
              const status = b.status.toLowerCase()
              const from = new Date(b.startTime).toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric' })
              const to = new Date(b.endTime).toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric' })
              const ref = 'BK-' + b._id.slice(-6).toUpperCase()
              return (
                <div className="booking-item" key={b._id}>
                  <div className="b-icon"><CarIcon /></div>
                  <div className="b-info">
                    <h4>{vName} <span className={`status-pill ${status}`}>{b.status}</span></h4>
                    <p>Booking ID: {ref}</p>
                    <div className="b-dates">
                      <span>Pickup: {from}</span>
                      <span>Return: {to}</span>
                    </div>
                  </div>
                  <div className="b-actions">
                    <span className="b-total">{formatINR(b.totalPrice)}</span>
                    {status === 'active' && b.paymentStatus !== 'paid' && (
                      <button className="btn btn-primary btn-sm" onClick={() => navigate(`/payment?bookingId=${b._id}`)}>Pay Now</button>
                    )}
                    {b.paymentStatus === 'paid' && <span className="status-pill confirmed" style={{ fontSize: '0.7rem' }}>Paid</span>}
                    {status === 'pending' && (
                      <button className="btn btn-danger btn-sm" onClick={() => setCancelTarget(b._id)}>Cancel</button>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>

      {cancelTarget && (
        <div className="modal-overlay open" onClick={e => { if (e.target.classList.contains('modal-overlay')) setCancelTarget(null) }}>
          <div className="modal">
            <div className="modal-title">Cancel this booking?</div>
            <p style={{ color: 'var(--muted)', fontSize: '0.875rem', marginBottom: '0.25rem' }}>
              You are about to cancel booking <strong style={{ color: 'var(--text)' }}>BK-{cancelTarget.slice(-6).toUpperCase()}</strong>.
            </p>
            <p style={{ color: 'var(--muted)', fontSize: '0.875rem' }}>This action cannot be undone.</p>
            <div className="modal-actions">
              <button className="btn btn-outline btn-sm" onClick={() => setCancelTarget(null)}>Keep booking</button>
              <button className="btn btn-danger btn-sm" onClick={confirmCancel}>Cancel booking</button>
            </div>
          </div>
        </div>
      )}

      <Footer />
    </>
  )
}

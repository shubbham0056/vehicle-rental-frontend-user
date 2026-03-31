import { useState, useEffect } from 'react'
import { useNavigate, useSearchParams, Link } from 'react-router-dom'
import Navbar from '../components/Navbar'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { formatINR } from '../utils'

export default function Payment() {
  const [searchParams] = useSearchParams()
  const bookingId = searchParams.get('bookingId')
  const navigate = useNavigate()
  const { user, apiFetch, getToken } = useAuth()
  const { showToast } = useToast()
  const [state, setState] = useState('loading') // loading | card | alreadyPaid | success | error
  const [orderData, setOrderData] = useState(null)
  const [booking, setBooking] = useState(null)
  const [errorMsg, setErrorMsg] = useState('')
  const [paymentId, setPaymentId] = useState('')

  useEffect(() => {
    if (!bookingId) { setState('error'); setErrorMsg('Invalid payment link.'); return }
    if (!getToken()) { navigate('/login'); return }
    loadBooking()
  }, [bookingId])

  async function loadBooking() {
    try {
      const res = await apiFetch('/api/payments/create-order', { method: 'POST', body: JSON.stringify({ bookingId }) })
      const data = await res.json()
      if (!res.ok) {
        if (data.msg === 'Booking is already paid') { setState('alreadyPaid'); return }
        setState('error'); setErrorMsg(data.msg || 'Could not load booking.'); return
      }
      setOrderData(data)
      const bRes = await apiFetch('/api/bookings/my')
      const bookings = await bRes.json()
      setBooking(bookings.find(b => b._id === bookingId) || null)
      setState('card')
    } catch {
      setState('error'); setErrorMsg('Could not connect to server.')
    }
  }

  function startPayment() {
    if (!orderData) return
    const options = {
      key: orderData.keyId,
      amount: orderData.amount,
      currency: orderData.currency,
      name: 'RentWheels',
      description: `Booking for ${orderData.vehicle}`,
      order_id: orderData.orderId,
      prefill: { name: user?.name || '', email: user?.email || '' },
      theme: { color: '#2563eb' },
      handler: async (response) => {
        try {
          const res = await apiFetch('/api/payments/verify', {
            method: 'POST',
            body: JSON.stringify({
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
              bookingId,
            }),
          })
          const data = await res.json()
          if (res.ok) { setPaymentId(response.razorpay_payment_id); setState('success') }
          else { setState('error'); setErrorMsg(data.msg || 'Payment verification failed.') }
        } catch { setState('error'); setErrorMsg('Could not verify payment. Please contact support.') }
      },
    }
    const rzp = new window.Razorpay(options)
    rzp.on('payment.failed', () => { setState('error'); setErrorMsg('Payment failed. Please try again.') })
    rzp.open()
  }

  return (
    <>
      <Navbar />
      <div className="section" style={{ maxWidth: 480 }}>
        {state === 'loading' && <p style={{ color: 'var(--muted)', textAlign: 'center', padding: '4rem 0' }}>Loading booking details...</p>}

        {state === 'card' && orderData && (
          <>
            <div className="section-header"><div className="eyebrow">Secure Checkout</div><h2>Complete your payment</h2></div>
            <div className="form-card" style={{ marginBottom: '1rem' }}>
              <div className="summary-vehicle">
                <div className="v-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M5 17H3a2 2 0 01-2-2V9a2 2 0 012-2h1l3-4h8l3 4h1a2 2 0 012 2v6a2 2 0 01-2 2h-2"/><circle cx="7.5" cy="17.5" r="2.5"/><circle cx="16.5" cy="17.5" r="2.5"/></svg></div>
                <div className="v-info">
                  <h4>{orderData.vehicle}</h4>
                  <p style={{ color: 'var(--muted)', fontSize: '0.8rem' }}>Booking ID: BK-{bookingId.slice(-6).toUpperCase()}</p>
                </div>
              </div>
              {booking && (
                <>
                  <div className="summary-row"><span>Booking period</span><span>{new Date(booking.startTime).toLocaleDateString('en-US', { day: 'numeric', month: 'short' })} → {new Date(booking.endTime).toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric' })}</span></div>
                  <div className="summary-row"><span>Pickup location</span><span>{booking.pickupLocation || '—'}</span></div>
                </>
              )}
              <div className="summary-row total"><span>Total amount</span><span>{formatINR(orderData.amount / 100)}</span></div>
            </div>
            <button className="btn btn-primary" style={{ width: '100%', padding: '0.85rem', fontSize: '1rem' }} onClick={startPayment}>Pay Now</button>
            <p style={{ textAlign: 'center', fontSize: '0.75rem', color: 'var(--muted)', marginTop: '0.75rem' }}>🔒 Secured by Razorpay</p>
          </>
        )}

        {state === 'alreadyPaid' && <StatusCard icon="✓" color="#dcfce7" iconColor="#16a34a" title="Already Paid" msg="This booking has already been paid for." onAction={() => navigate('/my-bookings')} actionLabel="View My Bookings" />}
        {state === 'success' && <StatusCard icon="✓" color="#dcfce7" iconColor="#16a34a" title="Payment Successful!" msg={`Your booking is now confirmed. Payment ID: ${paymentId}`} onAction={() => navigate('/my-bookings')} actionLabel="View My Bookings" />}
        {state === 'error' && <StatusCard icon="✕" color="#fee2e2" iconColor="#dc2626" title="Something went wrong" msg={errorMsg} onAction={() => navigate('/my-bookings')} actionLabel="Back to Bookings" outline />}
      </div>
    </>
  )
}

function StatusCard({ icon, color, iconColor, title, msg, onAction, actionLabel, outline }) {
  return (
    <div style={{ textAlign: 'center', padding: '3rem 0' }}>
      <div style={{ width: 56, height: 56, background: color, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 1rem', fontSize: '1.5rem', color: iconColor, fontWeight: 700 }}>{icon}</div>
      <h3 style={{ fontSize: '1.1rem', fontWeight: 700, marginBottom: '0.5rem' }}>{title}</h3>
      <p style={{ color: 'var(--muted)', fontSize: '0.875rem', marginBottom: '1.5rem' }}>{msg}</p>
      <button className={`btn ${outline ? 'btn-outline' : 'btn-primary'} btn-sm`} onClick={onAction}>{actionLabel}</button>
    </div>
  )
}

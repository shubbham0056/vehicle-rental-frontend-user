import { useState, useEffect, useRef, useCallback } from 'react'
import { useNavigate, useSearchParams, Link } from 'react-router-dom'
import { MapContainer, TileLayer, Marker, useMapEvents } from 'react-leaflet'
import L from 'leaflet'
import Navbar from '../components/Navbar'
import Footer from '../components/Footer'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { formatINR, formatDate } from '../utils'

const pinIcon = L.divIcon({
  className: '',
  html: `<div style="width:32px;height:32px;background:#2563eb;border-radius:50% 50% 50% 0;transform:rotate(-45deg);border:3px solid white;box-shadow:0 3px 10px rgba(37,99,235,0.5);"></div>`,
  iconSize: [32, 32], iconAnchor: [16, 32],
})

function MapClickHandler({ onPin }) {
  useMapEvents({
    click(e) {
      const { lat, lng } = e.latlng
      onPin(lat, lng)
      fetch(`https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lng}&format=json`)
        .then(r => r.json())
        .then(d => onPin(lat, lng, d.display_name?.split(',').slice(0, 3).join(', ')))
        .catch(() => {})
    }
  })
  return null
}

export default function Booking() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const vehicleId = searchParams.get('id')
  const { user, apiFetch } = useAuth()
  const { showToast } = useToast()

  const [vehicle, setVehicle] = useState(null)
  const [bookingType, setBookingType] = useState('day')
  const [form, setForm] = useState({ firstName: '', lastName: '', email: '', phone: '', license: '', notes: '' })
  const [dates, setDates] = useState({ pickupDate: '', returnDate: '', pickupDateTime: '', returnDateTime: '' })
  const [pinPos, setPinPos] = useState(null)
  const [pinLabel, setPinLabel] = useState('No location selected')
  const [availability, setAvailability] = useState(null) // null | true | false
  const [avTimer, setAvTimer] = useState(null)
  const [submitting, setSubmitting] = useState(false)
  const [confirmed, setConfirmed] = useState(false)
  const [bookingRef, setBookingRef] = useState('')
  const mapRef = useRef(null)

  const today = new Date().toISOString().split('T')[0]
  const tomorrow = new Date(Date.now() + 86400000).toISOString().split('T')[0]
  const nowLocal = new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 16)
  const plus1Local = new Date(Date.now() + 3600000 - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 16)

  useEffect(() => {
    if (!vehicleId) return
    fetch(`${import.meta.env.VITE_API_URL}/api/vehicles`)
      .then(r => r.json())
      .then(list => setVehicle(list.find(v => v._id === vehicleId) || null))
      .catch(() => {})
    setDates({ pickupDate: today, returnDate: tomorrow, pickupDateTime: nowLocal, returnDateTime: plus1Local })
    if (user) setForm(f => ({ ...f, email: user.email, firstName: user.name?.split(' ')[0] || '', lastName: user.name?.split(' ').slice(1).join(' ') || '' }))
  }, [vehicleId, user])

  const getStartEnd = useCallback(() => {
    if (bookingType === 'hour') return { startTime: dates.pickupDateTime, endTime: dates.returnDateTime }
    return { startTime: dates.pickupDate, endTime: dates.returnDate }
  }, [bookingType, dates])

  useEffect(() => {
    clearTimeout(avTimer)
    const { startTime, endTime } = getStartEnd()
    if (!vehicleId || !startTime || !endTime || new Date(endTime) <= new Date(startTime)) { setAvailability(null); return }
    const t = setTimeout(async () => {
      try {
        const res = await fetch(`${import.meta.env.VITE_API_URL}/api/bookings/availability?vehicleId=${vehicleId}&startTime=${startTime}&endTime=${endTime}`)
        const data = await res.json()
        setAvailability(data.available)
      } catch { setAvailability(null) }
    }, 500)
    setAvTimer(t)
  }, [dates, bookingType, vehicleId])

  function handlePin(lat, lng, label) {
    setPinPos([lat, lng])
    setPinLabel(label || `${lat.toFixed(5)}, ${lng.toFixed(5)}`)
  }

  function locateMe() {
    if (!navigator.geolocation) return
    navigator.geolocation.getCurrentPosition(pos => {
      const { latitude: lat, longitude: lng } = pos.coords
      handlePin(lat, lng)
      if (mapRef.current) mapRef.current.flyTo([lat, lng], 15)
      fetch(`https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lng}&format=json`)
        .then(r => r.json())
        .then(d => handlePin(lat, lng, d.display_name?.split(',').slice(0, 3).join(', ')))
        .catch(() => {})
    })
  }

  function searchPlace(q) {
    if (!q) return
    fetch(`https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(q)}&format=json&limit=1`)
      .then(r => r.json())
      .then(data => {
        if (!data.length) return
        const { lat, lon, display_name } = data[0]
        if (mapRef.current) mapRef.current.flyTo([+lat, +lon], 15)
        handlePin(+lat, +lon, display_name.split(',').slice(0, 3).join(', '))
      }).catch(() => {})
  }

  function calcTotal() {
    if (!vehicle) return 0
    const { startTime, endTime } = getStartEnd()
    if (!startTime || !endTime) return 0
    const start = new Date(startTime), end = new Date(endTime)
    if (end <= start) return 0
    if (bookingType === 'hour') return ((end - start) / 3600000) * (vehicle.pricePerHour || 0)
    return Math.ceil((end - start) / 86400000) * (vehicle.pricePerDay || vehicle.pricePerHour || 0)
  }

  function calcDuration() {
    const { startTime, endTime } = getStartEnd()
    if (!startTime || !endTime) return '—'
    const start = new Date(startTime), end = new Date(endTime)
    if (end <= start) return '—'
    if (bookingType === 'hour') {
      const h = (end - start) / 3600000
      return `${h % 1 === 0 ? h : h.toFixed(1)} hour${h !== 1 ? 's' : ''}`
    }
    const d = Math.ceil((end - start) / 86400000)
    return `${d} day${d > 1 ? 's' : ''}`
  }

  async function submitBooking() {
    const required = ['firstName', 'lastName', 'email', 'phone', 'license']
    for (const k of required) {
      if (!form[k]?.trim()) { showToast('Please fill in all required fields.', 'error'); return }
    }
    if (!pinPos) { showToast('Please select a pickup location on the map.', 'error'); return }
    const { startTime, endTime } = getStartEnd()
    if (!startTime || !endTime) { showToast('Please select pickup and return date/time.', 'error'); return }
    const start = new Date(startTime), end = new Date(endTime)
    if (end <= start) { showToast('Return must be after pickup.', 'error'); return }
    if (!user) { showToast('Please sign in to complete your booking.', 'error'); setTimeout(() => navigate('/login'), 1200); return }
    if (availability === false) { showToast('Vehicle is not available for the selected dates.', 'error'); return }

    const totalPrice = calcTotal()
    setSubmitting(true)
    try {
      const res = await apiFetch('/api/bookings', {
        method: 'POST',
        body: JSON.stringify({ vehicleId, startTime, endTime, totalPrice, pickupLocation: pinPos }),
      })
      const data = await res.json()
      if (!res.ok) { showToast(data.msg || 'Booking failed.', 'error'); return }
      setBookingRef('BK-' + data._id.slice(-6).toUpperCase())
      setConfirmed(true)
    } catch {
      showToast('Could not connect to server.', 'error')
    } finally {
      setSubmitting(false)
    }
  }

  const total = calcTotal()
  const { startTime, endTime } = getStartEnd()
  const canSubmit = availability !== false

  return (
    <>
      <Navbar />
      <div className="section">
        <div style={{ marginBottom: '1.5rem' }}>
          <Link to="/vehicles" style={{ fontSize: '0.8125rem', color: 'var(--muted)', display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M19 12H5M12 5l-7 7 7 7"/></svg>
            Back to vehicles
          </Link>
        </div>
        <div className="section-header"><div className="eyebrow">Reservation</div><h2>Complete your booking</h2></div>

        <div className="booking-layout">
          <div className="form-card">
            <div className="form-section-title">Personal information</div>
            <div className="form-grid">
              {[['firstName','First name','text','John'],['lastName','Last name','text','Doe'],['email','Email address','email','you@example.com'],['phone','Phone number','tel','+91 XXXXX XXXXX'],].map(([k,lbl,type,ph]) => (
                <div className="form-group" key={k}>
                  <label>{lbl}</label>
                  <input type={type} placeholder={ph} value={form[k]} onChange={e => setForm(f => ({ ...f, [k]: e.target.value }))} />
                </div>
              ))}
              <div className="form-group full">
                <label>Driver's license number</label>
                <input type="text" placeholder="DL-XXXXXXXXX" value={form.license} onChange={e => setForm(f => ({ ...f, license: e.target.value }))} />
              </div>
            </div>

            <div className="form-section-title">Rental details</div>
            <div className="form-grid">
              <div className="form-group full">
                <label>Booking type</label>
                <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.4rem' }}>
                  {['day', 'hour'].map(t => (
                    <button key={t} type="button" onClick={() => setBookingType(t)} style={{ flex: 1, padding: '0.5rem', borderRadius: 8, border: `2px solid ${bookingType === t ? 'var(--accent)' : 'var(--border)'}`, background: bookingType === t ? 'var(--accent)' : '#fff', color: bookingType === t ? '#fff' : 'var(--text)', fontSize: '0.875rem', fontWeight: 600, cursor: 'pointer' }}>
                      By {t.charAt(0).toUpperCase() + t.slice(1)}
                    </button>
                  ))}
                </div>
              </div>

              {bookingType === 'day' ? (
                <>
                  <div className="form-group">
                    <label>Pickup date</label>
                    <input type="date" min={today} value={dates.pickupDate} onChange={e => setDates(d => ({ ...d, pickupDate: e.target.value }))} />
                  </div>
                  <div className="form-group">
                    <label>Return date</label>
                    <input type="date" min={dates.pickupDate || today} value={dates.returnDate} onChange={e => setDates(d => ({ ...d, returnDate: e.target.value }))} />
                  </div>
                </>
              ) : (
                <div className="form-group full">
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                    <div className="form-group">
                      <label>Pickup date & time</label>
                      <input type="datetime-local" min={nowLocal} value={dates.pickupDateTime} onChange={e => setDates(d => ({ ...d, pickupDateTime: e.target.value }))} />
                    </div>
                    <div className="form-group">
                      <label>Return date & time</label>
                      <input type="datetime-local" min={nowLocal} value={dates.returnDateTime} onChange={e => setDates(d => ({ ...d, returnDateTime: e.target.value }))} />
                    </div>
                  </div>
                </div>
              )}

              {availability !== null && (
                <div className="form-group full" style={{ padding: '0.65rem 1rem', borderRadius: 8, fontSize: '0.8125rem', fontWeight: 500, background: availability ? '#dcfce7' : '#fee2e2', color: availability ? '#15803d' : '#dc2626' }}>
                  {availability ? '✓ Vehicle is available for the selected dates' : '✗ Vehicle is already booked for these dates. Please choose different dates.'}
                </div>
              )}

              <div className="form-group full">
                <label>Pickup location <span style={{ color: 'var(--muted)', fontWeight: 400, fontSize: '0.75rem' }}>— click on the map to set</span></label>
                <MapSearchBar onSearch={searchPlace} onLocate={locateMe} />
                <div style={{ height: 260, borderRadius: 10, overflow: 'hidden', border: '1px solid var(--border)', marginTop: '0.5rem' }}>
                  <MapContainer center={[27.7172, 85.3240]} zoom={13} style={{ height: '100%', width: '100%' }} ref={mapRef}>
                    <TileLayer url="https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png" attribution="&copy; OpenStreetMap &copy; CARTO" />
                    <MapClickHandler onPin={handlePin} />
                    {pinPos && <Marker position={pinPos} icon={pinIcon} />}
                  </MapContainer>
                </div>
                <p style={{ fontSize: '0.75rem', color: pinPos ? '#2563eb' : 'var(--muted)', marginTop: '0.35rem' }}>
                  {pinPos ? `✓ ${pinLabel}` : 'No location selected'}
                </p>
              </div>

              <div className="form-group full">
                <label>Additional notes <span style={{ color: 'var(--muted)', fontWeight: 400 }}>(optional)</span></label>
                <textarea placeholder="Any special requests..." value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} />
              </div>
            </div>

            <button className="btn btn-primary btn-lg" style={{ width: '100%', justifyContent: 'center', opacity: canSubmit ? 1 : 0.5 }} onClick={submitBooking} disabled={submitting || !canSubmit}>
              {submitting ? 'Submitting...' : 'Confirm reservation'}
            </button>
          </div>

          <div className="summary-card">
            <h3>Booking summary</h3>
            <div className="summary-vehicle">
              {vehicle?.image
                ? <div style={{ width: 64, height: 48, borderRadius: 6, overflow: 'hidden', flexShrink: 0 }}><img src={vehicle.image} alt={vehicle.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} /></div>
                : <div className="v-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M5 17H3a2 2 0 01-2-2V9a2 2 0 012-2h1l3-4h8l3 4h1a2 2 0 012 2v6a2 2 0 01-2 2h-2"/><circle cx="7.5" cy="17.5" r="2.5"/><circle cx="16.5" cy="17.5" r="2.5"/></svg></div>
              }
              <div className="v-info">
                <h4>{vehicle?.name || 'Loading...'}</h4>
                <p>{vehicle ? `${vehicle.type}${vehicle.transmission ? ' · ' + vehicle.transmission : ''}` : '—'}</p>
              </div>
            </div>
            <div className="summary-row"><span>Pickup</span><span>{startTime ? (bookingType === 'hour' ? new Date(startTime).toLocaleString() : formatDate(startTime)) : '—'}</span></div>
            <div className="summary-row"><span>Return</span><span>{endTime ? (bookingType === 'hour' ? new Date(endTime).toLocaleString() : formatDate(endTime)) : '—'}</span></div>
            <div className="summary-row"><span>Location</span><span>{pinPos ? `📍 ${pinLabel.slice(0, 30)}...` : '—'}</span></div>
            <div className="summary-row"><span>Duration</span><span>{calcDuration()}</span></div>
            <div className="summary-row"><span>{bookingType === 'hour' ? 'Hourly rate' : 'Daily rate'}</span><span>{vehicle ? `${formatINR(bookingType === 'hour' ? vehicle.pricePerHour || 0 : vehicle.pricePerDay || vehicle.pricePerHour || 0)} / ${bookingType === 'hour' ? 'hr' : 'day'}` : '—'}</span></div>
            <div className="summary-row total"><span>Total</span><span>{total > 0 ? formatINR(total) : '—'}</span></div>
          </div>
        </div>
      </div>

      {confirmed && (
        <div className="modal-overlay open">
          <div className="modal" style={{ textAlign: 'center' }}>
            <div style={{ width: 48, height: 48, background: '#dcfce7', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 1.25rem' }}>
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#16a34a" strokeWidth="2.5"><polyline points="20 6 9 17 4 12"/></svg>
            </div>
            <div className="modal-title" style={{ textAlign: 'center' }}>Booking request sent!</div>
            <p style={{ color: 'var(--muted)', fontSize: '0.875rem', marginBottom: '0.25rem' }}>Your booking ID is <strong style={{ color: 'var(--text)' }}>{bookingRef}</strong></p>
            <p style={{ color: 'var(--muted)', fontSize: '0.875rem' }}>The vendor will review your request. Once approved, you'll receive a payment link via email.</p>
            <div className="modal-actions" style={{ justifyContent: 'center' }}>
              <button className="btn btn-outline" onClick={() => navigate('/vehicles')}>Browse more</button>
              <button className="btn btn-primary" onClick={() => navigate('/my-bookings')}>View bookings</button>
            </div>
          </div>
        </div>
      )}

      <Footer />
    </>
  )
}

function MapSearchBar({ onSearch, onLocate }) {
  const [q, setQ] = useState('')
  return (
    <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '0.5rem' }}>
      <input type="text" placeholder="Search a place..." value={q} onChange={e => setQ(e.target.value)} onKeyDown={e => e.key === 'Enter' && onSearch(q)} style={{ flex: 1, padding: '0.45rem 0.75rem', border: '1px solid var(--border)', borderRadius: 8, fontSize: '0.8125rem', outline: 'none' }} />
      <button type="button" onClick={() => onSearch(q)} style={{ padding: '0.45rem 0.9rem', background: 'var(--accent)', color: '#fff', border: 'none', borderRadius: 8, fontSize: '0.8125rem', fontWeight: 600, cursor: 'pointer' }}>Go</button>
      <button type="button" onClick={onLocate} title="Use my location" style={{ padding: '0.45rem 0.75rem', background: '#f1f5f9', border: '1px solid var(--border)', borderRadius: 8, cursor: 'pointer', fontSize: '0.9rem' }}>📍</button>
    </div>
  )
}

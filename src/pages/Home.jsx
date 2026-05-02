import { useState, useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import Navbar from '../components/Navbar'
import Footer from '../components/Footer'
import { formatINR } from '../utils'

const FALLBACK_VEHICLES = [
  { id: 1, name: 'Toyota Camry', type: 'Sedan', price: 3500, image: 'https://images.unsplash.com/photo-1621007947382-bb3c3994e3fb?w=600&q=80' },
  { id: 2, name: 'Ford Explorer', type: 'SUV', price: 5500, image: 'https://images.unsplash.com/photo-1519641471654-76ce0107ad1b?w=600&q=80' },
  { id: 3, name: 'Honda CBR 500', type: 'Bike', price: 1800, image: 'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=600&q=80' },
  { id: 4, name: 'BMW 3 Series', type: 'Sedan', price: 6500, image: 'https://images.unsplash.com/photo-1555215695-3004980ad54e?w=600&q=80' },
]

export default function Home() {
  const navigate = useNavigate()
  const today = new Date().toISOString().split('T')[0]
  const tomorrow = new Date(Date.now() + 86400000).toISOString().split('T')[0]

  const [search, setSearch] = useState({ location: '', pickupDate: today, returnDate: tomorrow, type: '' })
  const [featured, setFeatured] = useState([])

  useEffect(() => {
    fetch(`${import.meta.env.VITE_API_URL}/api/vehicles`)
      .then(r => r.json())
      .then(data => setFeatured(Array.isArray(data) && data.length ? data.slice(0, 4) : FALLBACK_VEHICLES))
      .catch(() => setFeatured(FALLBACK_VEHICLES))
  }, [])

  function doSearch() {
    const params = new URLSearchParams()
    if (search.type) params.set('type', search.type)
    if (search.location) params.set('location', search.location)
    navigate('/vehicles' + (params.toString() ? '?' + params.toString() : ''))
  }

  return (
    <>
      <Navbar />

      <section className="hero">
        <div className="hero-inner">
          <div className="hero-label">
            <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor"><circle cx="12" cy="12" r="10"/></svg>
            Trusted by 15,000+ customers
          </div>
          <h1>The smarter way to<br /><em>rent a vehicle</em></h1>
          <p>Access a fleet of 200+ premium vehicles across 25 locations. Transparent pricing, instant confirmation.</p>

          <div className="search-bar">
            <div className="field">
              <label>Pickup Location</label>
              <input type="text" placeholder="City or airport" value={search.location} onChange={e => setSearch(s => ({ ...s, location: e.target.value }))} />
            </div>
            <div className="field">
              <label>Pickup Date</label>
              <input type="date" value={search.pickupDate} onChange={e => setSearch(s => ({ ...s, pickupDate: e.target.value }))} />
            </div>
            <div className="field">
              <label>Return Date</label>
              <input type="date" value={search.returnDate} onChange={e => setSearch(s => ({ ...s, returnDate: e.target.value }))} />
            </div>
            <div className="field">
              <label>Vehicle Type</label>
              <select value={search.type} onChange={e => setSearch(s => ({ ...s, type: e.target.value }))}>
                <option value="">All types</option>
                <option value="Sedan">Sedan</option>
                <option value="SUV">SUV</option>
                <option value="Van">Van</option>
                <option value="Bike">Motorcycle</option>
                <option value="Scooty">Scooty</option>
              </select>
            </div>
            <button className="btn btn-dark btn-lg" onClick={doSearch}>Search</button>
          </div>
        </div>
      </section>

      <div className="stats-strip">
        {[['200+', 'Vehicles available'], ['15,000+', 'Customers served'], ['25', 'Pickup locations'], ['4.8 / 5', 'Average rating']].map(([num, lbl]) => (
          <div className="stat-item" key={lbl}><div className="num">{num}</div><div className="lbl">{lbl}</div></div>
        ))}
      </div>

      <div className="section">
        <div className="section-header">
          <div className="eyebrow">Browse by type</div>
          <h2>What are you looking for?</h2>
        </div>
        <div className="categories-grid">
          {[
            { type: 'Sedan', icon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M5 17H3a2 2 0 01-2-2V9a2 2 0 012-2h1l3-4h8l3 4h1a2 2 0 012 2v6a2 2 0 01-2 2h-2"/><circle cx="7.5" cy="17.5" r="2.5"/><circle cx="16.5" cy="17.5" r="2.5"/></svg> },
            { type: 'SUV', icon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><rect x="1" y="5" width="22" height="13" rx="2"/><path d="M5 5V3h14v2"/><circle cx="6" cy="18" r="2"/><circle cx="18" cy="18" r="2"/></svg> },
            { type: 'Bike', label: 'Motorcycle', icon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><circle cx="5.5" cy="17.5" r="3.5"/><circle cx="18.5" cy="17.5" r="3.5"/><path d="M15 6h-5l-3 6h8l-2-6z"/><path d="M12 6V3"/></svg> },
            { type: 'Van', icon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><rect x="1" y="4" width="22" height="14" rx="2"/><path d="M1 10h22"/><circle cx="6" cy="18" r="2"/><circle cx="18" cy="18" r="2"/></svg> },
            { type: 'Truck', icon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M1 3h15v13H1z"/><path d="M16 8h4l3 5v5h-7V8z"/><circle cx="5.5" cy="18.5" r="2.5"/><circle cx="18.5" cy="18.5" r="2.5"/></svg> },
            { type: 'Luxury', icon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M3 17H1v-4l3-6h16l3 6v4h-2"/><circle cx="7" cy="17" r="2"/><circle cx="17" cy="17" r="2"/><path d="M7 17h10"/></svg> },
          ].map(({ type, label, icon }) => (
            <div className="category-card" key={type} onClick={() => navigate(`/vehicles?type=${type}`)}>
              {icon}
              <p>{label || type}</p>
            </div>
          ))}
        </div>
      </div>

      <hr className="divider" />

      <div className="section">
        <div className="section-header">
          <div className="eyebrow">Top picks</div>
          <h2>Featured vehicles</h2>
        </div>
        <div className="vehicles-grid">
          {featured.map(v => {
            const id = v._id || v.id
            const price = v.pricePerHour ?? v.price ?? 0
            const img = v.image || 'https://images.unsplash.com/photo-1621007947382-bb3c3994e3fb?w=600&q=80'
            return (
              <div className="vehicle-card" key={id}>
                <div className="card-img">
                  <img src={img} alt={v.name} loading="lazy" />
                  <span className="badge available">Available</span>
                </div>
                <div className="card-body">
                  <div className="card-type">{v.type}</div>
                  <h3>{v.name}</h3>
                  <div className="card-price">
                    <div className="price">{formatINR(price)} <span>/ day</span></div>
                    <button className="btn btn-primary btn-sm" onClick={() => navigate(`/booking?id=${id}`)}>Book now</button>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
        <div style={{ marginTop: '1.5rem' }}>
          <button className="btn btn-outline" onClick={() => navigate('/vehicles')}>View all vehicles →</button>
        </div>
      </div>

      <hr className="divider" />

      <div className="section">
        <div className="section-header">
          <div className="eyebrow">Simple process</div>
          <h2>How it works</h2>
        </div>
        <div className="steps-grid">
          {[
            { num: '01', title: 'Search', desc: 'Enter your location and travel dates to see available vehicles in real time.' },
            { num: '02', title: 'Choose', desc: 'Filter by type, price, and transmission to find the right fit for your trip.' },
            { num: '03', title: 'Book', desc: 'Complete your booking in under two minutes. Instant confirmation guaranteed.' },
            { num: '04', title: 'Drive', desc: 'Pick up your vehicle at the selected location and hit the road.' },
          ].map(s => (
            <div className="step-card" key={s.num}>
              <div className="step-num">{s.num}</div>
              <h4>{s.title}</h4>
              <p>{s.desc}</p>
            </div>
          ))}
        </div>
      </div>

      <Footer />
    </>
  )
}

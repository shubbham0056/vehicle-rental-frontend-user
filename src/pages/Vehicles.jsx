import { useState, useEffect } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import Navbar from '../components/Navbar'
import Footer from '../components/Footer'
import { formatINR } from '../utils'

const SUBTYPES = {
  '4-wheeler': [
    { type: 'Sedan',  label: 'Sedan',  desc: 'Comfortable everyday cars',    icon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M5 17H3a2 2 0 01-2-2V9a2 2 0 012-2h1l3-4h8l3 4h1a2 2 0 012 2v6a2 2 0 01-2 2h-2"/><circle cx="7.5" cy="17.5" r="2.5"/><circle cx="16.5" cy="17.5" r="2.5"/></svg> },
    { type: 'SUV',    label: 'SUV',    desc: 'Spacious for family trips',    icon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><rect x="1" y="5" width="22" height="13" rx="2"/><path d="M5 5V3h14v2"/><circle cx="6" cy="18" r="2"/><circle cx="18" cy="18" r="2"/></svg> },
    { type: 'Van',    label: 'Van',    desc: 'Large capacity group travel',  icon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><rect x="1" y="4" width="22" height="14" rx="2"/><path d="M1 10h22"/><circle cx="6" cy="18" r="2"/><circle cx="18" cy="18" r="2"/></svg> },
    { type: 'Truck',  label: 'Truck',  desc: 'Heavy duty transport',         icon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M1 3h15v13H1z"/><path d="M16 8h4l3 5v5h-7V8z"/><circle cx="5.5" cy="18.5" r="2.5"/><circle cx="18.5" cy="18.5" r="2.5"/></svg> },
    { type: 'Luxury', label: 'Luxury', desc: 'Premium experience',           icon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M3 17H1v-4l3-6h16l3 6v4h-2"/><circle cx="7" cy="17" r="2"/><circle cx="17" cy="17" r="2"/><path d="M7 17h10"/></svg> },
  ],
  '2-wheeler': [
    { type: 'Bike',   label: 'Motorcycle', desc: 'Powerful bikes for long rides', icon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><circle cx="5.5" cy="17.5" r="3.5"/><circle cx="18.5" cy="17.5" r="3.5"/><path d="M15 6h-5l-3 6h8l-2-6z"/><path d="M12 6V3"/></svg> },
    { type: 'Scooty', label: 'Scooty',     desc: 'Easy gearless city rides',     icon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><circle cx="6" cy="17" r="3"/><circle cx="18" cy="17" r="3"/><path d="M6 17h4l2-6h4l2 3h2"/><path d="M12 11V7h3"/></svg> },
  ],
}

const ALL_SUBTYPES = [...SUBTYPES['4-wheeler'], ...SUBTYPES['2-wheeler']]

export default function Vehicles() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const [step, setStep] = useState(1)
  const [category, setCategory] = useState('')
  const [currentType, setCurrentType] = useState('')
  const [currentLabel, setCurrentLabel] = useState('')
  const [allVehicles, setAllVehicles] = useState([])
  const [sort, setSort] = useState('price-asc')
  const [statusFilter, setStatusFilter] = useState('all')

  useEffect(() => {
    fetch(`${import.meta.env.VITE_API_URL}/api/vehicles`)
      .then(r => r.json())
      .then(data => {
        setAllVehicles(Array.isArray(data) ? data : [])
        const urlType = searchParams.get('type')
        if (urlType) {
          const sub = ALL_SUBTYPES.find(s => s.type === urlType)
          if (sub) {
            const cat = ['Bike', 'Scooty'].includes(urlType) ? '2-wheeler' : '4-wheeler'
            setCategory(cat)
            setCurrentType(sub.type)
            setCurrentLabel(sub.label)
            setStep(3)
          }
        }
      })
      .catch(() => setAllVehicles([]))
  }, [])

  function goStep2(cat) { setCategory(cat); setStep(2); window.scrollTo(0, 0) }
  function goStep3(type, label) { setCurrentType(type); setCurrentLabel(label); setStep(3); window.scrollTo(0, 0) }
  function goStep1() { setCategory(''); setCurrentType(''); setStep(1); window.scrollTo(0, 0) }

  let list = allVehicles.filter(v => v.type === currentType)
  if (statusFilter === 'available') list = list.filter(v => v.status === 'Available')
  if (sort === 'price-asc') list.sort((a, b) => (a.pricePerDay || 0) - (b.pricePerDay || 0))
  else if (sort === 'price-desc') list.sort((a, b) => (b.pricePerDay || 0) - (a.pricePerDay || 0))

  const BackArrow = () => (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M19 12H5M12 5l-7 7 7 7"/></svg>
  )

  return (
    <>
      <Navbar />

      {step === 1 && (
        <div style={{ maxWidth: 1200, margin: '0 auto', padding: '3rem 2.5rem' }}>
          <div style={{ fontSize: '0.75rem', fontWeight: 600, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--accent)', marginBottom: '0.5rem' }}>Fleet</div>
          <div style={{ fontSize: '1.5rem', fontWeight: 700, letterSpacing: '-0.02em', marginBottom: '0.4rem' }}>What would you like to rent?</div>
          <div style={{ fontSize: '0.9rem', color: 'var(--muted)', marginBottom: '2rem' }}>Choose a vehicle category to get started.</div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '1.25rem', maxWidth: 600 }}>
            {[
              { cat: '4-wheeler', title: '4-Wheeler', desc: 'Cars, SUVs, Vans & more', icon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><rect x="1" y="3" width="15" height="13" rx="2"/><path d="M16 8h4l3 5v3h-7V8z"/><circle cx="5.5" cy="18.5" r="2.5"/><circle cx="18.5" cy="18.5" r="2.5"/></svg> },
              { cat: '2-wheeler', title: '2-Wheeler', desc: 'Bikes, Scooties & more', icon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><circle cx="5.5" cy="17.5" r="3.5"/><circle cx="18.5" cy="17.5" r="3.5"/><path d="M15 6h-5l-3 6h8l-2-6z"/><path d="M12 6V3"/></svg> },
            ].map(({ cat, title, desc, icon }) => (
              <div key={cat} onClick={() => goStep2(cat)} style={{ background: '#fff', border: '1px solid var(--border)', borderRadius: 'var(--radius)', padding: '2rem 1.5rem', cursor: 'pointer', display: 'flex', flexDirection: 'column', gap: '1rem', transition: 'all 0.15s' }}
                onMouseEnter={e => { e.currentTarget.style.borderColor = 'var(--accent)'; e.currentTarget.style.boxShadow = 'var(--shadow-md)' }}
                onMouseLeave={e => { e.currentTarget.style.borderColor = 'var(--border)'; e.currentTarget.style.boxShadow = 'none' }}>
                <div style={{ width: 48, height: 48, background: 'var(--bg)', borderRadius: 'var(--radius)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <div style={{ width: 26, height: 26, color: 'var(--accent)' }}>{icon}</div>
                </div>
                <div><div style={{ fontSize: '1rem', fontWeight: 600 }}>{title}</div><div style={{ fontSize: '0.8rem', color: 'var(--muted)' }}>{desc}</div></div>
              </div>
            ))}
          </div>
        </div>
      )}

      {step === 2 && (
        <div style={{ maxWidth: 1200, margin: '0 auto', padding: '3rem 2.5rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.8125rem', color: 'var(--muted)', marginBottom: '2rem' }}>
            <button onClick={goStep1} style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem', color: 'var(--accent)', fontWeight: 500, background: 'none', border: 'none', cursor: 'pointer', fontSize: '0.8125rem', fontFamily: 'inherit', padding: 0 }}><BackArrow /> Back</button>
            <span style={{ color: 'var(--border)' }}>/</span>
            <span style={{ color: 'var(--text)', fontWeight: 500 }}>{category === '4-wheeler' ? '4-Wheeler' : '2-Wheeler'}</span>
          </div>
          <div style={{ fontSize: '1.5rem', fontWeight: 700, marginBottom: '0.4rem' }}>Choose vehicle type</div>
          <div style={{ fontSize: '0.9rem', color: 'var(--muted)', marginBottom: '2rem' }}>Select the type of vehicle you need.</div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: '1rem', maxWidth: 700 }}>
            {SUBTYPES[category].map(s => (
              <div key={s.type} onClick={() => goStep3(s.type, s.label)} style={{ background: '#fff', border: '1px solid var(--border)', borderRadius: 'var(--radius)', padding: '1.5rem 1rem', cursor: 'pointer', display: 'flex', flexDirection: 'column', gap: '0.75rem', transition: 'all 0.15s' }}
                onMouseEnter={e => { e.currentTarget.style.borderColor = 'var(--accent)'; e.currentTarget.style.boxShadow = 'var(--shadow-md)' }}
                onMouseLeave={e => { e.currentTarget.style.borderColor = 'var(--border)'; e.currentTarget.style.boxShadow = 'none' }}>
                <div style={{ width: 40, height: 40, color: 'var(--accent)' }}>{s.icon}</div>
                <div><div style={{ fontSize: '1rem', fontWeight: 600 }}>{s.label}</div><div style={{ fontSize: '0.8rem', color: 'var(--muted)' }}>{s.desc}</div></div>
              </div>
            ))}
          </div>
        </div>
      )}

      {step === 3 && (
        <div className="section">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.8125rem', color: 'var(--muted)', marginBottom: '1.5rem' }}>
            <button onClick={() => goStep2(category)} style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem', color: 'var(--accent)', fontWeight: 500, background: 'none', border: 'none', cursor: 'pointer', fontSize: '0.8125rem', fontFamily: 'inherit', padding: 0 }}><BackArrow /> Back</button>
            <span style={{ color: 'var(--border)' }}>/</span>
            <span>{category === '4-wheeler' ? '4-Wheeler' : '2-Wheeler'}</span>
            <span style={{ color: 'var(--border)' }}>/</span>
            <span style={{ color: 'var(--text)', fontWeight: 500 }}>{currentLabel}</span>
          </div>

          <div className="section-header" style={{ marginBottom: '1rem' }}>
            <h2>{currentLabel}</h2>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', alignItems: 'center', marginBottom: '1.5rem', paddingBottom: '1.25rem', borderBottom: '1px solid var(--border)' }}>
            <select className="filter-select" value={sort} onChange={e => setSort(e.target.value)}>
              <option value="price-asc">Price: Low to High</option>
              <option value="price-desc">Price: High to Low</option>
            </select>
            <select className="filter-select" value={statusFilter} onChange={e => setStatusFilter(e.target.value)}>
              <option value="all">All statuses</option>
              <option value="available">Available only</option>
            </select>
            <span style={{ marginLeft: 'auto', fontSize: '0.8125rem', color: 'var(--muted)' }}>{list.length} result{list.length !== 1 ? 's' : ''}</span>
          </div>

          {list.length === 0 ? (
            <div className="empty-state">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><circle cx="11" cy="11" r="8"/><path d="M21 21l-4.35-4.35"/></svg>
              <h3>No vehicles found</h3>
              <p>No {currentType} vehicles available yet. Check back soon!</p>
            </div>
          ) : (
            <div className="vehicles-grid">
              {list.map(v => {
                const price = v.pricePerDay || v.pricePerHour || 0
                const available = v.status === 'Available'
                const img = v.image || 'https://images.unsplash.com/photo-1621007947382-bb3c3994e3fb?w=600&q=80'
                return (
                  <div className="vehicle-card" key={v._id}>
                    <div className="card-img">
                      <img src={img} alt={v.name} loading="lazy" />
                      <span className={`badge ${available ? 'available' : 'booked'}`}>{available ? 'Available' : v.status}</span>
                    </div>
                    <div className="card-body">
                      <div className="card-type">{v.type}</div>
                      <h3>{v.name}</h3>
                      <div className="card-meta">
                        {v.seats && <span>{v.seats} seats</span>}
                        {v.fuel && <span>{v.fuel}</span>}
                        {v.transmission && <span>{v.transmission}</span>}
                      </div>
                      <div className="card-price">
                        <div className="price">{formatINR(price)} <span>/ day</span></div>
                        {available
                          ? <button className="btn btn-primary btn-sm" onClick={() => navigate(`/booking?id=${v._id}`)}>Book now</button>
                          : <button className="btn btn-sm" style={{ background: '#f8fafc', color: 'var(--muted)', border: '1px solid var(--border)', cursor: 'not-allowed' }} disabled>Unavailable</button>
                        }
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      )}

      <Footer />
    </>
  )
}

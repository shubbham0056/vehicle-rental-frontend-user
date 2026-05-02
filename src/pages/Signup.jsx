import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { useToast } from '../context/ToastContext'

export default function Signup() {
  const navigate = useNavigate()
  const { showToast } = useToast()
  const [form, setForm] = useState({ firstName: '', lastName: '', email: '', password: '' })
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const set = (k) => (e) => setForm(f => ({ ...f, [k]: e.target.value }))

  async function handleSignup() {
    setError('')
    if (!form.firstName || !form.lastName || !form.email || !form.password) { setError('Please fill in all fields.'); return }
    setLoading(true)
    try {
      const res = await fetch(`${import.meta.env.VITE_API_URL}/api/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: `${form.firstName} ${form.lastName}`, email: form.email, password: form.password, role: 'user' }),
      })
      const data = await res.json()
      if (!res.ok) { setError(data.msg || 'Registration failed.'); return }
      showToast('Account created! Redirecting to login...')
      setTimeout(() => navigate('/login'), 1500)
    } catch {
      setError('Could not connect to server.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--bg)' }}>
      <div className="login-card">
        <div className="login-logo">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="1" y="3" width="15" height="13" rx="2"/><path d="M16 8h4l3 5v3h-7V8z"/><circle cx="5.5" cy="18.5" r="2.5"/><circle cx="18.5" cy="18.5" r="2.5"/></svg>
          RentWheels<span style={{ color: 'var(--accent)' }}>.</span>
        </div>
        <div className="login-title">Create your account</div>
        <div className="login-sub">Join thousands of happy customers</div>

        {error && <div className="error-msg">{error}</div>}

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
          <div className="form-group"><label>First name</label><input type="text" placeholder="John" value={form.firstName} onChange={set('firstName')} /></div>
          <div className="form-group"><label>Last name</label><input type="text" placeholder="Doe" value={form.lastName} onChange={set('lastName')} /></div>
        </div>
        <div className="form-group" style={{ marginBottom: '1rem' }}>
          <label>Email address</label>
          <input type="email" placeholder="you@example.com" value={form.email} onChange={set('email')} />
        </div>
        <div className="form-group" style={{ marginBottom: '1rem' }}>
          <label>Password</label>
          <input type="password" placeholder="Create a password" value={form.password} onChange={set('password')} onKeyDown={e => e.key === 'Enter' && handleSignup()} />
        </div>

        <button className="btn-login" onClick={handleSignup} disabled={loading}>
          {loading ? 'Creating account...' : 'Create account'}
        </button>

        <div className="login-footer">
          Already have an account? <Link to="/login">Sign in</Link>
        </div>
        <Link to="/" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.3rem', marginTop: '1.25rem', fontSize: '0.8125rem', color: 'var(--muted)' }}>
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M19 12H5M12 5l-7 7 7 7"/></svg>
          Back to home
        </Link>
      </div>
    </div>
  )
}

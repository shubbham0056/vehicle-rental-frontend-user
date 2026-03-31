import { useState } from 'react'
import { useSearchParams, useNavigate } from 'react-router-dom'
import { useToast } from '../context/ToastContext'

export default function ResetPassword() {
  const [searchParams] = useSearchParams()
  const token = searchParams.get('token')
  const navigate = useNavigate()
  const { showToast } = useToast()
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [state, setState] = useState(token ? 'form' : 'error') // form | success | error

  async function handleReset() {
    if (!password || !confirm) { showToast('Please fill in both fields.', 'error'); return }
    if (password.length < 6) { showToast('Password must be at least 6 characters.', 'error'); return }
    if (password !== confirm) { showToast('Passwords do not match.', 'error'); return }
    try {
      const res = await fetch(`/api/auth/reset-password/${token}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      })
      if (res.ok) setState('success')
      else setState('error')
    } catch { showToast('Could not connect to server.', 'error') }
  }

  return (
    <div style={{ minHeight: '80vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '2rem' }}>
      <div style={{ background: '#fff', border: '1px solid var(--border)', borderRadius: 'var(--radius)', padding: '2.5rem 2rem', width: '100%', maxWidth: 420, boxShadow: 'var(--shadow-md)' }}>
        {state === 'form' && (
          <>
            <h2 style={{ fontSize: '1.375rem', fontWeight: 700, marginBottom: '0.375rem' }}>Set a new password</h2>
            <p style={{ color: 'var(--muted)', fontSize: '0.875rem', marginBottom: '1.5rem' }}>Enter your new password below.</p>
            <div className="form-group" style={{ marginBottom: '1rem' }}>
              <label>New password</label>
              <input type="password" placeholder="At least 6 characters" value={password} onChange={e => setPassword(e.target.value)} />
            </div>
            <div className="form-group" style={{ marginBottom: '1.5rem' }}>
              <label>Confirm new password</label>
              <input type="password" placeholder="Repeat your password" value={confirm} onChange={e => setConfirm(e.target.value)} />
            </div>
            <button className="btn btn-primary" style={{ width: '100%', justifyContent: 'center' }} onClick={handleReset}>Reset password</button>
          </>
        )}
        {state === 'success' && (
          <div style={{ textAlign: 'center' }}>
            <div style={{ width: 52, height: 52, background: '#dcfce7', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 1.25rem' }}>
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#16a34a" strokeWidth="2.5"><polyline points="20 6 9 17 4 12"/></svg>
            </div>
            <h3 style={{ fontSize: '1.125rem', fontWeight: 700, marginBottom: '0.5rem' }}>Password updated!</h3>
            <p style={{ color: 'var(--muted)', fontSize: '0.875rem', marginBottom: '1.5rem' }}>Your password has been reset. You can now sign in.</p>
            <button className="btn btn-primary" style={{ width: '100%', justifyContent: 'center' }} onClick={() => navigate('/login')}>Go to sign in</button>
          </div>
        )}
        {state === 'error' && (
          <div style={{ textAlign: 'center' }}>
            <div style={{ width: 52, height: 52, background: '#fee2e2', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 1.25rem' }}>
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#dc2626" strokeWidth="2.5"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
            </div>
            <h3 style={{ fontSize: '1.125rem', fontWeight: 700, marginBottom: '0.5rem' }}>Link invalid or expired</h3>
            <p style={{ color: 'var(--muted)', fontSize: '0.875rem', marginBottom: '1.5rem' }}>This reset link has expired or already been used.</p>
            <button className="btn btn-outline" style={{ width: '100%', justifyContent: 'center' }} onClick={() => navigate('/')}>Back to home</button>
          </div>
        )}
      </div>
    </div>
  )
}

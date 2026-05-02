import { createContext, useContext, useState, useEffect, useRef } from 'react'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try { return JSON.parse(localStorage.getItem('user')) } catch { return null }
  })
  const socketRef = useRef(null)

  function getToken()        { return localStorage.getItem('token') }
  function getRefreshToken() { return localStorage.getItem('refreshToken') }

  function login(data) {
    localStorage.setItem('token', data.token)
    if (data.refreshToken) localStorage.setItem('refreshToken', data.refreshToken)
    const u = { name: data.name, email: data.email }
    localStorage.setItem('user', JSON.stringify(u))
    setUser(u)
  }

  function logout() {
    const rt = getRefreshToken()
    if (rt) {
      fetch(`${import.meta.env.VITE_API_URL}/api/auth/logout`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refreshToken: rt }),
      }).catch(() => {})
    }
    localStorage.removeItem('token')
    localStorage.removeItem('refreshToken')
    localStorage.removeItem('user')
    setUser(null)
    if (socketRef.current) { socketRef.current.disconnect(); socketRef.current = null }
  }

  async function apiFetch(url, options = {}) {
    const token = getToken()
    const fullUrl = `${import.meta.env.VITE_API_URL}${url}`
    const makeReq = (t) => fetch(fullUrl, {
      ...options,
      headers: { 'Content-Type': 'application/json', ...options.headers, Authorization: `Bearer ${t}` },
    })
    let res = await makeReq(token)
    if (res.status !== 401) return res
    const rt = getRefreshToken()
    if (!rt) { logout(); return res }
    const refreshRes = await fetch(`${import.meta.env.VITE_API_URL}/api/auth/refresh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken: rt }),
    })
    if (!refreshRes.ok) { logout(); return res }
    const { token: newToken, refreshToken: newRt } = await refreshRes.json()
    localStorage.setItem('token', newToken)
    localStorage.setItem('refreshToken', newRt)
    return makeReq(newToken)
  }

  return (
    <AuthContext.Provider value={{ user, login, logout, apiFetch, getToken, socketRef }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() { return useContext(AuthContext) }

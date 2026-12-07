import { useState, type FormEvent } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import AuthShell from '../components/AuthShell'
import { useAuth } from '../context/AuthContext'

export default function Login() {
  const { login, isAuthenticated } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const state = location.state as { from?: string; bilgi?: string } | null
  const geriDon = state?.from ?? '/hesabim'

  const [email, setEmail] = useState('')
  const [sifre, setSifre] = useState('')
  const [hata, setHata] = useState('')
  const [yukleniyor, setYukleniyor] = useState(false)

  if (isAuthenticated) return <Navigate to={geriDon} replace />

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault()
    if (!email.trim() || !sifre) {
      setHata('E-posta ve şifre alanları zorunludur.')
      return
    }
    setYukleniyor(true)
    setHata('')
    try {
      await login(email.trim().toLowerCase(), sifre)
      navigate(geriDon, { replace: true })
    } catch (err) {
      setHata(err instanceof Error ? err.message : 'Giriş yapılamadı.')
    } finally {
      setYukleniyor(false)
    }
  }

  return (
    <AuthShell
      title="Giriş Yap"
      subtitle="Hesabına giriş yap ve bağışlarını takip et."
      footer={<>Hesabın yok mu? <Link to="/kayit">Üye Ol</Link></>}
    >
      <form onSubmit={onSubmit} noValidate>
        {state?.bilgi && <p className="alert alert-success">{state.bilgi}</p>}

        <div className="field">
          <label htmlFor="email">E-posta adresi</label>
          <input
            id="email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </div>

        <div className="field">
          <label htmlFor="sifre">Şifre</label>
          <input
            id="sifre"
            type="password"
            autoComplete="current-password"
            value={sifre}
            onChange={(e) => setSifre(e.target.value)}
          />
        </div>

        <div className="forgot-row">
          <Link to="/sifremi-unuttum">Şifremi Unuttum</Link>
        </div>

        {hata && <p role="alert" className="alert alert-error">{hata}</p>}

        <button type="submit" className="primary-button btn-block btn-reset" disabled={yukleniyor}>
          {yukleniyor ? 'Giriş yapılıyor…' : 'Giriş Yap'}
        </button>
      </form>
    </AuthShell>
  )
}
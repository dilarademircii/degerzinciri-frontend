import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import AuthShell from '../components/AuthShell'
import { useAuth } from '../context/AuthContext'
import {
  AUTH_MESSAGES,
  isValidEmail,
  mapAuthError,
} from '../utils/authValidation'

export default function Login() {
  const { login, isAuthenticated } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const state = location.state as { from?: string; bilgi?: string } | null
  const geriDon = state?.from ?? '/hesabim'

  const [email, setEmail] = useState('')
  const [sifre, setSifre] = useState('')
  const [hata, setHata] = useState('')
  const [basari, setBasari] = useState('')
  const [yukleniyor, setYukleniyor] = useState(false)
  const redirectTimer = useRef<number | null>(null)

  useEffect(() => {
    return () => {
      if (redirectTimer.current !== null) {
        clearTimeout(redirectTimer.current)
      }
    }
  }, [])

  if (isAuthenticated && !basari) return <Navigate to={geriDon} replace />

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault()
    if (!email.trim() || !sifre) {
      setHata(AUTH_MESSAGES.BOS_ALAN)
      return
    }
    if (!isValidEmail(email)) {
      setHata(AUTH_MESSAGES.GECERSIZ_EPOSTA)
      return
    }
    setYukleniyor(true)
    setHata('')
    try {
      await login(email.trim().toLowerCase(), sifre)
      setBasari(AUTH_MESSAGES.BASARILI_GIRIS)
      redirectTimer.current = window.setTimeout(() => {
        navigate(geriDon, { replace: true })
      }, 900)
    } catch (err) {
      setHata(mapAuthError(err, 'login', AUTH_MESSAGES.HATALI_GIRIS))
    } finally {
      setYukleniyor(false)
    }
  }

  return (
    <AuthShell
      showTabs
      title="Giriş Yap"
      subtitle="Hesabına giriş yap ve bağışlarını takip et."
      footer={<>Hesabın yok mu? <Link to="/kayit">Üye Ol</Link></>}
    >
      <form onSubmit={onSubmit} noValidate>
        {(basari || state?.bilgi) && (
          <p className="alert alert-success">{basari || state?.bilgi}</p>
        )}

        <div className="field">
          <label htmlFor="email">E-posta adresi</label>
          <input
            id="email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value)
              setHata('')
            }}
          />
        </div>

        <div className="field">
          <label htmlFor="sifre">Şifre</label>
          <input
            id="sifre"
            type="password"
            autoComplete="current-password"
            value={sifre}
            onChange={(e) => {
              setSifre(e.target.value)
              setHata('')
            }}
          />
        </div>

        <div className="forgot-row">
          <Link to="/sifremi-unuttum">Şifremi Unuttum</Link>
        </div>

        {hata && <p role="alert" className="alert alert-error">{hata}</p>}

        <button type="submit" className="primary-button btn-block btn-reset" disabled={yukleniyor || !!basari}>
          {yukleniyor ? 'Giriş yapılıyor…' : 'Giriş Yap'}
        </button>
      </form>
    </AuthShell>
  )
}

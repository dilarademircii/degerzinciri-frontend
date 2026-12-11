import { useEffect, useState, type FormEvent } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import AuthShell from '../components/AuthShell'
import { epostaDogrula, kodTekrarGonder } from '../services/api'
import {
  AUTH_MESSAGES,
  CODE_VALIDITY_SECONDS,
  formatCountdown,
  mapAuthError,
} from '../utils/authValidation'

const TEKRAR_BEKLEME_SN = 60

export default function VerifyEmail() {
  const navigate = useNavigate()
  const location = useLocation()
  const email = (location.state as { email?: string } | null)?.email

  const [kod, setKod] = useState('')
  const [hata, setHata] = useState('')
  const [bilgi, setBilgi] = useState('')
  const [yukleniyor, setYukleniyor] = useState(false)
  const [tekrarBekleme, setTekrarBekleme] = useState(TEKRAR_BEKLEME_SN)
  const [gecerlilikSuresi, setGecerlilikSuresi] = useState(CODE_VALIDITY_SECONDS)

  useEffect(() => {
    if (tekrarBekleme <= 0) return
    const t = setTimeout(() => setTekrarBekleme((k) => k - 1), 1000)
    return () => clearTimeout(t)
  }, [tekrarBekleme])

  useEffect(() => {
    if (gecerlilikSuresi <= 0) return
    const t = setTimeout(() => setGecerlilikSuresi((s) => s - 1), 1000)
    return () => clearTimeout(t)
  }, [gecerlilikSuresi])

  if (!email) return <Navigate to="/kayit" replace />

  const suresiDoldu = gecerlilikSuresi <= 0

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault()
    if (!kod.trim()) {
      setHata(AUTH_MESSAGES.BOS_ALAN)
      return
    }
    if (suresiDoldu) {
      setHata(AUTH_MESSAGES.SURESI_DOLAN_KOD)
      return
    }
    if (!/^\d{6}$/.test(kod)) {
      setHata(AUTH_MESSAGES.YANLIS_KOD)
      return
    }
    setYukleniyor(true)
    setHata('')
    try {
      await epostaDogrula(email, kod)
      navigate('/giris', { state: { bilgi: AUTH_MESSAGES.BASARILI_KAYIT } })
    } catch (err) {
      setHata(mapAuthError(err, 'verify', AUTH_MESSAGES.YANLIS_KOD))
    } finally {
      setYukleniyor(false)
    }
  }

  const tekrarGonder = async () => {
    setHata('')
    setBilgi('')
    try {
      await kodTekrarGonder(email)
      setBilgi('Yeni doğrulama kodu e-posta adresinize gönderildi.')
      setTekrarBekleme(TEKRAR_BEKLEME_SN)
      setGecerlilikSuresi(CODE_VALIDITY_SECONDS)
      setKod('')
    } catch (err) {
      setHata(mapAuthError(err, 'verify', 'Kod tekrar gönderilemedi.'))
    }
  }

  return (
    <AuthShell
      title="E-postanı doğrula"
      subtitle={`${email} adresine 6 haneli bir doğrulama kodu gönderdik. Kod 5 dakika boyunca geçerlidir ve tek kullanımlıktır.`}
    >
      <form onSubmit={onSubmit} noValidate>
        <div className="field">
          <label htmlFor="kod">
            Doğrulama kodu ({suresiDoldu ? 'Süresi doldu' : `Kalan süre: ${formatCountdown(gecerlilikSuresi)}`})
          </label>
          <input
            id="kod"
            className="otp-input"
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={6}
            value={kod}
            onChange={(e) => {
              setKod(e.target.value.replace(/\D/g, ''))
              setHata('')
            }}
            placeholder="······"
          />
        </div>

        {(hata || suresiDoldu) && (
          <p role="alert" className="alert alert-error">
            {hata || AUTH_MESSAGES.SURESI_DOLAN_KOD}
          </p>
        )}
        {bilgi && <p className="alert alert-success">{bilgi}</p>}

        <button type="submit" className="primary-button btn-block btn-reset" disabled={yukleniyor}>
          {yukleniyor ? 'Doğrulanıyor…' : 'Onayla'}
        </button>

        <button
          type="button"
          className="secondary-button btn-block btn-reset"
          onClick={tekrarGonder}
          disabled={tekrarBekleme > 0 && !suresiDoldu}
        >
          {tekrarBekleme > 0 && !suresiDoldu
            ? `Kodu tekrar gönder (${tekrarBekleme} sn)`
            : 'Kodu tekrar gönder'}
        </button>

        <Link to="/kayit" className="back-link center-link">← Geri dön</Link>
      </form>
    </AuthShell>
  )
}

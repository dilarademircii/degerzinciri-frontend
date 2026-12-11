import { useEffect, useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import AuthShell from '../components/AuthShell'
import { sifreSifirla, sifremiUnuttum } from '../services/api'
import {
  AUTH_MESSAGES,
  CODE_VALIDITY_SECONDS,
  formatCountdown,
  isStrongPassword,
  isValidEmail,
  mapAuthError,
} from '../utils/authValidation'

const TEKRAR_BEKLEME_SN = 60

export default function ForgotPassword() {
  const navigate = useNavigate()
  const [adim, setAdim] = useState<1 | 2>(1)
  const [email, setEmail] = useState('')
  const [kod, setKod] = useState('')
  const [yeni, setYeni] = useState('')
  const [yeniTekrar, setYeniTekrar] = useState('')
  const [hata, setHata] = useState('')
  const [bilgi, setBilgi] = useState('')
  const [yukleniyor, setYukleniyor] = useState(false)
  const [tekrarBekleme, setTekrarBekleme] = useState(0)
  const [gecerlilikSuresi, setGecerlilikSuresi] = useState(CODE_VALIDITY_SECONDS)

  useEffect(() => {
    if (adim !== 2 || tekrarBekleme <= 0) return
    const t = setTimeout(() => setTekrarBekleme((k) => k - 1), 1000)
    return () => clearTimeout(t)
  }, [adim, tekrarBekleme])

  useEffect(() => {
    if (adim !== 2 || gecerlilikSuresi <= 0) return
    const t = setTimeout(() => setGecerlilikSuresi((s) => s - 1), 1000)
    return () => clearTimeout(t)
  }, [adim, gecerlilikSuresi])

  const suresiDoldu = adim === 2 && gecerlilikSuresi <= 0

  const kodIste = async (e: FormEvent) => {
    e.preventDefault()
    if (!email.trim()) {
      setHata(AUTH_MESSAGES.BOS_ALAN)
      return
    }
    if (!isValidEmail(email)) {
      setHata(AUTH_MESSAGES.GECERSIZ_EPOSTA)
      return
    }
    setYukleniyor(true)
    setHata('')
    setBilgi('')
    try {
      await sifremiUnuttum(email.trim().toLowerCase())
      setAdim(2)
      setGecerlilikSuresi(CODE_VALIDITY_SECONDS)
      setTekrarBekleme(TEKRAR_BEKLEME_SN)
    } catch (err) {
      setHata(mapAuthError(err, 'reset', 'İstek gönderilemedi.'))
    } finally {
      setYukleniyor(false)
    }
  }

  const tekrarGonder = async () => {
    setHata('')
    setBilgi('')
    try {
      await sifremiUnuttum(email.trim().toLowerCase())
      setBilgi('Yeni doğrulama kodu e-posta adresinize gönderildi.')
      setGecerlilikSuresi(CODE_VALIDITY_SECONDS)
      setTekrarBekleme(TEKRAR_BEKLEME_SN)
      setKod('')
    } catch (err) {
      setHata(mapAuthError(err, 'reset', 'Kod tekrar gönderilemedi.'))
    }
  }

  const sifirla = async (e: FormEvent) => {
    e.preventDefault()
    if (!kod.trim() || !yeni || !yeniTekrar) {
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
    if (!isStrongPassword(yeni)) {
      setHata(AUTH_MESSAGES.ZAYIF_SIFRE)
      return
    }
    if (yeni !== yeniTekrar) {
      setHata(AUTH_MESSAGES.SIFRE_UYUSMAZLIGI)
      return
    }

    setYukleniyor(true)
    setHata('')
    try {
      await sifreSifirla(email.trim().toLowerCase(), kod, yeni)
      navigate('/giris', { state: { bilgi: 'Şifreniz güncellendi. Yeni şifrenizle giriş yapabilirsiniz.' } })
    } catch (err) {
      setHata(mapAuthError(err, 'reset', 'Şifre sıfırlanamadı.'))
    } finally {
      setYukleniyor(false)
    }
  }

  return (
    <AuthShell
      title="Şifremi Unuttum"
      subtitle={
        adim === 1
          ? 'E-posta adresini gir, sana bir doğrulama kodu gönderelim.'
          : `${email.trim().toLowerCase()} adresine gönderilen 6 haneli kodu ve yeni şifreni gir. Kod 5 dakika geçerlidir.`
      }
      footer={<Link to="/giris">← Giriş ekranına dön</Link>}
    >
      {adim === 1 ? (
        <form onSubmit={kodIste} noValidate>
          <div className="field">
            <label htmlFor="email">E-posta adresi</label>
            <input
              id="email"
              type="email"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value)
                setHata('')
              }}
            />
          </div>
          {hata && <p role="alert" className="alert alert-error">{hata}</p>}
          <button type="submit" className="primary-button btn-block btn-reset" disabled={yukleniyor}>
            {yukleniyor ? 'Gönderiliyor…' : 'Kod gönder'}
          </button>
        </form>
      ) : (
        <form onSubmit={sifirla} noValidate>
          <div className="field">
            <label htmlFor="kod">
              Doğrulama kodu ({suresiDoldu ? 'Süresi doldu' : `Kalan süre: ${formatCountdown(gecerlilikSuresi)}`})
            </label>
            <input
              id="kod"
              className="otp-input"
              inputMode="numeric"
              maxLength={6}
              value={kod}
              onChange={(e) => {
                setKod(e.target.value.replace(/\D/g, ''))
                setHata('')
              }}
              placeholder="······"
            />
          </div>
          <div className="field">
            <label htmlFor="yeni">Yeni şifre</label>
            <input
              id="yeni"
              type="password"
              autoComplete="new-password"
              value={yeni}
              onChange={(e) => {
                setYeni(e.target.value)
                setHata('')
              }}
            />
          </div>
          <div className="field">
            <label htmlFor="yeniTekrar">Yeni şifre tekrar</label>
            <input
              id="yeniTekrar"
              type="password"
              autoComplete="new-password"
              value={yeniTekrar}
              onChange={(e) => {
                setYeniTekrar(e.target.value)
                setHata('')
              }}
            />
          </div>
          {(hata || suresiDoldu) && (
            <p role="alert" className="alert alert-error">
              {hata || AUTH_MESSAGES.SURESI_DOLAN_KOD}
            </p>
          )}
          {bilgi && <p className="alert alert-success">{bilgi}</p>}
          <button type="submit" className="primary-button btn-block btn-reset" disabled={yukleniyor}>
            {yukleniyor ? 'Kaydediliyor…' : 'Şifreyi güncelle'}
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
        </form>
      )}
    </AuthShell>
  )
}

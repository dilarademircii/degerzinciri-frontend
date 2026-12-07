import { useEffect, useState, type FormEvent } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import AuthShell from '../components/AuthShell'
import { epostaDogrula, kodTekrarGonder } from '../services/api'

const BEKLEME_SN = 60

export default function VerifyEmail() {
  const navigate = useNavigate()
  const location = useLocation()
  const email = (location.state as { email?: string } | null)?.email

  const [kod, setKod] = useState('')
  const [hata, setHata] = useState('')
  const [bilgi, setBilgi] = useState('')
  const [yukleniyor, setYukleniyor] = useState(false)
  const [kalan, setKalan] = useState(BEKLEME_SN)

  useEffect(() => {
    if (kalan <= 0) return
    const t = setTimeout(() => setKalan((k) => k - 1), 1000)
    return () => clearTimeout(t)
  }, [kalan])

  if (!email) return <Navigate to="/kayit" replace />

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault()
    if (!/^\d{6}$/.test(kod)) {
      setHata('Doğrulama kodu 6 haneli olmalıdır.')
      return
    }
    setYukleniyor(true)
    setHata('')
    try {
      await epostaDogrula(email, kod)
      navigate('/giris', { state: { bilgi: 'E-postanız doğrulandı. Şimdi giriş yapabilirsiniz.' } })
    } catch (err) {
      setHata(err instanceof Error ? err.message : 'Kod doğrulanamadı.')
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
      setKalan(BEKLEME_SN)
    } catch (err) {
      setHata(err instanceof Error ? err.message : 'Kod tekrar gönderilemedi.')
    }
  }

  return (
    <AuthShell
      title="E-postanı doğrula"
      subtitle={`${email} adresine 6 haneli bir doğrulama kodu gönderdik. Kodun süresi sınırlıdır.`}
    >
      <form onSubmit={onSubmit} noValidate>
        <div className="field">
          <label htmlFor="kod">Doğrulama kodu</label>
          <input
            id="kod"
            className="otp-input"
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={6}
            value={kod}
            onChange={(e) => setKod(e.target.value.replace(/\D/g, ''))}
            placeholder="······"
          />
        </div>

        {hata && <p role="alert" className="alert alert-error">{hata}</p>}
        {bilgi && <p className="alert alert-success">{bilgi}</p>}

        <button type="submit" className="primary-button btn-block btn-reset" disabled={yukleniyor}>
          {yukleniyor ? 'Doğrulanıyor…' : 'Doğrula'}
        </button>

        <button
          type="button"
          className="secondary-button btn-block btn-reset"
          onClick={tekrarGonder}
          disabled={kalan > 0}
        >
          {kalan > 0 ? `Kodu tekrar gönder (${kalan} sn)` : 'Kodu tekrar gönder'}
        </button>

        <Link to="/kayit" className="back-link center-link">← Geri dön</Link>
      </form>
    </AuthShell>
  )
}
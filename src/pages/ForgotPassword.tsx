import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import AuthShell from '../components/AuthShell'
import { sifreSifirla, sifremiUnuttum } from '../services/api'

export default function ForgotPassword() {
  const navigate = useNavigate()
  const [adim, setAdim] = useState<1 | 2>(1)
  const [email, setEmail] = useState('')
  const [kod, setKod] = useState('')
  const [yeni, setYeni] = useState('')
  const [yeniTekrar, setYeniTekrar] = useState('')
  const [hata, setHata] = useState('')
  const [yukleniyor, setYukleniyor] = useState(false)

  const kodIste = async (e: FormEvent) => {
    e.preventDefault()
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setHata('Geçerli bir e-posta adresi girin.')
      return
    }
    setYukleniyor(true)
    setHata('')
    try {
      await sifremiUnuttum(email.trim().toLowerCase())
      setAdim(2)
    } catch (err) {
      setHata(err instanceof Error ? err.message : 'İstek gönderilemedi.')
    } finally {
      setYukleniyor(false)
    }
  }

  const sifirla = async (e: FormEvent) => {
    e.preventDefault()
    if (!/^\d{6}$/.test(kod)) return setHata('Doğrulama kodu 6 haneli olmalıdır.')
    if (yeni.length < 8 || !/[A-Za-z]/.test(yeni) || !/\d/.test(yeni))
      return setHata('Şifre en az 8 karakter olmalı, harf ve rakam içermelidir.')
    if (yeni !== yeniTekrar) return setHata('Şifreler eşleşmiyor.')

    setYukleniyor(true)
    setHata('')
    try {
      await sifreSifirla(email.trim().toLowerCase(), kod, yeni)
      navigate('/giris', { state: { bilgi: 'Şifreniz güncellendi. Yeni şifrenizle giriş yapabilirsiniz.' } })
    } catch (err) {
      setHata(err instanceof Error ? err.message : 'Şifre sıfırlanamadı.')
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
          : `${email} adresine gönderilen kodu ve yeni şifreni gir.`
      }
      footer={<Link to="/giris">← Giriş ekranına dön</Link>}
    >
      {adim === 1 ? (
        <form onSubmit={kodIste} noValidate>
          <div className="field">
            <label htmlFor="email">E-posta adresi</label>
            <input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
          </div>
          {hata && <p role="alert" className="alert alert-error">{hata}</p>}
          <button type="submit" className="primary-button btn-block btn-reset" disabled={yukleniyor}>
            {yukleniyor ? 'Gönderiliyor…' : 'Kod gönder'}
          </button>
        </form>
      ) : (
        <form onSubmit={sifirla} noValidate>
          <div className="field">
            <label htmlFor="kod">Doğrulama kodu</label>
            <input
              id="kod"
              className="otp-input"
              inputMode="numeric"
              maxLength={6}
              value={kod}
              onChange={(e) => setKod(e.target.value.replace(/\D/g, ''))}
            />
          </div>
          <div className="field">
            <label htmlFor="yeni">Yeni şifre</label>
            <input id="yeni" type="password" autoComplete="new-password" value={yeni} onChange={(e) => setYeni(e.target.value)} />
          </div>
          <div className="field">
            <label htmlFor="yeniTekrar">Yeni şifre tekrar</label>
            <input id="yeniTekrar" type="password" autoComplete="new-password" value={yeniTekrar} onChange={(e) => setYeniTekrar(e.target.value)} />
          </div>
          {hata && <p role="alert" className="alert alert-error">{hata}</p>}
          <button type="submit" className="primary-button btn-block btn-reset" disabled={yukleniyor}>
            {yukleniyor ? 'Kaydediliyor…' : 'Şifreyi güncelle'}
          </button>
        </form>
      )}
    </AuthShell>
  )
}
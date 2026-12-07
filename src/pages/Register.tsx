import { useState, type ChangeEvent, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import AuthShell from '../components/AuthShell'
import { kayitOl } from '../services/api'

interface Form {
  ad: string
  soyad: string
  email: string
  telefon: string
  sifre: string
  sifreTekrar: string
  onay: boolean
}

type Errors = Partial<Record<keyof Form, string>>

const bos: Form = { ad: '', soyad: '', email: '', telefon: '', sifre: '', sifreTekrar: '', onay: false }

function dogrula(f: Form): Errors {
  const e: Errors = {}
  if (f.ad.trim().length < 2) e.ad = 'Adınızı girin.'
  if (f.soyad.trim().length < 2) e.soyad = 'Soyadınızı girin.'
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email)) e.email = 'Geçerli bir e-posta adresi girin.'
  if (!/^(\+90|0)?5\d{9}$/.test(f.telefon.replace(/[\s()-]/g, '')))
    e.telefon = 'Geçerli bir cep telefonu girin (örn. 5XX XXX XX XX).'
  if (f.sifre.length < 8) e.sifre = 'Şifre en az 8 karakter olmalıdır.'
  else if (!/[A-Za-z]/.test(f.sifre) || !/\d/.test(f.sifre))
    e.sifre = 'Şifre en az bir harf ve bir rakam içermelidir.'
  if (f.sifreTekrar !== f.sifre) e.sifreTekrar = 'Şifreler eşleşmiyor.'
  if (!f.onay) e.onay = 'Devam etmek için koşulları kabul etmelisiniz.'
  return e
}

export default function Register() {
  const navigate = useNavigate()
  const [form, setForm] = useState<Form>(bos)
  const [errors, setErrors] = useState<Errors>({})
  const [serverError, setServerError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const onChange = (e: ChangeEvent<HTMLInputElement>) => {
    const { name, value, type, checked } = e.target
    setForm((f) => ({ ...f, [name]: type === 'checkbox' ? checked : value }))
    setErrors((er) => ({ ...er, [name]: undefined }))
  }

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault()
    const found = dogrula(form)
    setErrors(found)
    if (Object.keys(found).length) return

    setSubmitting(true)
    setServerError('')
    try {
      await kayitOl({
        ad: form.ad.trim(),
        soyad: form.soyad.trim(),
        email: form.email.trim().toLowerCase(),
        telefon: form.telefon.replace(/[\s()-]/g, ''),
        sifre: form.sifre,
      })
      navigate('/dogrula', { state: { email: form.email.trim().toLowerCase() } })
    } catch (err) {
      setServerError(err instanceof Error ? err.message : 'Kayıt sırasında bir hata oluştu.')
    } finally {
      setSubmitting(false)
    }
  }

  const field = (name: keyof Form, label: string, props: Record<string, string> = {}) => (
    <div className={`field ${errors[name] ? 'has-error' : ''}`}>
      <label htmlFor={name}>{label}</label>
      <input
        id={name}
        name={name}
        value={form[name] as string}
        onChange={onChange}
        aria-invalid={!!errors[name]}
        {...props}
      />
      {errors[name] && <span className="field-error">{errors[name]}</span>}
    </div>
  )

  return (
    <AuthShell
      title="Üye Ol"
      subtitle="Birkaç adımda hesabını oluştur, iyiliğe ortak ol."
      footer={<>Zaten hesabın var mı? <Link to="/giris">Giriş Yap</Link></>}
    >
      <form onSubmit={onSubmit} noValidate>
        <div className="field-row">
          {field('ad', 'Ad', { autoComplete: 'given-name' })}
          {field('soyad', 'Soyad', { autoComplete: 'family-name' })}
        </div>
        {field('email', 'E-posta adresi', { type: 'email', autoComplete: 'email' })}
        {field('telefon', 'Telefon numarası', { type: 'tel', autoComplete: 'tel', placeholder: '5XX XXX XX XX' })}
        <div className="field-row">
          {field('sifre', 'Şifre', { type: 'password', autoComplete: 'new-password' })}
          {field('sifreTekrar', 'Şifre tekrar', { type: 'password', autoComplete: 'new-password' })}
        </div>

        <div className={`field checkbox ${errors.onay ? 'has-error' : ''}`}>
          <label>
            <input type="checkbox" name="onay" checked={form.onay} onChange={onChange} />
            <span>
              <a href="#kullanim-kosullari">Kullanım koşulları</a> ve{' '}
              <a href="#gizlilik">gizlilik politikasını</a> okudum, kabul ediyorum.
            </span>
          </label>
          {errors.onay && <span className="field-error">{errors.onay}</span>}
        </div>

        {serverError && <p role="alert" className="alert alert-error">{serverError}</p>}

        <button type="submit" className="primary-button btn-block btn-reset" disabled={submitting}>
          {submitting ? 'Kaydediliyor…' : 'Üye Ol'}
        </button>
      </form>
    </AuthShell>
  )
}
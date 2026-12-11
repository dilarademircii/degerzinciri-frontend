import { useState, type ChangeEvent, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import AuthShell from '../components/AuthShell'
import { kayitOl } from '../services/api'
import {
  AUTH_MESSAGES,
  isStrongPassword,
  isValidEmail,
  mapAuthError,
} from '../utils/authValidation'

interface Form {
  ad: string
  soyad: string
  email: string
  sifre: string
  sifreTekrar: string
  onay: boolean
}

type Errors = Partial<Record<keyof Form, string>>

const bos: Form = {
  ad: '',
  soyad: '',
  email: '',
  sifre: '',
  sifreTekrar: '',
  onay: false,
}

function dogrula(f: Form): { errors: Errors; formError: string } {
  const e: Errors = {}
  let hasEmpty = false

  if (!f.ad.trim()) {
    e.ad = AUTH_MESSAGES.BOS_ALAN
    hasEmpty = true
  }
  if (!f.soyad.trim()) {
    e.soyad = AUTH_MESSAGES.BOS_ALAN
    hasEmpty = true
  }
  if (!f.email.trim()) {
    e.email = AUTH_MESSAGES.BOS_ALAN
    hasEmpty = true
  } else if (!isValidEmail(f.email)) {
    e.email = AUTH_MESSAGES.GECERSIZ_EPOSTA
  }

  if (!f.sifre) {
    e.sifre = AUTH_MESSAGES.BOS_ALAN
    hasEmpty = true
  } else if (!isStrongPassword(f.sifre)) {
    e.sifre = AUTH_MESSAGES.ZAYIF_SIFRE
  }

  if (!f.sifreTekrar) {
    e.sifreTekrar = AUTH_MESSAGES.BOS_ALAN
    hasEmpty = true
  } else if (f.sifre && f.sifreTekrar !== f.sifre) {
    e.sifreTekrar = AUTH_MESSAGES.SIFRE_UYUSMAZLIGI
  }

  if (!f.onay) {
    e.onay = AUTH_MESSAGES.BOS_ALAN
    hasEmpty = true
  }

  return {
    errors: e,
    formError: hasEmpty ? AUTH_MESSAGES.BOS_ALAN : '',
  }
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
    setServerError('')
  }

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault()
    const { errors: found, formError } = dogrula(form)
    setErrors(found)
    if (Object.keys(found).length) {
      setServerError(formError)
      return
    }

    setSubmitting(true)
    setServerError('')
    const normalizedEmail = form.email.trim().toLowerCase()
    try {
      await kayitOl({
        ad: form.ad.trim(),
        soyad: form.soyad.trim(),
        email: normalizedEmail,
        sifre: form.sifre,
      })
      navigate('/dogrula', { state: { email: normalizedEmail } })
    } catch (err) {
      setServerError(mapAuthError(err, 'register', 'Kayıt sırasında bir hata oluştu.'))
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
      {errors[name] && errors[name] !== AUTH_MESSAGES.BOS_ALAN && (
        <span className="field-error">{errors[name]}</span>
      )}
    </div>
  )

  return (
    <AuthShell
      showTabs
      title="Üye Ol"
      subtitle="Birkaç adımda hesabını oluştur, iyiliğe ortak ol."
      footer={<>Zaten hesabın var mı? <Link to="/giris">Giriş Yap</Link></>}
    >
      <form onSubmit={onSubmit} noValidate>
        <div className="field-row">
          {field('ad', 'Ad', { autoComplete: 'given-name' })}
          {field('soyad', 'Soyad', { autoComplete: 'family-name' })}
        </div>
        {field('email', 'E-posta', { type: 'email', autoComplete: 'email' })}
        <div className="field-row">
          {field('sifre', 'Şifre', { type: 'password', autoComplete: 'new-password' })}
          {field('sifreTekrar', 'Şifre Tekrarı', { type: 'password', autoComplete: 'new-password' })}
        </div>

        <div className={`field checkbox ${errors.onay ? 'has-error' : ''}`}>
          <label>
            <input type="checkbox" name="onay" checked={form.onay} onChange={onChange} />
            <span>
              <a href="#kullanim-kosullari">Kullanım koşulları</a> ve{' '}
              <a href="#gizlilik">gizlilik politikasını</a> okudum, kabul ediyorum.
            </span>
          </label>
        </div>

        {serverError && <p role="alert" className="alert alert-error">{serverError}</p>}

        <button type="submit" className="primary-button btn-block btn-reset" disabled={submitting}>
          {submitting ? 'Onaylanıyor…' : 'Onayla'}
        </button>
      </form>
    </AuthShell>
  )
}

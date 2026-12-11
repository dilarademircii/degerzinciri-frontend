import { ApiError } from '../services/api'

export const AUTH_MESSAGES = {
  BOS_ALAN: 'Lütfen tüm zorunlu alanları doldurunuz.',
  GECERSIZ_EPOSTA: 'Geçerli bir e-posta adresi giriniz.',
  KAYITLI_EPOSTA: 'Bu e-posta adresi zaten kayıtlı.',
  SIFRE_UYUSMAZLIGI: 'Şifreler eşleşmiyor.',
  ZAYIF_SIFRE:
    'Şifreniz en az 8 karakter, bir büyük harf, bir küçük harf ve bir rakam içermelidir.',
  YANLIS_KOD: 'Girdiğiniz kod hatalı.',
  SURESI_DOLAN_KOD: 'Kodun süresi doldu. Yeni kod talep ediniz.',
  BASARILI_KAYIT: 'Üyeliğiniz başarıyla oluşturuldu.',
  HATALI_GIRIS: 'E-posta adresi veya şifre hatalı.',
  BASARILI_GIRIS: 'Giriş işleminiz başarılı.',
} as const

export const CODE_VALIDITY_SECONDS = 5 * 60

export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
}

export function isStrongPassword(password: string): boolean {
  return (
    password.length >= 8 &&
    /[A-Z]/.test(password) &&
    /[a-z]/.test(password) &&
    /\d/.test(password)
  )
}

export function formatCountdown(totalSeconds: number): string {
  const safe = Math.max(0, totalSeconds)
  const mins = Math.floor(safe / 60)
  const secs = safe % 60
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`
}

export function mapAuthError(
  err: unknown,
  context: 'register' | 'verify' | 'login' | 'reset',
  fallback: string
): string {
  if (!(err instanceof ApiError)) {
    return err instanceof Error ? err.message : fallback
  }

  if (err.status === 0) return err.message

  const lower = err.message.toLowerCase()

  if (context === 'register') {
    if (
      err.status === 409 ||
      lower.includes('zaten') ||
      lower.includes('kayıtlı') ||
      lower.includes('exists') ||
      lower.includes('duplicate')
    ) {
      return AUTH_MESSAGES.KAYITLI_EPOSTA
    }
  }

  if (context === 'verify' || context === 'reset') {
    if (
      lower.includes('süre') ||
      lower.includes('doldu') ||
      lower.includes('expired') ||
      err.status === 410
    ) {
      return AUTH_MESSAGES.SURESI_DOLAN_KOD
    }
    if (
      lower.includes('hatalı') ||
      lower.includes('yanlış') ||
      lower.includes('geçersiz') ||
      lower.includes('invalid') ||
      err.status === 400
    ) {
      return AUTH_MESSAGES.YANLIS_KOD
    }
  }

  if (context === 'login') {
    if (err.status === 401 || err.status === 400 || err.status === 403) {
      if (lower.includes('doğrulan') || lower.includes('aktif')) {
        return err.message
      }
      return AUTH_MESSAGES.HATALI_GIRIS
    }
  }

  return err.message || fallback
}

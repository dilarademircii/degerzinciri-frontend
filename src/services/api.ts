export const API_BASE_URL: string =
  import.meta.env.VITE_API_URL ?? 'http://localhost:8081/api'

export const ENDPOINTS = {
  kampanyalar: '/kampanyalar', // mevcut, çalışıyor
  kampanyaDetay: (id: number | string) => `/kampanyalar/${id}`, // DOĞRULANMADI
  kayit: '/auth/kayit', // DOĞRULANMADI
  epostaDogrula: '/auth/eposta-dogrula', // DOĞRULANMADI
  kodTekrarGonder: '/auth/kod-tekrar-gonder', // DOĞRULANMADI
  giris: '/auth/giris', // DOĞRULANMADI
  sifreUnuttum: '/auth/sifremi-unuttum', // DOĞRULANMADI
  sifreSifirla: '/auth/sifre-sifirla', // DOĞRULANMADI
  profil: '/kullanicilar/ben', // DOĞRULANMADI
  bagisYap: '/bagislar', // DOĞRULANMADI
  bagisGecmisi: '/bagislar/benim', // DOĞRULANMADI
} as const

export interface Kampanya {
  id: number
  baslik: string
  aciklama: string
  hedefTutar: number
  paraBirimi: string
  durum: string
  kurumId: number
  kurumAdi: string
  toplamBagisTutari: number
  baslangicTarihi: string
  bitisTarihi: string
  olusturmaTarihi: string
  cuzdanAdresi?: string
}

export interface KayitIstegi {
  ad: string
  soyad: string
  email: string
  telefon: string
  sifre: string
}

export interface Kullanici {
  id?: number
  ad: string
  soyad: string
  email: string
  telefon?: string
  cuzdanAdresi?: string
  rol?: string
}

export interface GirisCevabi {
  token: string
  kullanici?: Kullanici
}

export interface Bagis {
  id: number
  kampanyaId: number
  kampanyaBaslik: string
  tutar: number
  paraBirimi: string
  durum: string
  islemHash: string
  olusturmaTarihi: string
}

export interface BagisIstegi {
  kampanyaId: number
  tutar: number
  paraBirimi: string
  cuzdanAdresi: string
  islemHash: string
}

const TOKEN_KEY = 'dz_token'

export const tokenStore = {
  get: () => {
    try {
      return localStorage.getItem(TOKEN_KEY)
    } catch {
      return null
    }
  },
  set: (token: string) => {
    try {
      localStorage.setItem(TOKEN_KEY, token)
    } catch {
      /* noop */
    }
  },
  clear: () => {
    try {
      localStorage.removeItem(TOKEN_KEY)
    } catch {
      /* noop */
    }
  },
}

let onUnauthorized: (() => void) | null = null
export const setUnauthorizedHandler = (fn: (() => void) | null) => {
  onUnauthorized = fn
}

export class ApiError extends Error {
  status: number
  constructor(message: string, status: number) {
    super(message)
    this.status = status
  }
}

async function request<T>(
  path: string,
  options: { method?: string; body?: unknown; auth?: boolean } = {}
): Promise<T> {
  const { method = 'GET', body, auth = false } = options
  const headers: Record<string, string> = { Accept: 'application/json' }
  if (body !== undefined) headers['Content-Type'] = 'application/json'

  if (auth) {
    const token = tokenStore.get()
    if (token) headers.Authorization = `Bearer ${token}`
  }

  let response: Response
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    })
  } catch {
    throw new ApiError(
      'Sunucuya ulaşılamadı. Backend çalışıyor mu ve CORS izni var mı?',
      0
    )
  }

  if (response.status === 401 && auth) onUnauthorized?.()

  if (!response.ok) {
    let message = `İstek başarısız (HTTP ${response.status})`
    try {
      const data = await response.json()
      message = data.mesaj ?? data.message ?? data.error ?? message
    } catch {
      /* gövde JSON değil */
    }
    throw new ApiError(message, response.status)
  }

  if (response.status === 204) return undefined as T
  const text = await response.text()
  return (text ? JSON.parse(text) : undefined) as T
}

export function kampanyalariGetir(): Promise<Kampanya[]> {
  return request<Kampanya[]>(ENDPOINTS.kampanyalar)
}

export async function kampanyaGetir(id: number | string): Promise<Kampanya> {
  try {
    return await request<Kampanya>(ENDPOINTS.kampanyaDetay(id))
  } catch (err) {
    if (err instanceof ApiError && (err.status === 404 || err.status === 405)) {
      const list = await kampanyalariGetir()
      const found = list.find((k) => String(k.id) === String(id))
      if (found) return found
      throw new ApiError('Kampanya bulunamadı.', 404)
    }
    throw err
  }
}

export const kayitOl = (data: KayitIstegi) =>
  request<void>(ENDPOINTS.kayit, { method: 'POST', body: data })

export const epostaDogrula = (email: string, kod: string) =>
  request<void>(ENDPOINTS.epostaDogrula, { method: 'POST', body: { email, kod } })

export const kodTekrarGonder = (email: string) =>
  request<void>(ENDPOINTS.kodTekrarGonder, { method: 'POST', body: { email } })

export const girisYap = (email: string, sifre: string) =>
  request<GirisCevabi>(ENDPOINTS.giris, { method: 'POST', body: { email, sifre } })

export const sifremiUnuttum = (email: string) =>
  request<void>(ENDPOINTS.sifreUnuttum, { method: 'POST', body: { email } })

export const sifreSifirla = (email: string, kod: string, yeniSifre: string) =>
  request<void>(ENDPOINTS.sifreSifirla, {
    method: 'POST',
    body: { email, kod, yeniSifre },
  })

export const profilGetir = () =>
  request<Kullanici>(ENDPOINTS.profil, { auth: true })

export const bagisKaydet = (data: BagisIstegi) =>
  request<Bagis>(ENDPOINTS.bagisYap, { method: 'POST', body: data, auth: true })

export const bagisGecmisiGetir = () =>
  request<Bagis[]>(ENDPOINTS.bagisGecmisi, { auth: true })
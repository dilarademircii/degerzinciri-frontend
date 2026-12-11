export const API_BASE_URL: string =
  import.meta.env.VITE_API_URL ?? 'http://localhost:8081/api'

export const ENDPOINTS = {
  kampanyalar: '/kampanyalar',
  kampanyaDetay: (id: number | string) => `/kampanyalar/${id}`,
  kayit: '/auth/kayit',
  epostaDogrula: '/auth/eposta-dogrula',
  kodTekrarGonder: '/auth/kod-tekrar-gonder',
  giris: '/auth/giris',
  sifreUnuttum: '/auth/sifremi-unuttum',
  sifreSifirla: '/auth/sifre-sifirla',
  profil: '/kullanicilar/profil',
  kullaniciCuzdanlari: (kullaniciId: number | string) => `/cuzdanlar/kullanici/${kullaniciId}`,
  cuzdanEkle: (kullaniciId: number | string) => `/cuzdanlar/kullanici/${kullaniciId}`,
  cuzdanNonce: '/cuzdanlar/nonce',
  cuzdanImzaDogrula: '/cuzdanlar/imza-dogrula',
  bagisYap: '/bagislar',
  bagisDogrula: (id: number | string, transactionHash: string) =>
    `/bagislar/${id}/blockchain-dogrula?transactionHash=${encodeURIComponent(transactionHash)}`,
  bagisGecmisi: '/bagislar/benim',
  seffaflikOzeti: (kampanyaId: number | string) => `/seffaflik/kampanya/${kampanyaId}`,
  harcamalar: '/harcamalar',
  teslimler: '/teslimler',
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
  telefon?: string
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

export interface Cuzdan {
  id: number
  cuzdanAdresi: string
  durum: string
  agAdi?: string
}

export interface GirisCevabi {
  token: string
  kullanici?: Kullanici
}

function extractToken(raw: Record<string, unknown>): string | undefined {
  const nested =
    typeof raw.data === 'object' && raw.data !== null
      ? (raw.data as Record<string, unknown>)
      : undefined
  const candidates = [
    raw.token,
    raw.accessToken,
    raw.access_token,
    raw.jwt,
    nested?.token,
    nested?.accessToken,
    nested?.access_token,
    nested?.jwt,
  ]
  return candidates.find((v): v is string => typeof v === 'string' && v.trim().length > 0)
}

export interface Bagis {
  id: number
  kampanyaId: number
  kampanyaBasligi: string
  tutar: number
  paraBirimi: string
  durum: string
  cuzdanId?: number
  cuzdanAdresi?: string
  transactionHash?: string | null
  olusturmaTarihi: string
}

export interface BagisOlusturIstegi {
  kampanyaId: number
  cuzdanId: number
  tutar: number
  paraBirimi: string
}

interface SpringPage<T> {
  content: T[]
}

const TOKEN_KEY = 'dz_token'

export const tokenStore = {
  get: () => {
    try {
      const val = localStorage.getItem(TOKEN_KEY)
      if (!val || val === 'undefined' || val === 'null') return null
      return val
    } catch {
      return null
    }
  },
  set: (token: string) => {
    if (!token || token === 'undefined' || token === 'null') return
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
      'Backend sunucusuna bağlanılamadı. Sunucunun çalıştığından emin olun.',
      0
    )
  }

  if (response.status === 401 && auth) onUnauthorized?.()

  if (!response.ok) {
    let message =
      response.status === 429
        ? 'Sunucu veya blockchain ağı yoğun (429 Too Many Requests). Lütfen biraz bekleyin.'
        : `İstek başarısız (HTTP ${response.status})`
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

export const girisYap = async (email: string, sifre: string): Promise<GirisCevabi> => {
  const raw = await request<Record<string, unknown>>(ENDPOINTS.giris, {
    method: 'POST',
    body: { email, sifre },
  })
  const token = raw ? extractToken(raw) : undefined
  if (!token) {
    throw new ApiError('Sunucudan geçerli bir erişim tokenı alınamadı.', 500)
  }
  const nested =
    typeof raw.data === 'object' && raw.data !== null
      ? (raw.data as Record<string, unknown>)
      : undefined
  const kullanici = (raw.kullanici ?? raw.user ?? nested?.kullanici ?? nested?.user) as
    | Kullanici
    | undefined
  return { token, kullanici }
}

export const sifremiUnuttum = (email: string) =>
  request<void>(ENDPOINTS.sifreUnuttum, { method: 'POST', body: { email } })

export const sifreSifirla = (email: string, kod: string, yeniSifre: string) =>
  request<void>(ENDPOINTS.sifreSifirla, {
    method: 'POST',
    body: { email, kod, yeniSifre },
  })

export const profilGetir = () =>
  request<Kullanici>(ENDPOINTS.profil, { auth: true })

export const kullaniciCuzdanlariniGetir = (kullaniciId: number) =>
  request<Cuzdan[]>(ENDPOINTS.kullaniciCuzdanlari(kullaniciId), { auth: true })

export const cuzdanEkle = (kullaniciId: number, cuzdanAdresi: string) =>
  request<Cuzdan>(ENDPOINTS.cuzdanEkle(kullaniciId), {
    method: 'POST',
    body: { cuzdanAdresi, agAdi: 'Sepolia' },
    auth: true,
  })

export const cuzdanNonceAl = (cuzdanAdresi: string) =>
  request<{ nonce: string }>(ENDPOINTS.cuzdanNonce, {
    method: 'POST',
    body: { cuzdanAdresi },
    auth: true,
  })

export const cuzdanImzaDogrula = (
  cuzdanAdresi: string,
  imzalananMesaj: string,
  imza: string
) =>
  request<{ token: string }>(ENDPOINTS.cuzdanImzaDogrula, {
    method: 'POST',
    body: { cuzdanAdresi, imzalananMesaj, imza },
    auth: true,
  })

export const bagisOlustur = (data: BagisOlusturIstegi) =>
  request<Bagis>(ENDPOINTS.bagisYap, { method: 'POST', body: data, auth: true })

export const bagisBlockchainDogrula = (bagisId: number, transactionHash: string) =>
  request<Bagis>(ENDPOINTS.bagisDogrula(bagisId, transactionHash), {
    method: 'POST',
    auth: true,
  })

export type HarcamaKategorisi = 'GIDA' | 'EGITIM' | 'SAGLIK' | 'DIGER'
export type TeslimDurumu = 'HAZIRLANIYOR' | 'DAGITIMDA' | 'TESLIM_EDILDI'

export interface HarcamaKaydi {
  id: number
  baslik: string
  aciklama: string
  tutar: number
  paraBirimi: string
  durum: string
  kategori: HarcamaKategorisi
  kampanyaId: number
  olusturmaTarihi: string
}

export interface TeslimKaydi {
  id: number
  kampanyaId: number
  durum: TeslimDurumu
  aciklama: string
  teslimTarihi?: string | null
  kanitDosyaAdi?: string | null
  kanitHash?: string | null
  transactionHash?: string | null
  olusturmaTarihi: string
}

export interface KategoriDagilimi {
  kategori: HarcamaKategorisi
  toplamTutar: number
  adet: number
}

export interface BlockchainIslemOzet {
  id: number
  transactionHash: string
  islemTuru: string
  durum: string
  tutar: number
  olusturmaTarihi: string
}

export interface SeffaflikOzeti {
  kampanyaId: number
  kampanyaBasligi: string
  paraBirimi: string
  toplamBagis: number
  toplamHarcama: number
  kalanBagis: number
  kategoriDagilimi: KategoriDagilimi[]
  harcamalar: HarcamaKaydi[]
  teslimler: TeslimKaydi[]
  blockchainIslemleri?: BlockchainIslemOzet[]
}

export const seffaflikOzetiGetir = (kampanyaId: number | string) =>
  request<SeffaflikOzeti>(ENDPOINTS.seffaflikOzeti(kampanyaId))

export const harcamaOlustur = (data: {
  baslik: string
  aciklama: string
  tutar: number
  paraBirimi: string
  kampanyaId: number
  tedarikciId: number
  kategori: HarcamaKategorisi
}) => request<HarcamaKaydi>(ENDPOINTS.harcamalar, { method: 'POST', body: data, auth: true })

export const teslimOlustur = (data: {
  kampanyaId: number
  durum: TeslimDurumu
  aciklama: string
  kanitDosyaAdi?: string
  kanitOzeti?: string
}) => request<TeslimKaydi>(ENDPOINTS.teslimler, { method: 'POST', body: data, auth: true })

export const bagisGecmisiGetir = async (): Promise<Bagis[]> => {
  const res = await request<SpringPage<Bagis> | Bagis[]>(ENDPOINTS.bagisGecmisi, {
    auth: true,
  })
  if (Array.isArray(res)) return res
  return res?.content ?? []
}

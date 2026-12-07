export const formatAmount = (amount: number, currency: string) =>
  `${new Intl.NumberFormat('tr-TR', { maximumFractionDigits: 4 }).format(amount)} ${currency}`

export const getPercent = (collected: number, target: number) => {
  if (target <= 0) return 0
  return Math.min(Math.round((collected / target) * 100), 100)
}

export const formatDate = (value?: string) => {
  if (!value) return '—'
  const d = new Date(value)
  return Number.isNaN(d.getTime())
    ? '—'
    : d.toLocaleDateString('tr-TR', { day: '2-digit', month: 'long', year: 'numeric' })
}

export const formatDateTime = (value?: string) => {
  if (!value) return '—'
  const d = new Date(value)
  return Number.isNaN(d.getTime())
    ? '—'
    : d.toLocaleString('tr-TR', { dateStyle: 'medium', timeStyle: 'short' })
}

export const durumEtiketi = (durum: string) => {
  const map: Record<string, string> = {
    AKTIF: 'Aktif',
    TAMAMLANDI: 'Tamamlandı',
    PASIF: 'Pasif',
    BEKLEMEDE: 'Beklemede',
    ONAYLANDI: 'Onaylandı',
    BASARISIZ: 'Başarısız',
  }
  return map[durum] ?? durum
}
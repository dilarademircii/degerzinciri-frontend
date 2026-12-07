import { useMemo, useState } from 'react'
import CampaignCard from '../components/CampaignCard'
import { useCampaigns } from '../hooks/useCampaigns'

type Filtre = 'AKTIF' | 'TUMU'
type Siralama = 'yeni' | 'ilerleme' | 'hedef'

export default function Campaigns() {
  const { campaigns, loading, error } = useCampaigns()
  const [arama, setArama] = useState('')
  const [filtre, setFiltre] = useState<Filtre>('AKTIF')
  const [siralama, setSiralama] = useState<Siralama>('yeni')

  const liste = useMemo(() => {
    const q = arama.trim().toLocaleLowerCase('tr-TR')
    return campaigns
      .filter((c) => (filtre === 'AKTIF' ? c.durum === 'AKTIF' : true))
      .filter(
        (c) =>
          !q ||
          c.baslik.toLocaleLowerCase('tr-TR').includes(q) ||
          c.kurumAdi?.toLocaleLowerCase('tr-TR').includes(q)
      )
      .sort((a, b) => {
        if (siralama === 'ilerleme') {
          const pa = a.hedefTutar > 0 ? a.toplamBagisTutari / a.hedefTutar : 0
          const pb = b.hedefTutar > 0 ? b.toplamBagisTutari / b.hedefTutar : 0
          return pb - pa
        }
        if (siralama === 'hedef') return b.hedefTutar - a.hedefTutar
        return (b.olusturmaTarihi ?? '').localeCompare(a.olusturmaTarihi ?? '')
      })
  }, [campaigns, arama, filtre, siralama])

  return (
    <section className="campaign-section">
      <div className="section-heading">
        <div>
          <span className="section-kicker">İYİLİĞE ORTAK OL</span>
          <h2>Kampanyalar</h2>
          <p>Desteklemek istediğin kampanyayı seç, bağışının izini zincirde sür.</p>
        </div>
      </div>

      <div className="filter-bar">
        <input
          type="search"
          placeholder="Kampanya veya kurum ara..."
          value={arama}
          onChange={(e) => setArama(e.target.value)}
          aria-label="Kampanya ara"
        />
        <select value={filtre} onChange={(e) => setFiltre(e.target.value as Filtre)} aria-label="Durum filtresi">
          <option value="AKTIF">Yalnızca aktif</option>
          <option value="TUMU">Tümü</option>
        </select>
        <select value={siralama} onChange={(e) => setSiralama(e.target.value as Siralama)} aria-label="Sıralama">
          <option value="yeni">En yeni</option>
          <option value="ilerleme">İlerlemeye göre</option>
          <option value="hedef">Hedef tutara göre</option>
        </select>
      </div>

      {loading && <p className="page-message">Kampanyalar yükleniyor...</p>}
      {!loading && error && (
        <p role="alert" className="alert alert-error">
          Kampanyalar yüklenirken bir hata oluştu: {error}
        </p>
      )}
      {!loading && !error && liste.length === 0 && (
        <p className="page-message">Aramanıza uygun kampanya bulunamadı.</p>
      )}
      {!loading && !error && liste.length > 0 && (
        <div className="campaign-grid">
          {liste.map((c) => (
            <CampaignCard key={c.id} campaign={c} />
          ))}
        </div>
      )}
    </section>
  )
}
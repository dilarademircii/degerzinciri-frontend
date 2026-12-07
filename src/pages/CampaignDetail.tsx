import { useEffect, useState, type FormEvent } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import {
  bagisKaydet,
  kampanyaGetir,
  type Bagis,
  type Kampanya,
} from '../services/api'
import {
  SEPOLIA_EXPLORER,
  bagisGonder,
  cuzdanBagla,
  kisalt,
  metaMaskVarMi,
} from '../services/wallet'
import { durumEtiketi, formatAmount, formatDate, getPercent } from '../utils/format'

type Adim = 'tutar' | 'kontrol' | 'isleniyor' | 'sonuc'

const HAZIR_TUTARLAR = ['0.01', '0.05', '0.1', '0.5']

const VARSAYILAN_ADRES: string | undefined = import.meta.env.VITE_DONATION_ADDRESS

export default function CampaignDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const location = useLocation()
  const { isAuthenticated } = useAuth()

  const [campaign, setCampaign] = useState<Kampanya | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const [adim, setAdim] = useState<Adim>('tutar')
  const [tutar, setTutar] = useState('0.05')
  const [hata, setHata] = useState('')
  const [sonuc, setSonuc] = useState<{ hash: string; kayit?: Bagis; dogrulamaHatasi?: string } | null>(null)

  useEffect(() => {
    if (!id) return
    kampanyaGetir(id)
      .then(setCampaign)
      .catch((err: Error) => setError(err.message))
      .finally(() => setLoading(false))
  }, [id])

  if (loading) return <p className="page-message">Kampanya yükleniyor...</p>
  if (error || !campaign) {
    return (
      <section className="detail-section">
        <p role="alert" className="alert alert-error">{error || 'Kampanya bulunamadı.'}</p>
        <Link to="/kampanyalar" className="text-link">← Kampanyalara dön</Link>
      </section>
    )
  }

  const percent = getPercent(campaign.toplamBagisTutari, campaign.hedefTutar)
  const kalan = Math.max(campaign.hedefTutar - campaign.toplamBagisTutari, 0)
  const aktif = campaign.durum === 'AKTIF'
  const hedefAdres = campaign.cuzdanAdresi ?? VARSAYILAN_ADRES

  const bagisaBasla = () => {
    if (!isAuthenticated) {
      navigate('/giris', { state: { from: location.pathname } })
      return
    }
    setAdim('tutar')
    document.getElementById('bagis-paneli')?.scrollIntoView({ behavior: 'smooth' })
  }

  const tutarKontrol = (e: FormEvent) => {
    e.preventDefault()
    const n = Number(tutar.replace(',', '.'))
    if (!Number.isFinite(n) || n <= 0) {
      setHata('Lütfen sıfırdan büyük geçerli bir tutar girin.')
      return
    }
    setHata('')
    setAdim('kontrol')
  }

  const bagisiOnayla = async () => {
    setHata('')
    if (!hedefAdres) {
      setHata(
        'Bağış alıcı adresi tanımlı değil. .env dosyasına VITE_DONATION_ADDRESS ekleyin veya backend kampanya yanıtına cuzdanAdresi alanı ekleyin.'
      )
      return
    }
    if (!metaMaskVarMi()) {
      setHata('MetaMask bulunamadı. Lütfen MetaMask eklentisini kurup sayfayı yenileyin.')
      return
    }

    setAdim('isleniyor')
    let hash = ''
    let from = ''
    try {
      from = await cuzdanBagla()
      hash = await bagisGonder(from, hedefAdres, tutar)
    } catch (err) {
      setHata(err instanceof Error ? err.message : 'İşlem MetaMask üzerinden tamamlanamadı.')
      setAdim('kontrol')
      return
    }

    try {
      const kayit = await bagisKaydet({
        kampanyaId: campaign.id,
        tutar: Number(tutar.replace(',', '.')),
        paraBirimi: campaign.paraBirimi,
        cuzdanAdresi: from,
        islemHash: hash,
      })
      setSonuc({ hash, kayit })
    } catch (err) {
      setSonuc({
        hash,
        dogrulamaHatasi:
          err instanceof Error ? err.message : 'Backend doğrulaması yapılamadı.',
      })
    }
    setAdim('sonuc')
  }

  return (
    <section className="detail-section">
      <Link to="/kampanyalar" className="back-link">← Kampanyalara dön</Link>

      <div className="detail-grid">
        <div className="detail-main">
          <div className="detail-hero campaign-image--placeholder">
            <span className="campaign-image-heart">♡</span>
            <span className={`status-badge status-${campaign.durum.toLowerCase()}`}>
              {durumEtiketi(campaign.durum)}
            </span>
          </div>

          <h1>{campaign.baslik}</h1>
          <p className="detail-org">Düzenleyen: <strong>{campaign.kurumAdi}</strong></p>
          <p className="detail-description">{campaign.aciklama}</p>

          <dl className="detail-facts">
            <div><dt>Başlangıç</dt><dd>{formatDate(campaign.baslangicTarihi)}</dd></div>
            <div><dt>Bitiş</dt><dd>{formatDate(campaign.bitisTarihi)}</dd></div>
            <div><dt>Para birimi</dt><dd>{campaign.paraBirimi}</dd></div>
            <div><dt>Durum</dt><dd>{durumEtiketi(campaign.durum)}</dd></div>
          </dl>
        </div>

        <aside className="detail-side" id="bagis-paneli">
          <div className="side-card">
            <strong className="side-collected">
              {formatAmount(campaign.toplamBagisTutari, campaign.paraBirimi)}
            </strong>
            <span className="side-target">
              Hedef: {formatAmount(campaign.hedefTutar, campaign.paraBirimi)}
            </span>

            <div className="progress-track" role="progressbar" aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100}>
              <div style={{ width: `${percent}%` }} />
            </div>

            <div className="side-stats">
              <span>%{percent} tamamlandı</span>
              <span>Kalan: {formatAmount(kalan, campaign.paraBirimi)}</span>
            </div>

            {!aktif && (
              <p className="alert alert-info">Bu kampanya şu anda bağış kabul etmiyor.</p>
            )}

            {aktif && adim === 'tutar' && (
              <form onSubmit={tutarKontrol} className="donate-form">
                {!isAuthenticated ? (
                  <>
                    <p className="form-hint">Bağış yapmak için hesabınıza giriş yapmalısınız.</p>
                    <button type="button" className="primary-button btn-block btn-reset" onClick={bagisaBasla}>
                      Giriş yap ve bağış yap
                    </button>
                  </>
                ) : (
                  <>
                    <label htmlFor="tutar">Bağış tutarı ({campaign.paraBirimi})</label>
                    <input
                      id="tutar"
                      inputMode="decimal"
                      value={tutar}
                      onChange={(e) => setTutar(e.target.value)}
                    />
                    <div className="preset-row">
                      {HAZIR_TUTARLAR.map((t) => (
                        <button
                          type="button"
                          key={t}
                          className={`chip ${tutar === t ? 'chip-active' : ''}`}
                          onClick={() => setTutar(t)}
                        >
                          {t}
                        </button>
                      ))}
                    </div>
                    {hata && <p role="alert" className="alert alert-error">{hata}</p>}
                    <button type="submit" className="primary-button btn-block btn-reset">
                      Devam et
                    </button>
                  </>
                )}
              </form>
            )}

            {aktif && adim === 'kontrol' && (
              <div className="donate-form">
                <h4>Bağış bilgilerini kontrol edin</h4>
                <ul className="review-list">
                  <li><span>Kampanya</span><strong>{campaign.baslik}</strong></li>
                  <li><span>Tutar</span><strong>{formatAmount(Number(tutar.replace(',', '.')), campaign.paraBirimi)}</strong></li>
                  <li><span>Ağ</span><strong>Ethereum Sepolia</strong></li>
                  {hedefAdres && <li><span>Alıcı</span><strong>{kisalt(hedefAdres)}</strong></li>}
                </ul>
                <p className="form-hint">
                  Onayladığınızda MetaMask açılır; işlemi orada imzalarsınız. Özel anahtarınıza
                  uygulama erişmez.
                </p>
                {hata && <p role="alert" className="alert alert-error">{hata}</p>}
                <button type="button" className="primary-button btn-block btn-reset" onClick={bagisiOnayla}>
                  MetaMask ile bağışı onayla
                </button>
                <button type="button" className="secondary-button btn-block btn-reset" onClick={() => setAdim('tutar')}>
                  Geri dön
                </button>
              </div>
            )}

            {adim === 'isleniyor' && (
              <div className="donate-form center">
                <div className="spinner" aria-hidden="true" />
                <p>İşlem MetaMask üzerinde onay bekliyor veya zincire yazılıyor…</p>
                <small>Bu pencereyi kapatmayın.</small>
              </div>
            )}

            {adim === 'sonuc' && sonuc && (
              <div className="donate-form">
                {sonuc.kayit ? (
                  <p className="alert alert-success">
                    Bağışınız alındı. Durum: <strong>{durumEtiketi(sonuc.kayit.durum)}</strong>
                  </p>
                ) : (
                  <p className="alert alert-warning">
                    İşlem blokzincire gönderildi ancak backend doğrulaması tamamlanamadı:{' '}
                    {sonuc.dogrulamaHatasi}. İşlem hash'iniz aşağıda; Hesabım sayfasından
                    durumu takip edebilirsiniz.
                  </p>
                )}
                <div className="hash-box">
                  <span>İşlem hash</span>
                  <code>{sonuc.hash}</code>
                  <a href={`${SEPOLIA_EXPLORER}/tx/${sonuc.hash}`} target="_blank" rel="noreferrer">
                    Etherscan'de görüntüle ↗
                  </a>
                </div>
                <Link to="/hesabim" className="primary-button btn-block">Bağış geçmişime git</Link>
              </div>
            )}
          </div>
        </aside>
      </div>
    </section>
  )
}
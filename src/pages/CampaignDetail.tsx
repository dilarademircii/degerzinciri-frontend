import { useEffect, useState, type FormEvent } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import {
  bagisBlockchainDogrula,
  bagisOlustur,
  cuzdanEkle,
  cuzdanImzaDogrula,
  cuzdanNonceAl,
  harcamaOlustur,
  kampanyaGetir,
  kullaniciCuzdanlariniGetir,
  profilGetir,
  seffaflikOzetiGetir,
  teslimOlustur,
  tokenStore,
  type Bagis,
  type HarcamaKategorisi,
  type Kampanya,
  type SeffaflikOzeti,
  type TeslimDurumu,
} from '../services/api'
import {
  SEPOLIA_CONTRACT_ADDRESS,
  SEPOLIA_EXPLORER,
  bagisSozlesmesineGonder,
  bakiyeVeGasKontrolEt,
  cuzdanBagla,
  encodeBagisYapData,
  ethToWei,
  islemMakbuzunuBekle,
  kisalt,
  mesajImzala,
  metaMaskVarMi,
  sepoliaAginaGec,
} from '../services/wallet'
import { durumEtiketi, formatAmount, formatDate, getPercent } from '../utils/format'

type Adim = 'tutar' | 'kontrol' | 'isleniyor' | 'sonuc'

const HAZIR_TUTARLAR = ['0.01', '0.05', '0.1', '0.5']
const MIN_BAGIS_ETH = 0.01

export default function CampaignDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const location = useLocation()
  const { user, isAuthenticated } = useAuth()

  const [campaign, setCampaign] = useState<Kampanya | null>(null)
  const [seffaflik, setSeffaflik] = useState<SeffaflikOzeti | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const [teslimDurum, setTeslimDurum] = useState<TeslimDurumu>('HAZIRLANIYOR')
  const [teslimAciklama, setTeslimAciklama] = useState('')
  const [teslimKanitOzeti, setTeslimKanitOzeti] = useState('')
  const [teslimMesaj, setTeslimMesaj] = useState('')

  const [harcamaBaslik, setHarcamaBaslik] = useState('')
  const [harcamaAciklama, setHarcamaAciklama] = useState('')
  const [harcamaTutar, setHarcamaTutar] = useState('')
  const [harcamaKategori, setHarcamaKategori] = useState<HarcamaKategorisi>('GIDA')
  const [harcamaTedarikciId, setHarcamaTedarikciId] = useState('1')
  const [harcamaMesaj, setHarcamaMesaj] = useState('')

  const [adim, setAdim] = useState<Adim>('tutar')
  const [tutar, setTutar] = useState('')
  const [hata, setHata] = useState('')
  const [islemDurumu, setIslemDurumu] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [bekleyenBagis, setBekleyenBagis] = useState<{ id: number; tutar: number } | null>(null)
  const [sonuc, setSonuc] = useState<{
    hash: string
    bagisId?: number
    kayit?: Bagis
    dogrulamaHatasi?: string
  } | null>(null)

  useEffect(() => {
    if (!id) return
    kampanyaGetir(id)
      .then((c) => {
        setCampaign(c)
        return seffaflikOzetiGetir(id).then(setSeffaflik).catch(() => {})
      })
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
  const temizTutar = tutar.trim().replace(',', '.')
  const sayisalTutar = Number(temizTutar)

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
    if (!Number.isFinite(sayisalTutar) || sayisalTutar < MIN_BAGIS_ETH) {
      setHata(`Bağış tutarı en az ${MIN_BAGIS_ETH} ETH olmalıdır.`)
      return
    }
    try {
      ethToWei(temizTutar)
    } catch (err) {
      setHata(err instanceof Error ? err.message : 'Geçerli bir tutar girin.')
      return
    }
    setHata('')
    setAdim('kontrol')
  }

  const dogrulanmisCuzdaniHazirla = async (adres: string): Promise<number> => {
    const aktifKullanici = user?.id ? user : await profilGetir()
    if (!aktifKullanici.id) {
      throw new Error('Kullanıcı bilgisi doğrulanamadı. Lütfen yeniden giriş yapın.')
    }

    const mevcutlar = await kullaniciCuzdanlariniGetir(aktifKullanici.id)
    let cuzdan = mevcutlar.find(
      (c) => c.cuzdanAdresi.toLowerCase() === adres.toLowerCase()
    )

    if (!cuzdan) {
      cuzdan = await cuzdanEkle(aktifKullanici.id, adres)
    }

    if (cuzdan.durum !== 'DOGRULANDI') {
      if (cuzdan.durum === 'IPTAL') {
        throw new Error('Bu cüzdan adresi iptal edilmiş durumda. Lütfen farklı bir cüzdan seçin.')
      }
      setIslemDurumu('Cüzdan sahipliği için MetaMask üzerinden imza bekleniyor…')
      const { nonce } = await cuzdanNonceAl(adres)
      const imza = await mesajImzala(adres, nonce)
      const { token } = await cuzdanImzaDogrula(adres, nonce, imza)
      if (token) tokenStore.set(token)
    }

    return cuzdan.id
  }

  const bagisiOnayla = async () => {
    if (submitting) return
    setHata('')
    if (!metaMaskVarMi()) {
      setHata('MetaMask yüklü değil. Lütfen MetaMask eklentisini kurup sayfayı yenileyin.')
      return
    }

    setSubmitting(true)
    setAdim('isleniyor')

    try {
      setIslemDurumu('MetaMask cüzdanı ve Ethereum Sepolia ağı kontrol ediliyor…')
      const from = await cuzdanBagla()
      await sepoliaAginaGec()

      setIslemDurumu('ETH bakiyesi ve tahmini gas ücreti kontrol ediliyor…')
      const valueWei = ethToWei(temizTutar)
      const calldata = encodeBagisYapData(campaign.id)
      await bakiyeVeGasKontrolEt(from, valueWei, SEPOLIA_CONTRACT_ADDRESS, calldata)

      setIslemDurumu('Cüzdan kaydı doğrulanıyor…')
      const cuzdanId = await dogrulanmisCuzdaniHazirla(from)

      let bagisId = bekleyenBagis && bekleyenBagis.tutar === sayisalTutar
        ? bekleyenBagis.id
        : undefined

      if (!bagisId) {
        setIslemDurumu('Bağış kaydı hazırlanıyor…')
        const olusturulan = await bagisOlustur({
          kampanyaId: campaign.id,
          cuzdanId,
          tutar: sayisalTutar,
          paraBirimi: campaign.paraBirimi,
        })
        bagisId = olusturulan.id
        setBekleyenBagis({ id: bagisId, tutar: sayisalTutar })
      }

      setIslemDurumu('İşlem MetaMask üzerinden onay bekliyor…')
      const hash = await bagisSozlesmesineGonder(from, campaign.id, temizTutar)

      setIslemDurumu('İşlem blokzincire gönderildi, Sepolia ağı onayı bekleniyor…')
      await islemMakbuzunuBekle(hash)

      try {
        setIslemDurumu('Backend işlemi blokzincir üzerinde doğruluyor…')
        const dogrulanan = await bagisBlockchainDogrula(bagisId, hash)
        setBekleyenBagis(null)
        setSonuc({ hash, bagisId, kayit: dogrulanan })
        kampanyaGetir(campaign.id).then(setCampaign).catch(() => {})
      } catch (verifyErr) {
        setSonuc({
          hash,
          bagisId,
          dogrulamaHatasi:
            verifyErr instanceof Error
              ? verifyErr.message
              : 'Transaction doğrulaması henüz tamamlanamadı.',
        })
      }
      setAdim('sonuc')
    } catch (err) {
      setHata(err instanceof Error ? err.message : 'İşlem MetaMask üzerinden tamamlanamadı.')
      setAdim('kontrol')
    } finally {
      setSubmitting(false)
      setIslemDurumu('')
    }
  }

  const dogrulamayiTekrarDene = async () => {
    if (!sonuc?.bagisId || !sonuc.hash || submitting) return
    setSubmitting(true)
    setAdim('isleniyor')
    setIslemDurumu('Transaction backend üzerinden yeniden doğrulanıyor…')
    try {
      const dogrulanan = await bagisBlockchainDogrula(sonuc.bagisId, sonuc.hash)
      setBekleyenBagis(null)
      setSonuc({ hash: sonuc.hash, bagisId: sonuc.bagisId, kayit: dogrulanan })
      kampanyaGetir(campaign.id).then(setCampaign).catch(() => {})
    } catch (err) {
      setSonuc({
        hash: sonuc.hash,
        bagisId: sonuc.bagisId,
        dogrulamaHatasi:
          err instanceof Error ? err.message : 'Transaction doğrulaması tamamlanamadı.',
      })
    } finally {
      setSubmitting(false)
      setIslemDurumu('')
      setAdim('sonuc')
    }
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

          {seffaflik && (
            <div className="tab-panel" style={{ marginTop: 28 }}>
              <h3>Şeffaflık Merkezi</h3>
              <div className="account-summary" style={{ marginBottom: 18 }}>
                <div>
                  <small>Toplam Bağış</small>
                  <strong>{formatAmount(seffaflik.toplamBagis, seffaflik.paraBirimi)}</strong>
                </div>
                <div>
                  <small>Toplam Harcama</small>
                  <strong>{formatAmount(seffaflik.toplamHarcama, seffaflik.paraBirimi)}</strong>
                </div>
                <div>
                  <small>Kalan Bağış</small>
                  <strong>{formatAmount(seffaflik.kalanBagis, seffaflik.paraBirimi)}</strong>
                </div>
              </div>

              <h4>Kategorilere Göre Harcama Dağılımı</h4>
              <ul className="supported-list" style={{ marginBottom: 18 }}>
                {seffaflik.kategoriDagilimi.map((k) => (
                  <li key={k.kategori}>
                    <strong>{k.kategori}</strong>
                    <span>{k.adet} işlem · {formatAmount(k.toplamTutar, seffaflik.paraBirimi)}</span>
                  </li>
                ))}
              </ul>

              <h4>Harcama Geçmişi</h4>
              {seffaflik.harcamalar.length === 0 ? (
                <p className="page-message">Henüz harcama kaydı bulunmuyor.</p>
              ) : (
                <div className="table-wrap" style={{ marginBottom: 18 }}>
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Başlık</th><th>Kategori</th><th>Tutar</th><th>Durum</th>
                      </tr>
                    </thead>
                    <tbody>
                      {seffaflik.harcamalar.map((h) => (
                        <tr key={h.id}>
                          <td>{h.baslik}</td>
                          <td>{h.kategori}</td>
                          <td>{formatAmount(h.tutar, h.paraBirimi)}</td>
                          <td>{durumEtiketi(h.durum)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              <h4>Yardım Ulaştırma Durumu</h4>
              {seffaflik.teslimler.length === 0 ? (
                <p className="page-message">Henüz teslim kaydı girilmedi.</p>
              ) : (
                <ul className="supported-list" style={{ marginBottom: 18 }}>
                  {seffaflik.teslimler.map((t) => (
                    <li key={t.id}>
                      <div>
                        <strong>{t.durum}</strong>
                        <p style={{ margin: '4px 0 0' }}>{t.aciklama}</p>
                        {t.kanitHash && <small>Kanıt SHA-256: {kisalt(t.kanitHash, 10, 8)}</small>}
                      </div>
                      <span>{formatDate(t.teslimTarihi || t.olusturmaTarihi)}</span>
                    </li>
                  ))}
                </ul>
              )}

              <h4>Blockchain İşlem Geçmişi</h4>
              {!seffaflik.blockchainIslemleri?.length ? (
                <p className="page-message">Henüz doğrulanmış blockchain işlemi bulunmuyor.</p>
              ) : (
                <div className="table-wrap" style={{ marginBottom: 18 }}>
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Tür</th><th>Tutar</th><th>Durum</th><th>İşlem Hash</th>
                      </tr>
                    </thead>
                    <tbody>
                      {seffaflik.blockchainIslemleri.map((tx) => (
                        <tr key={tx.id}>
                          <td>{tx.islemTuru}</td>
                          <td>{formatAmount(tx.tutar, seffaflik.paraBirimi)}</td>
                          <td>{durumEtiketi(tx.durum)}</td>
                          <td>
                            <a href={`${SEPOLIA_EXPLORER}/tx/${tx.transactionHash}`} target="_blank" rel="noreferrer">
                              {kisalt(tx.transactionHash, 8, 6)} ↗
                            </a>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {(user?.rol === 'KURUM_YONETICISI' || user?.rol === 'SISTEM_YONETICISI') && (
            <div className="tab-panel" style={{ marginTop: 24 }}>
              <h3>Kurum Yönetimi: Harcama & Teslim</h3>
              <form
                className="donate-form"
                onSubmit={async (e) => {
                  e.preventDefault()
                  setHarcamaMesaj('')
                  try {
                    await harcamaOlustur({
                      baslik: harcamaBaslik,
                      aciklama: harcamaAciklama,
                      tutar: Number(harcamaTutar),
                      paraBirimi: campaign.paraBirimi,
                      kampanyaId: campaign.id,
                      tedarikciId: Number(harcamaTedarikciId),
                      kategori: harcamaKategori,
                    })
                    setHarcamaMesaj('Harcama kaydı oluşturuldu.')
                    setHarcamaBaslik('')
                    setHarcamaAciklama('')
                    setHarcamaTutar('')
                    seffaflikOzetiGetir(campaign.id).then(setSeffaflik).catch(() => {})
                  } catch (err) {
                    setHarcamaMesaj(err instanceof Error ? err.message : 'Harcama oluşturulamadı.')
                  }
                }}
              >
                <h4>Yeni Harcama Kaydı</h4>
                <input placeholder="Başlık" value={harcamaBaslik} onChange={(e) => setHarcamaBaslik(e.target.value)} required />
                <input placeholder="Açıklama" value={harcamaAciklama} onChange={(e) => setHarcamaAciklama(e.target.value)} required />
                <input placeholder="Tutar (ETH)" value={harcamaTutar} onChange={(e) => setHarcamaTutar(e.target.value)} required />
                <select value={harcamaKategori} onChange={(e) => setHarcamaKategori(e.target.value as HarcamaKategorisi)}>
                  <option value="GIDA">Gıda</option>
                  <option value="EGITIM">Eğitim</option>
                  <option value="SAGLIK">Sağlık</option>
                  <option value="DIGER">Diğer</option>
                </select>
                <input placeholder="Tedarikçi ID" value={harcamaTedarikciId} onChange={(e) => setHarcamaTedarikciId(e.target.value)} required />
                {harcamaMesaj && <p className="alert alert-info">{harcamaMesaj}</p>}
                <button type="submit" className="primary-button btn-reset">Harcama Oluştur</button>
              </form>

              <form
                className="donate-form"
                style={{ marginTop: 18 }}
                onSubmit={async (e) => {
                  e.preventDefault()
                  setTeslimMesaj('')
                  try {
                    await teslimOlustur({
                      kampanyaId: campaign.id,
                      durum: teslimDurum,
                      aciklama: teslimAciklama,
                      kanitOzeti: teslimKanitOzeti || undefined,
                    })
                    setTeslimMesaj('Teslim durumu kaydedildi.')
                    setTeslimAciklama('')
                    setTeslimKanitOzeti('')
                    seffaflikOzetiGetir(campaign.id).then(setSeffaflik).catch(() => {})
                  } catch (err) {
                    setTeslimMesaj(err instanceof Error ? err.message : 'Teslim kaydı oluşturulamadı.')
                  }
                }}
              >
                <h4>Yardım Teslim Durumu Ekle</h4>
                <select value={teslimDurum} onChange={(e) => setTeslimDurum(e.target.value as TeslimDurumu)}>
                  <option value="HAZIRLANIYOR">Hazırlanıyor</option>
                  <option value="DAGITIMDA">Dağıtımda</option>
                  <option value="TESLIM_EDILDI">Teslim Edildi</option>
                </select>
                <input placeholder="Açıklama" value={teslimAciklama} onChange={(e) => setTeslimAciklama(e.target.value)} required />
                <input placeholder="Kanıt özeti (opsiyonel, SHA-256 hashlenir)" value={teslimKanitOzeti} onChange={(e) => setTeslimKanitOzeti(e.target.value)} />
                {teslimMesaj && <p className="alert alert-info">{teslimMesaj}</p>}
                <button type="submit" className="secondary-button btn-reset">Teslim Kaydet</button>
              </form>
            </div>
          )}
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
                      placeholder="Örn: 0.01"
                      value={tutar}
                      onChange={(e) => {
                        setTutar(e.target.value)
                        setHata('')
                      }}
                    />
                    <div className="preset-row">
                      {HAZIR_TUTARLAR.map((t) => (
                        <button
                          type="button"
                          key={t}
                          className={`chip ${tutar === t ? 'chip-active' : ''}`}
                          onClick={() => {
                            setTutar(t)
                            setHata('')
                          }}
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
                  <li><span>Tutar</span><strong>{formatAmount(sayisalTutar, campaign.paraBirimi)}</strong></li>
                  <li><span>Ağ</span><strong>Ethereum Sepolia</strong></li>
                  <li>
                    <span>Akıllı Sözleşme</span>
                    <strong>
                      <a
                        href={`${SEPOLIA_EXPLORER}/address/${SEPOLIA_CONTRACT_ADDRESS}`}
                        target="_blank"
                        rel="noreferrer"
                      >
                        {kisalt(SEPOLIA_CONTRACT_ADDRESS)} ↗
                      </a>
                    </strong>
                  </li>
                </ul>
                <p className="form-hint">
                  Onayladığınızda MetaMask açılır; bağış <code>bagisYap</code> akıllı sözleşme
                  fonksiyonu üzerinden imzalanır. Özel anahtarınıza uygulama erişmez.
                </p>
                {hata && <p role="alert" className="alert alert-error">{hata}</p>}
                <button
                  type="button"
                  className="primary-button btn-block btn-reset"
                  onClick={bagisiOnayla}
                  disabled={submitting}
                >
                  MetaMask ile bağışı onayla
                </button>
                <button
                  type="button"
                  className="secondary-button btn-block btn-reset"
                  onClick={() => setAdim('tutar')}
                  disabled={submitting}
                >
                  Geri dön
                </button>
              </div>
            )}

            {adim === 'isleniyor' && (
              <div className="donate-form center">
                <div className="spinner" aria-hidden="true" />
                <p>{islemDurumu || 'İşlem MetaMask üzerinde onay bekliyor veya zincire yazılıyor…'}</p>
                <small>Bu pencereyi kapatmayın.</small>
              </div>
            )}

            {adim === 'sonuc' && sonuc && (
              <div className="donate-form">
                {sonuc.kayit ? (
                  <p className="alert alert-success">
                    Bağışınız doğrulandı. Durum: <strong>{durumEtiketi(sonuc.kayit.durum)}</strong>
                  </p>
                ) : (
                  <>
                    <p className="alert alert-warning">
                      İşlem blokzincire gönderildi ancak backend doğrulaması henüz tamamlanamadı:{' '}
                      {sonuc.dogrulamaHatasi}
                    </p>
                    {sonuc.bagisId && (
                      <button
                        type="button"
                        className="secondary-button btn-block btn-reset"
                        onClick={dogrulamayiTekrarDene}
                        disabled={submitting}
                      >
                        Doğrulamayı Tekrar Dene
                      </button>
                    )}
                  </>
                )}
                <div className="hash-box">
                  <span>İşlem hash</span>
                  <code>{sonuc.hash}</code>
                  <a href={`${SEPOLIA_EXPLORER}/tx/${sonuc.hash}`} target="_blank" rel="noreferrer">
                    Sepolia Etherscan'de görüntüle ↗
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

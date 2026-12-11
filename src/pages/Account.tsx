import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { bagisGecmisiGetir, type Bagis } from '../services/api'
import {
  SEPOLIA_EXPLORER,
  cuzdanBagla,
  kisalt,
  metaMaskVarMi,
} from '../services/wallet'
import { durumEtiketi, formatAmount, formatDateTime } from '../utils/format'

type Sekme = 'profil' | 'cuzdan' | 'gecmis' | 'kampanyalar'

const SEKMELER: { id: Sekme; etiket: string }[] = [
  { id: 'profil', etiket: 'Profil bilgilerim' },
  { id: 'cuzdan', etiket: 'Cüzdan bilgilerim' },
  { id: 'gecmis', etiket: 'Bağış geçmişim' },
  { id: 'kampanyalar', etiket: 'Desteklediğim kampanyalar' },
]

export default function Account() {
  const { user, logout } = useAuth()
  const [sekme, setSekme] = useState<Sekme>('profil')
  const [bagislar, setBagislar] = useState<Bagis[]>([])
  const [yukleniyor, setYukleniyor] = useState(true)
  const [hata, setHata] = useState('')
  const [cuzdan, setCuzdan] = useState(user?.cuzdanAdresi ?? '')
  const [cuzdanHata, setCuzdanHata] = useState('')

  useEffect(() => {
    bagisGecmisiGetir()
      .then(setBagislar)
      .catch((err: Error) => setHata(err.message))
      .finally(() => setYukleniyor(false))
  }, [])

  const toplam = useMemo(
    () =>
      bagislar
        .filter((b) => b.durum === 'BASARILI' || b.durum === 'ONAYLANDI')
        .reduce((t, b) => t + b.tutar, 0),
    [bagislar]
  )

  const desteklenenler = useMemo(() => {
    const map = new Map<number, { baslik: string; toplam: number; adet: number }>()
    bagislar.forEach((b) => {
      const mevcut = map.get(b.kampanyaId) ?? { baslik: b.kampanyaBasligi, toplam: 0, adet: 0 }
      mevcut.toplam += b.tutar
      mevcut.adet += 1
      map.set(b.kampanyaId, mevcut)
    })
    return [...map.entries()]
  }, [bagislar])

  const baglan = async () => {
    setCuzdanHata('')
    if (!metaMaskVarMi()) return setCuzdanHata('MetaMask bulunamadı. Lütfen eklentiyi kurun.')
    try {
      setCuzdan(await cuzdanBagla())
    } catch (err) {
      setCuzdanHata(err instanceof Error ? err.message : 'Cüzdan bağlanamadı.')
    }
  }

  const durumSinifi = (d: string) => `status-badge status-${d.toLowerCase()}`

  return (
    <section className="account-section">
      <div className="account-head">
        <div>
          <span className="section-kicker">HESABIM</span>
          <h1>Merhaba, {user?.ad ?? 'bağışçı'} 👋</h1>
        </div>
        <button type="button" className="secondary-button btn-reset" onClick={logout}>
          Çıkış Yap
        </button>
      </div>

      <div className="account-summary">
        <div><small>Onaylanan toplam bağış</small><strong>{formatAmount(toplam, 'ETH')}</strong></div>
        <div><small>Bağış sayısı</small><strong>{bagislar.length}</strong></div>
        <div><small>Desteklenen kampanya</small><strong>{desteklenenler.length}</strong></div>
      </div>

      <div className="tabs" role="tablist">
        {SEKMELER.map((s) => (
          <button
            key={s.id}
            role="tab"
            aria-selected={sekme === s.id}
            className={`tab ${sekme === s.id ? 'tab-active' : ''}`}
            onClick={() => setSekme(s.id)}
          >
            {s.etiket}
          </button>
        ))}
      </div>

      <div className="tab-panel">
        {sekme === 'profil' && (
          <dl className="profile-list">
            <div><dt>Ad</dt><dd>{user?.ad}</dd></div>
            <div><dt>Soyad</dt><dd>{user?.soyad}</dd></div>
            <div><dt>E-posta</dt><dd>{user?.email}</dd></div>
            <div><dt>Telefon</dt><dd>{user?.telefon ?? '—'}</dd></div>
          </dl>
        )}

        {sekme === 'cuzdan' && (
          <div className="wallet-box">
            <p className="form-hint">
              Uygulama hesabınız ile MetaMask cüzdanınız ayrı şeylerdir. Cüzdan yalnızca
              bağış işlemini imzalamak için kullanılır; özel anahtarınıza erişilmez.
            </p>
            {cuzdan ? (
              <div className="hash-box">
                <span>Bağlı cüzdan</span>
                <code>{cuzdan}</code>
                <a href={`${SEPOLIA_EXPLORER}/address/${cuzdan}`} target="_blank" rel="noreferrer">
                  Etherscan'de görüntüle ↗
                </a>
              </div>
            ) : (
              <p className="page-message">Henüz bir cüzdan bağlanmadı.</p>
            )}
            {cuzdanHata && <p role="alert" className="alert alert-error">{cuzdanHata}</p>}
            <button type="button" className="primary-button btn-reset" onClick={baglan}>
              {cuzdan ? 'Cüzdanı yeniden bağla' : 'MetaMask bağla'}
            </button>
          </div>
        )}

        {(sekme === 'gecmis' || sekme === 'kampanyalar') && yukleniyor && (
          <p className="page-message">Yükleniyor...</p>
        )}
        {(sekme === 'gecmis' || sekme === 'kampanyalar') && !yukleniyor && hata && (
          <p role="alert" className="alert alert-error">Bağışlar yüklenemedi: {hata}</p>
        )}

        {sekme === 'gecmis' && !yukleniyor && !hata && (
          bagislar.length === 0 ? (
            <div className="empty-state">
              <p>Henüz bir bağışınız yok.</p>
              <Link to="/kampanyalar" className="primary-button">Kampanyaları keşfet →</Link>
            </div>
          ) : (
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Tarih</th><th>Kampanya</th><th>Tutar</th><th>Durum</th><th>İşlem hash</th>
                  </tr>
                </thead>
                <tbody>
                  {bagislar.map((b) => (
                    <tr key={b.id}>
                      <td>{formatDateTime(b.olusturmaTarihi)}</td>
                      <td><Link to={`/kampanyalar/${b.kampanyaId}`}>{b.kampanyaBasligi}</Link></td>
                      <td>{formatAmount(b.tutar, b.paraBirimi)}</td>
                      <td><span className={durumSinifi(b.durum)}>{durumEtiketi(b.durum)}</span></td>
                      <td>
                        {b.transactionHash ? (
                          <a href={`${SEPOLIA_EXPLORER}/tx/${b.transactionHash}`} target="_blank" rel="noreferrer" title={b.transactionHash}>
                            {kisalt(b.transactionHash, 8, 6)} ↗
                          </a>
                        ) : '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )
        )}

        {sekme === 'kampanyalar' && !yukleniyor && !hata && (
          desteklenenler.length === 0 ? (
            <p className="page-message">Henüz destek verdiğiniz bir kampanya yok.</p>
          ) : (
            <ul className="supported-list">
              {desteklenenler.map(([id, k]) => (
                <li key={id}>
                  <Link to={`/kampanyalar/${id}`}>{k.baslik}</Link>
                  <span>{k.adet} bağış · {formatAmount(k.toplam, 'ETH')}</span>
                </li>
              ))}
            </ul>
          )
        )}
      </div>
    </section>
  )
}
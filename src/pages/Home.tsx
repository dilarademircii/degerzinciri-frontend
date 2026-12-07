import { Link } from 'react-router-dom'
import CampaignCard from '../components/CampaignCard'
import { useCampaigns } from '../hooks/useCampaigns'
import { formatAmount } from '../utils/format'

export default function Home() {
  const { activeCampaigns, loading, error } = useCampaigns()

  const totalCollected = activeCampaigns.reduce(
    (total, c) => total + c.toplamBagisTutari,
    0
  )

  return (
    <>
      <section className="hero-section" id="anasayfa">
        <div className="hero-content">
          <span className="eyebrow">
            <span className="eyebrow-dot" />
            İyilikte güven, bağışta şeffaflık
          </span>

          <h1>
            İyiliğin değerini
            <br />
            <span>birlikte büyütelim.</span>
          </h1>

          <p>
            DeğerZinciri ile bağışlarınızı güvenle gerçekleştirin. Her bağışın izini
            sürün, iyiliğin nereye ulaştığını blokzincir teknolojisiyle şeffaf bir
            şekilde takip edin.
          </p>

          <div className="hero-buttons">
            <Link to="/kampanyalar" className="primary-button">
              Kampanyaları Keşfet <span>→</span>
            </Link>
            <Link to="/#nasil-calisir" className="secondary-button">
              Nasıl Çalışır?
            </Link>
          </div>

          <div className="hero-note">
            <span className="note-icon">✓</span>
            Şeffaf kayıtlar · Güvenilir takip · Toplumsal dayanışma
          </div>
        </div>

        <div className="hero-visual">
          <div className="visual-glow" />
          <div className="visual-card">
            <div className="visual-card-top">
              <span className="visual-label">DeğerZinciri</span>
              <span className="verified-label">✓ Doğrulanabilir</span>
            </div>
            <div className="heart-symbol">♡</div>
            <h3>Her bağış bir umut.</h3>
            <p>Her iyilik, güvenle geleceğe ulaşır.</p>
            <div className="chain-decoration">
              <span>●</span><i /><span>●</span><i /><span>●</span>
            </div>
            <div className="visual-card-bottom">
              <span>Şeffaflık</span>
              <strong>Blockchain destekli</strong>
            </div>
          </div>
          <div className="floating-note">
            <span className="floating-icon">♡</span>
            <div>
              <strong>İyilik paylaşınca çoğalır</strong>
              <small>Birlikte daha güçlüyüz.</small>
            </div>
          </div>
        </div>
      </section>

      <section className="stats-section" aria-label="Platform istatistikleri">
        <div className="stat-item">
          <span className="stat-icon">♡</span>
          <div>
            <strong>{formatAmount(totalCollected, 'ETH')}</strong>
            <small>Aktif kampanyalardaki toplam bağış</small>
          </div>
        </div>
        <div className="stat-item">
          <span className="stat-icon">⌂</span>
          <div>
            <strong>{activeCampaigns.length}</strong>
            <small>Aktif kampanya</small>
          </div>
        </div>
        <div className="stat-item">
          <span className="stat-icon">♧</span>
          <div>
            <strong>7/24</strong>
            <small>İşlem takibi</small>
          </div>
        </div>
        <div className="stat-item">
          <span className="stat-icon">◇</span>
          <div>
            <strong>Blockchain</strong>
            <small>Şeffaf işlem kayıtları</small>
          </div>
        </div>
      </section>

      <section className="campaign-section" id="kampanyalar">
        <div className="section-heading">
          <div>
            <span className="section-kicker">İYİLİĞE ORTAK OL</span>
            <h2>Destek bekleyen kampanyalar</h2>
            <p>Bir katkı, bir hayatın değişmesine vesile olabilir.</p>
          </div>
          <Link to="/kampanyalar" className="text-link">Tüm kampanyalar →</Link>
        </div>

        {loading && <p className="page-message">Kampanyalar yükleniyor...</p>}
        {!loading && error && (
          <p role="alert" className="alert alert-error">
            Kampanyalar yüklenirken bir hata oluştu: {error}
          </p>
        )}
        {!loading && !error && activeCampaigns.length === 0 && (
          <p className="page-message">Şu anda görüntülenecek aktif kampanya bulunmuyor.</p>
        )}
        {!loading && !error && activeCampaigns.length > 0 && (
          <div className="campaign-grid">
            {activeCampaigns.slice(0, 3).map((c) => (
              <CampaignCard key={c.id} campaign={c} />
            ))}
          </div>
        )}
      </section>

      <section className="transparency-section" id="seffaflik">
        <div className="transparency-content">
          <span className="section-kicker">GÜVENİN TEKNOLOJİYLE BULUŞMASI</span>
          <h2>Bağışınızın yolculuğunu <span>takip edin.</span></h2>
          <p>
            DeğerZinciri, blokzincir teknolojisiyle bağış ve işlem kayıtlarının
            izlenebilir olmasını hedefler. Bağışların hareketlerini inceleyin,
            şeffaflığı kendiniz keşfedin.
          </p>
          <Link to="/#nasil-calisir" className="light-button">
            Şeffaflık sistemini tanıyın →
          </Link>
        </div>
        <div className="transparency-visual">
          <div className="block-item">
            <span>01</span>
            <div><strong>Bağış kaydı</strong><small>İşlem oluşturulur</small></div>
            <b>✓</b>
          </div>
          <div className="block-connector" />
          <div className="block-item">
            <span>02</span>
            <div><strong>Blockchain doğrulaması</strong><small>İşlem zincire kaydedilir</small></div>
            <b>✓</b>
          </div>
          <div className="block-connector" />
          <div className="block-item">
            <span>03</span>
            <div><strong>Şeffaf takip</strong><small>Kayıtlar incelenebilir</small></div>
            <b>✓</b>
          </div>
        </div>
      </section>

      <section className="how-section" id="nasil-calisir">
        <div className="section-heading centered">
          <div>
            <span className="section-kicker">ÜÇ ADIMDA İYİLİK</span>
            <h2>DeğerZinciri nasıl çalışır?</h2>
            <p>İyiliğe ortak olmak artık daha kolay ve takip edilebilir.</p>
          </div>
        </div>
        <div className="steps-grid">
          <div className="step-card">
            <span className="step-number">01</span>
            <div className="step-icon">⌕</div>
            <h3>Kampanyanı seç</h3>
            <p>Herkese açık kampanyaları incele ve desteklemek istediğini belirle.</p>
          </div>
          <div className="step-card">
            <span className="step-number">02</span>
            <div className="step-icon">♡</div>
            <h3>Bağışını gerçekleştir</h3>
            <p>Hesabınla giriş yap, cüzdanını bağla ve bağışını güvenle yap.</p>
          </div>
          <div className="step-card">
            <span className="step-number">03</span>
            <div className="step-icon">◇</div>
            <h3>İşlemini takip et</h3>
            <p>Bağışının işlem kaydını ve kampanya hareketlerini şeffafça incele.</p>
          </div>
        </div>
      </section>

      <section className="closing-section" id="hakkimizda">
        <h2>İyilik zincirinin bir halkası olun.</h2>
        <p>Güvenilir, şeffaf ve dayanışma dolu bir gelecek için bize katılın.</p>
        <Link to="/kampanyalar" className="primary-button">Kampanyaları keşfet →</Link>
      </section>
    </>
  )
}
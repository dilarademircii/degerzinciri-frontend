import { Link } from 'react-router-dom'
import type { Kampanya } from '../services/api'
import { formatAmount, getPercent } from '../utils/format'

export default function CampaignCard({ campaign }: { campaign: Kampanya }) {
  const percent = getPercent(campaign.toplamBagisTutari, campaign.hedefTutar)

  return (
    <article className="campaign-card">
      <div className="campaign-image campaign-image--placeholder">
        <span className="campaign-image-heart">♡</span>
        <span className="category-label">Bağış Kampanyası</span>
      </div>

      <div className="campaign-body">
        <h3>{campaign.baslik}</h3>
        <p>{campaign.aciklama}</p>

        <div className="progress-info">
          <strong>{formatAmount(campaign.toplamBagisTutari, campaign.paraBirimi)}</strong>
          <span>Hedef: {formatAmount(campaign.hedefTutar, campaign.paraBirimi)}</span>
        </div>

        <div className="progress-track" role="progressbar" aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100}>
          <div style={{ width: `${percent}%` }} />
        </div>

        <div className="campaign-footer">
          <span>%{percent} tamamlandı</span>
          <Link to={`/kampanyalar/${campaign.id}`}>Detayları gör →</Link>
        </div>

        <small className="campaign-org">Düzenleyen: {campaign.kurumAdi}</small>
      </div>
    </article>
  )
}
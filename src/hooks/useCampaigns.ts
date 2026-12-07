import { useEffect, useMemo, useState } from 'react'
import { kampanyalariGetir, type Kampanya } from '../services/api'

export function useCampaigns() {
  const [campaigns, setCampaigns] = useState<Kampanya[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    kampanyalariGetir()
      .then(setCampaigns)
      .catch((err: Error) => setError(err.message))
      .finally(() => setLoading(false))
  }, [])

  const activeCampaigns = useMemo(
    () => campaigns.filter((c) => c.durum === 'AKTIF'),
    [campaigns]
  )

  return { campaigns, activeCampaigns, loading, error }
}
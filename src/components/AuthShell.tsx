import type { ReactNode } from 'react'
import { Link, useLocation } from 'react-router-dom'

interface Props {
  title: string
  subtitle?: string
  children: ReactNode
  footer?: ReactNode
  showTabs?: boolean
}

export default function AuthShell({ title, subtitle, children, footer, showTabs = false }: Props) {
  const { pathname } = useLocation()

  return (
    <section className="auth-section">
      <div className="auth-side">
        <Link to="/" className="auth-side-brand">DeğerZinciri</Link>
        <h2>İyilikte güven,<br /><span>bağışta şeffaflık.</span></h2>
        <ul>
          <li>✓ Her bağışın işlem kaydı blokzincirde</li>
          <li>✓ Bağışını kendi cüzdanınla imzala</li>
          <li>✓ İşlem geçmişini istediğin zaman incele</li>
        </ul>
      </div>

      <div className="auth-card">
        {showTabs && (
          <div className="tabs" style={{ marginBottom: 22 }} role="navigation" aria-label="Kimlik doğrulama seçimi">
            <Link to="/giris" className={`tab ${pathname === '/giris' ? 'tab-active' : ''}`}>
              Giriş Yap
            </Link>
            <Link to="/kayit" className={`tab ${pathname === '/kayit' ? 'tab-active' : ''}`}>
              Üye Ol
            </Link>
          </div>
        )}
        <h1>{title}</h1>
        {subtitle && <p className="auth-subtitle">{subtitle}</p>}
        {children}
        {footer && <div className="auth-footer">{footer}</div>}
      </div>
    </section>
  )
}
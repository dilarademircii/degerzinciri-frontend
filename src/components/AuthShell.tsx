import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'

interface Props {
  title: string
  subtitle?: string
  children: ReactNode
  footer?: ReactNode
}

export default function AuthShell({ title, subtitle, children, footer }: Props) {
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
        <h1>{title}</h1>
        {subtitle && <p className="auth-subtitle">{subtitle}</p>}
        {children}
        {footer && <div className="auth-footer">{footer}</div>}
      </div>
    </section>
  )
}
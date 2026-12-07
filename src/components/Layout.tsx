import { useEffect } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

function ScrollToHash() {
  const { pathname, hash } = useLocation()
  useEffect(() => {
    if (hash) {
      setTimeout(() => {
        document.getElementById(hash.slice(1))?.scrollIntoView({ behavior: 'smooth' })
      }, 50)
    } else {
      window.scrollTo({ top: 0 })
    }
  }, [pathname, hash])
  return null
}

export default function Layout() {
  const { user, isAuthenticated, logout } = useAuth()
  const navigate = useNavigate()

  const handleLogout = () => {
    logout()
    navigate('/')
  }

  return (
    <div className="site-wrapper">
      <ScrollToHash />

      <header className="navbar">
        <Link to="/" className="brand">
          <img src="/degerzinciri-logo.png" alt="DeğerZinciri Logo" />
        </Link>

        <nav className="nav-links">
          <NavLink to="/" end className={({ isActive }) => (isActive ? 'active' : '')}>
            Ana Sayfa
          </NavLink>
          <NavLink to="/kampanyalar" className={({ isActive }) => (isActive ? 'active' : '')}>
            Kampanyalar
          </NavLink>
          <Link to="/#seffaflik">Şeffaflık Merkezi</Link>
          <Link to="/#nasil-calisir">Nasıl Çalışır?</Link>
          <Link to="/#hakkimizda">Hakkımızda</Link>
        </nav>

        <div className="nav-actions">
          {isAuthenticated ? (
            <>
              <Link to="/hesabim" className="login-button">
                {user?.ad ? `Hesabım · ${user.ad}` : 'Hesabım'}
              </Link>
              <button type="button" className="register-button btn-reset" onClick={handleLogout}>
                Çıkış Yap
              </button>
            </>
          ) : (
            <>
              <Link to="/giris" className="login-button">Giriş Yap</Link>
              <Link to="/kayit" className="register-button">Üye Ol</Link>
            </>
          )}
        </div>
      </header>

      <main>
        <Outlet />
      </main>

      <footer className="footer">
        <div className="footer-brand">
          <img src="/degerzinciri-logo.png" alt="DeğerZinciri" />
          <p>İyilikte güven, bağışta şeffaflık.</p>
        </div>
        <div className="footer-links">
          <Link to="/">Ana Sayfa</Link>
          <Link to="/kampanyalar">Kampanyalar</Link>
          <Link to="/#seffaflik">Şeffaflık</Link>
          <Link to="/#hakkimizda">Hakkımızda</Link>
        </div>
        <span className="copyright">© 2026 DeğerZinciri. Tüm hakları saklıdır.</span>
      </footer>
    </div>
  )
}
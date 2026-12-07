import { Route, Routes } from 'react-router-dom'
import './App.css'
import './styles/pages.css'
import Layout from './components/Layout'
import ProtectedRoute from './components/ProtectedRoute'
import Home from './pages/Home'
import Campaigns from './pages/Campaigns'
import CampaignDetail from './pages/CampaignDetail'
import Register from './pages/Register'
import VerifyEmail from './pages/VerifyEmail'
import Login from './pages/Login'
import ForgotPassword from './pages/ForgotPassword'
import Account from './pages/Account'

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<Home />} />
        <Route path="/kampanyalar" element={<Campaigns />} />
        <Route path="/kampanyalar/:id" element={<CampaignDetail />} />
        <Route path="/kayit" element={<Register />} />
        <Route path="/dogrula" element={<VerifyEmail />} />
        <Route path="/giris" element={<Login />} />
        <Route path="/sifremi-unuttum" element={<ForgotPassword />} />

        <Route element={<ProtectedRoute />}>
          <Route path="/hesabim" element={<Account />} />
        </Route>

        <Route
          path="*"
          element={<p className="page-message">Aradığınız sayfa bulunamadı.</p>}
        />
      </Route>
    </Routes>
  )
}
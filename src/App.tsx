import { Navigate, Outlet, Route, Routes } from 'react-router-dom'
import { tokenStore } from './api/client'
import { AppLayout } from './components/AppLayout'
import { LoginPage, SignupPage } from './pages/AuthPages'
import KycPage from './pages/KycPage'
import DashboardPage from './pages/DashboardPage'
import BeneficiariesPage from './pages/BeneficiariesPage'
import NotificationsPage from './pages/NotificationsPage'
import SettingsPage from './pages/SettingsPage'
import SplitRulesPage from './pages/SplitRulesPage'
import WalletsPage from './pages/WalletsPage'
import TransactionsPage from './pages/TransactionsPage'
import LandingPage from './pages/LandingPage'
import { AdminLayout, AdminOverview, AdminSettings, AdminUserDetail, AdminUsers } from './pages/AdminPrototype'

const Protected = () => (tokenStore.get() ? <Outlet /> : <Navigate to="/login" replace />)

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<LandingPage />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/signup" element={<SignupPage />} />
      <Route path="/admin" element={<AdminLayout />}>
        <Route index element={<AdminOverview />} />
        <Route path="users" element={<AdminUsers />} />
        <Route path="users/:userId" element={<AdminUserDetail />} />
        <Route path="settings" element={<AdminSettings />} />
      </Route>
      <Route element={<Protected />}>
        <Route path="/kyc" element={<KycPage />} />
        <Route element={<AppLayout />}>
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path="/split-rules" element={<SplitRulesPage />} />
          <Route path="/wallets" element={<WalletsPage />} />
          <Route path="/beneficiaries" element={<BeneficiariesPage />} />
          <Route path="/transactions" element={<TransactionsPage />} />
          <Route path="/notifications" element={<NotificationsPage />} />
          <Route path="/settings" element={<SettingsPage />} />
        </Route>
      </Route>
      <Route path="*" element={<h1 style={{ padding: 24 }}>Page not found</h1>} />
    </Routes>
  )
}

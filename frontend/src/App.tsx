import { Navigate, Route, Routes } from 'react-router-dom'
import { RequireAuth } from './auth/RequireAuth'
import { AdminLayout } from './layout/AdminLayout'
import { LoginPage } from './pages/admin/LoginPage'
import { DashboardPage } from './pages/admin/DashboardPage'
import { ScannerPage } from './pages/admin/ScannerPage'
import { MembersPage } from './pages/admin/MembersPage'
import { SalesPage } from './pages/admin/SalesPage'
import { InvoicePage } from './pages/admin/InvoicePage'
import { MemberBillingPage } from './pages/admin/MemberBillingPage'
import { TrainerPage } from './pages/admin/TrainerPage'
import { LeadsPage } from './pages/admin/LeadsPage'
import { SettingsPage } from './pages/admin/SettingsPage'
import { GenericEntityPage } from './pages/generic/GenericEntityPage'
import { TvKioskPage } from './pages/kiosk/TvKioskPage'

function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/kiosk/:branch" element={<TvKioskPage />} />

      <Route element={<RequireAuth />}>
        <Route element={<AdminLayout />}>
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path="/scanner" element={<ScannerPage />} />
          <Route path="/members" element={<MembersPage />} />
          <Route path="/members/:id/billing" element={<MemberBillingPage />} />
          <Route path="/invoices/:id" element={<InvoicePage />} />
          <Route path="/leads" element={<LeadsPage />} />
          <Route path="/sales" element={<SalesPage />} />
          <Route path="/packages" element={<GenericEntityPage entityKey="packages" />} />
          <Route path="/branches" element={<GenericEntityPage entityKey="branches" />} />
          <Route path="/trainers" element={<GenericEntityPage entityKey="trainers" />} />
          <Route path="/trainers/:id" element={<TrainerPage />} />
          <Route path="/promotions" element={<GenericEntityPage entityKey="promotions" />} />
          <Route path="/settings" element={<SettingsPage />} />
        </Route>
      </Route>

      <Route path="/" element={<Navigate to="/dashboard" replace />} />
      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  )
}

export default App

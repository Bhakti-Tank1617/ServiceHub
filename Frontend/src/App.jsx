import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { MotionConfig } from 'framer-motion';
import { ToastProvider } from './context/ToastContext';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ProtectedRoute, PublicRoute, RoleRoute } from './routes/RouteGuards';
import AppLayout from './components/AppLayout';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import DashboardPage from './pages/DashboardPage';
import TechnicianDashboardPage from './pages/TechnicianDashboardPage';
import CustomersPage from './pages/CustomersPage';
import CustomerDetailsPage from './pages/CustomerDetailsPage';
import RepairsPage from './pages/RepairsPage';
import MyRepairsPage from './pages/MyRepairsPage';
import CompletedRepairsPage from './pages/CompletedRepairsPage';
import RepairDetailsPage from './pages/RepairDetailsPage';
import TechniciansPage from './pages/TechniciansPage';
import ProfilePage from './pages/ProfilePage';

function DashboardRouter() {
  const { isAdmin } = useAuth();
  return isAdmin ? <DashboardPage /> : <TechnicianDashboardPage />;
}

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <BrowserRouter>
        <ToastProvider>
          <AuthProvider>
            <Routes>
              {/* Public auth routes */}
              <Route element={<PublicRoute />}>
                <Route path="/login" element={<LoginPage />} />
                <Route path="/register" element={<RegisterPage />} />
              </Route>

              {/* Protected application routes */}
              <Route element={<ProtectedRoute />}>
                <Route element={<AppLayout />}>
                  {/* Role-aware dashboard */}
                  <Route path="/dashboard" element={<DashboardRouter />} />

                  {/* Shared protected routes (ownership enforced server-side) */}
                  <Route path="/repairs/:repairId" element={<RepairDetailsPage />} />
                  <Route path="/profile" element={<ProfilePage />} />

                  {/* Technician workspace routes */}
                  <Route element={<RoleRoute allowedRoles={['technician']} />}>
                    <Route path="/my-repairs" element={<MyRepairsPage />} />
                    <Route path="/completed-repairs" element={<CompletedRepairsPage />} />
                  </Route>

                  {/* Admin-only routes */}
                  <Route element={<RoleRoute allowedRoles={['admin']} />}>
                    <Route path="/customers" element={<CustomersPage />} />
                    <Route path="/customers/:id" element={<CustomerDetailsPage />} />
                    <Route path="/repairs" element={<RepairsPage />} />
                    <Route path="/technicians" element={<TechniciansPage />} />
                  </Route>
                </Route>
              </Route>

              {/* Root and fallback redirects */}
              <Route path="/" element={<Navigate to="/dashboard" replace />} />
              <Route path="*" element={<Navigate to="/dashboard" replace />} />
            </Routes>
          </AuthProvider>
        </ToastProvider>
      </BrowserRouter>
    </MotionConfig>
  );
}

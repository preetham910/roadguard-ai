
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { AuthProvider } from "./hooks/useAuth";
import MainLayout from "./layouts/MainLayout";
import DashboardLayout from "./layouts/DashboardLayout";
import ProtectedRoute from "./components/ProtectedRoute";
import LandingPage from "./pages/LandingPage";
import LoginPage from "./pages/LoginPage";
import RegisterPage from "./pages/RegisterPage";
import UserDashboard from "./pages/UserDashboard";
import UploadMediaPage from "./pages/UploadMediaPage";
import DetectionResultsPage from "./pages/DetectionResultsPage";
import InteractiveMapPage from "./pages/InteractiveMapPage";
import AdminDashboard from "./pages/AdminDashboard";
import ReportManagementPage from "./pages/ReportManagementPage";

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          {/* Public Pages with Top Navbar + Footer */}
          <Route
            path="/"
            element={
              <MainLayout>
                <LandingPage />
              </MainLayout>
            }
          />
          <Route
            path="/login"
            element={
              <MainLayout>
                <LoginPage />
              </MainLayout>
            }
          />
          <Route
            path="/register"
            element={
              <MainLayout>
                <RegisterPage />
              </MainLayout>
            }
          />

          {/* Interactive Hazard Map inside Sidebar Workspace (publicly browsable) */}
          <Route
            path="/map"
            element={
              <DashboardLayout>
                <InteractiveMapPage />
              </DashboardLayout>
            }
          />

          {/* Citizen Workspace Pages with Modern Sidebar */}
          <Route
            path="/dashboard"
            element={
              <DashboardLayout>
                <ProtectedRoute>
                  <UserDashboard />
                </ProtectedRoute>
              </DashboardLayout>
            }
          />
          <Route
            path="/upload"
            element={
              <DashboardLayout>
                <ProtectedRoute>
                  <UploadMediaPage />
                </ProtectedRoute>
              </DashboardLayout>
            }
          />
          <Route
            path="/results"
            element={
              <DashboardLayout>
                <ProtectedRoute>
                  <DetectionResultsPage />
                </ProtectedRoute>
              </DashboardLayout>
            }
          />
          <Route
            path="/results/:id"
            element={
              <DashboardLayout>
                <ProtectedRoute>
                  <DetectionResultsPage />
                </ProtectedRoute>
              </DashboardLayout>
            }
          />

          {/* Municipal Admin Pages with Modern Sidebar */}
          <Route
            path="/admin"
            element={
              <DashboardLayout>
                <ProtectedRoute requireAdmin>
                  <AdminDashboard />
                </ProtectedRoute>
              </DashboardLayout>
            }
          />
          <Route
            path="/admin/reports"
            element={
              <DashboardLayout>
                <ProtectedRoute requireAdmin>
                  <ReportManagementPage />
                </ProtectedRoute>
              </DashboardLayout>
            }
          />

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

import DoctorsPage from './pages/public/DoctorsPage';
import ClinicsPage from './pages/public/ClinicsPage';
import AdminClinicsPage from './pages/admin/AdminClinicsPage';
import AdminDoctorsPage from './pages/admin/AdminDoctorsPage';
import AdminSchedulesPage from './pages/admin/AdminSchedulesPage';
import AdminDashboard from './pages/admin/AdminDashboard';
import DoctorDashboard from './pages/doctor/DoctorDashboard';
import {
    BrowserRouter,
    Routes,
    Route,
    Link,
    Outlet,
} from 'react-router-dom';

import Navbar from './components/common/Navbar';
import Footer from './components/common/Footer';
import HomePage from './pages/public/HomePage';
import LoginPage from './pages/auth/LoginPage';
import RegisterPage from './pages/auth/RegisterPage';
import PatientDashboard from './pages/patient/PatientDashboard';
import PatientProfilePage from './pages/patient/PatientProfilePage';
import ProtectedRoute from './routes/ProtectedRoute';

function PublicLayout() {
    return (
        <>
            <Navbar />
            <Outlet />
            <Footer />
        </>
    );
}

function ComingSoon({ title }) {
    return (
        <main className="container section">
            <h1>{title}</h1>

            <p
                className="text-muted"
                style={{ marginBlock: '20px' }}
            >
                This feature is currently under development.
            </p>

            <Link
                to="/"
                className="btn btn--primary btn--md"
            >
                Back to home
            </Link>
        </main>
    );
}

export default function App() {
    return (
        <BrowserRouter>
            <Routes>
                <Route element={<PublicLayout />}>
                    <Route path="/" element={<HomePage />} />

                    <Route path="/doctors" element={<DoctorsPage />} />

                    <Route
                        path="/clinics"
                        element={<ClinicsPage />}
                    />

                    <Route
                        path="/about"
                        element={<ComingSoon title="About us" />}
                    />

                    <Route
                        path="/login"
                        element={<LoginPage />}
                    />

                    <Route
                        path="/register"
                        element={<RegisterPage />}
                    />

                    <Route
                        path="/appointments/book"
                        element={<ComingSoon title="Book appointment" />}
                    />

                    <Route
                        path="*"
                        element={<ComingSoon title="Page not found" />}
                    />
                </Route>

                                <Route
                    path="/patient/profile"
                    element={
                        <ProtectedRoute allowedRoles={['patient']}>
                            <PatientProfilePage />
                        </ProtectedRoute>
                    }
                />
<Route
                    path="/patient/dashboard"
                    element={
                        <ProtectedRoute allowedRoles={['patient']}>
                            <PatientDashboard />
                        </ProtectedRoute>
                    }
                />
                            <Route
                    path="/doctor/dashboard"
                    element={
                        <ProtectedRoute allowedRoles={['doctor']}>
                            <DoctorDashboard />
                        </ProtectedRoute>
                    }
                />
                <Route
                    path="/admin/dashboard"
                    element={
                        <ProtectedRoute allowedRoles={['admin']}>
                            <AdminDashboard />
                        </ProtectedRoute>
                    }
                />
            <Route
                path="/admin/clinics"
                element={
                    <ProtectedRoute allowedRoles={['admin']}>
                        <AdminClinicsPage />
                    </ProtectedRoute>
                }
            />

                <Route
                path="/admin/doctors"
                element={
                    <ProtectedRoute allowedRoles={['admin']}>
                        <AdminDoctorsPage />
                    </ProtectedRoute>
                }
            />
            <Route
                path="/admin/schedules"
                element={
                    <ProtectedRoute allowedRoles={['admin']}>
                        <AdminSchedulesPage />
                    </ProtectedRoute>
                }
            />

        </Routes>
        </BrowserRouter>
    );
}

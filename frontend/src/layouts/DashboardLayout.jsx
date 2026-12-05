import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
    HeartPulse,
    LayoutDashboard,
    CalendarDays,
    Stethoscope,
    Building2,
    Users,
    UserRound,
    ClipboardList,
    BarChart3,
    LogOut,
    Menu,
    X,
} from 'lucide-react';

import useAuth from '../hooks/useAuth';
import './DashboardLayout.css';

const navigation = {
    patient: [
        { label: 'Dashboard', path: '/patient/dashboard', icon: LayoutDashboard },
        { label: 'Book appointment', path: '/appointments/book', icon: CalendarDays },
        { label: 'Find doctors', path: '/doctors', icon: Stethoscope },
        { label: 'Clinics', path: '/clinics', icon: Building2 },
        { label: 'My appointments', icon: ClipboardList },
        { label: 'My profile', path: '/patient/profile', icon: UserRound },
    ],
    doctor: [
        { label: 'Dashboard', path: '/doctor/dashboard', icon: LayoutDashboard },
        { label: 'My schedule', icon: CalendarDays },
        { label: 'Patients', icon: Users },
        { label: 'Appointments', icon: ClipboardList },
        { label: 'My profile', icon: UserRound },
    ],
    admin: [
        { label: 'Dashboard', path: '/admin/dashboard', icon: LayoutDashboard },
        { label: 'Manage clinics', path: '/admin/clinics', icon: Building2 },
        { label: 'Manage doctors', path: '/admin/doctors', icon: Stethoscope },
        { label: 'Doctor scheduling', path: '/admin/schedules', icon: CalendarDays },
        { label: 'Manage patients', icon: Users },
        { label: 'Appointments', icon: CalendarDays },
        { label: 'Reports', icon: BarChart3 },
    ],
};

export default function DashboardLayout({ children }) {
    const { user, role, logout, loading } = useAuth();
    const navigate = useNavigate();

    const [sidebarOpen, setSidebarOpen] = useState(false);
    const [logoutError, setLogoutError] = useState('');

    const links = navigation[role] || [];
    const roleLabel = role
        ? role.charAt(0).toUpperCase() + role.slice(1)
        : 'User';

    async function handleLogout() {
        setLogoutError('');

        try {
            await logout();
            navigate('/login', { replace: true });
        } catch {
            navigate('/login', {
                replace: true,
                state: {
                    logoutWarning:
                        'Local session cleared, but server logout could not be confirmed.',
                },
            });
        }
    }

    return (
        <div className="dashboard-shell">
            {sidebarOpen && (
                <button
                    type="button"
                    className="dashboard-overlay"
                    aria-label="Close sidebar"
                    onClick={() => setSidebarOpen(false)}
                />
            )}

            <aside
                id="dashboard-sidebar"
                className={`dashboard-sidebar ${
                    sidebarOpen ? 'dashboard-sidebar--open' : ''
                }`}
            >
                <Link
                    to="/"
                    className="dashboard-brand"
                    onClick={() => setSidebarOpen(false)}
                >
                    <HeartPulse size={26} />
                    <span>BookMyDoc</span>
                </Link>

                <div className="dashboard-workspace">
                    {roleLabel} workspace
                </div>

                <nav
                    className="dashboard-navigation"
                    aria-label="Dashboard navigation"
                >
                    {links.map(({ label, path, icon: Icon }) =>
                        path ? (
                            <NavLink
                                key={label}
                                to={path}
                                end
                                className={({ isActive }) =>
                                    `dashboard-link ${
                                        isActive ? 'dashboard-link--active' : ''
                                    }`
                                }
                                onClick={() => setSidebarOpen(false)}
                            >
                                <Icon size={20} />
                                <span>{label}</span>
                            </NavLink>
                        ) : (
                            <div
                                key={label}
                                className="dashboard-link dashboard-link--disabled"
                                aria-disabled="true"
                            >
                                <Icon size={20} />
                                <span>{label}</span>
                                <small>Soon</small>
                            </div>
                        )
                    )}
                </nav>

                <div className="dashboard-sidebar-bottom">
                    <button
                        type="button"
                        className="dashboard-logout"
                        onClick={handleLogout}
                        disabled={loading}
                    >
                        <LogOut size={20} />
                        <span>
                            {loading ? 'Signing out...' : 'Sign out'}
                        </span>
                    </button>
                </div>
            </aside>

            <div className="dashboard-main">
                <header className="dashboard-header">
                    <div className="dashboard-header-left">
                        <button
                            type="button"
                            className="dashboard-menu-toggle"
                            aria-label={
                                sidebarOpen ? 'Close menu' : 'Open menu'
                            }
                            aria-expanded={sidebarOpen}
                            aria-controls="dashboard-sidebar"
                            onClick={() =>
                                setSidebarOpen((previous) => !previous)
                            }
                        >
                            {sidebarOpen ? <X /> : <Menu />}
                        </button>

                        <div>
                            <strong>{roleLabel} Portal</strong>
                            <p>BookMyDoc Clinic Network</p>
                        </div>
                    </div>

                    <div className="dashboard-user">
                        <div className="dashboard-avatar">
                            {user?.name?.charAt(0).toUpperCase() || 'U'}
                        </div>

                        <div className="dashboard-user-details">
                            <strong>{user?.name || 'User'}</strong>
                            <span>{roleLabel}</span>
                        </div>
                    </div>
                </header>

                <main className="dashboard-content">
                    {logoutError && (
                        <p role="alert">{logoutError}</p>
                    )}
                    {children}
                </main>
            </div>
        </div>
    );
}

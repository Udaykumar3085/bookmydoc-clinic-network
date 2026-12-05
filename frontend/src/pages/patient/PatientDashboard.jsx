import { Link } from 'react-router-dom';
import {
    CalendarDays,
    CalendarCheck,
    FileText,
    ClipboardList,
    ArrowRight,
    ShieldCheck,
} from 'lucide-react';

import DashboardLayout from '../../layouts/DashboardLayout';
import useAuth from '../../hooks/useAuth';

const statistics = [
    {
        label: 'Upcoming appointments',
        icon: CalendarDays,
    },
    {
        label: 'Completed visits',
        icon: CalendarCheck,
    },
    {
        label: 'Prescriptions',
        icon: FileText,
    },
    {
        label: 'Medical records',
        icon: ClipboardList,
    },
];

export default function PatientDashboard() {
    const { user } = useAuth();

    return (
        <DashboardLayout>
            <section className="dashboard-welcome">
                <h1>Welcome back, {user?.name || 'Patient'}</h1>

                <p>
                    Manage your appointments and healthcare journey
                    from your personal dashboard.
                </p>
            </section>

            <section
                className="dashboard-stats"
                aria-label="Healthcare overview"
            >
                {statistics.map(({ label, icon: Icon }) => (
                    <article
                        className="dashboard-stat"
                        key={label}
                    >
                        <div className="dashboard-stat-icon">
                            <Icon size={24} />
                        </div>

                        <span className="dashboard-stat-label">
                            {label}
                        </span>

                        <strong className="dashboard-stat-value">
                            &mdash;
                        </strong>

                        <small className="text-muted">
                            Data integration pending
                        </small>
                    </article>
                ))}
            </section>

            <section className="dashboard-panel">
                <h2>Upcoming appointments</h2>

                <p>
                    View and manage your scheduled consultations.
                </p>

                <div className="dashboard-empty">
                    <CalendarDays size={48} />

                    <h3>Appointment management</h3>

                    <p>
                        Your scheduled appointments will appear here
                        once the booking module is connected.
                    </p>

                    <Link
                        to="/appointments/book"
                        className="btn btn--primary btn--md"
                    >
                        Book appointment
                        <ArrowRight size={18} />
                    </Link>
                </div>
            </section>

            <section className="dashboard-panel">
                <div className="dashboard-stat-icon">
                    <ShieldCheck size={24} />
                </div>

                <h2 style={{ marginTop: '16px' }}>
                    Your patient account
                </h2>

                <p>
                    You are signed in to your BookMyDoc patient
                    workspace.
                </p>

                <div style={{ marginTop: '20px' }}>
                    <Link
                        to="/patient/profile"
                        className="btn btn--primary btn--md"
                    >
                        Manage my profile
                        <ArrowRight size={18} aria-hidden="true" />
                    </Link>
                </div>
            </section>
        </DashboardLayout>
    );
}

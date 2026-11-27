import {
    Building2,
    Stethoscope,
    Users,
    CalendarDays,
    BarChart3,
    ShieldCheck,
} from 'lucide-react';

import DashboardLayout from '../../layouts/DashboardLayout';
import useAuth from '../../hooks/useAuth';

const statistics = [
    {
        label: 'Total clinics',
        icon: Building2,
    },
    {
        label: 'Registered doctors',
        icon: Stethoscope,
    },
    {
        label: 'Registered patients',
        icon: Users,
    },
    {
        label: "Today's appointments",
        icon: CalendarDays,
    },
];

export default function AdminDashboard() {
    const { user } = useAuth();

    return (
        <DashboardLayout>
            <section className="dashboard-welcome">
                <h1>Welcome back, {user?.name || 'Administrator'}</h1>

                <p>
                    Monitor and manage your entire clinic network
                    from a centralized administration workspace.
                </p>
            </section>

            <section
                className="dashboard-stats"
                aria-label="Clinic network overview"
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
                <h2>Daily booking overview</h2>

                <p>
                    Monitor appointment activity across all clinics.
                </p>

                <div className="dashboard-empty">
                    <BarChart3 size={48} />

                    <h3>Appointment analytics</h3>

                    <p>
                        Daily booking statistics and appointment
                        reports will appear here once the reporting
                        module is connected.
                    </p>
                </div>
            </section>

            <section className="dashboard-panel">
                <h2>Clinic network management</h2>

                <p>
                    Manage clinic locations, doctor assignments
                    and appointment availability.
                </p>

                <div className="dashboard-empty">
                    <Building2 size={48} />

                    <h3>Multi-clinic operations</h3>

                    <p>
                        Clinic and doctor management tools will
                        become available after module integration.
                    </p>
                </div>
            </section>

            <section className="dashboard-panel">
                <div className="dashboard-stat-icon">
                    <ShieldCheck size={24} />
                </div>

                <h2 style={{ marginTop: '16px' }}>
                    Administrator workspace
                </h2>

                <p>
                    You are signed in to the BookMyDoc
                    administration portal.
                </p>
            </section>
        </DashboardLayout>
    );
}

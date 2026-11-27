import {
    CalendarDays,
    CalendarCheck,
    Users,
    ClipboardList,
    Clock,
    Stethoscope,
} from 'lucide-react';

import DashboardLayout from '../../layouts/DashboardLayout';
import useAuth from '../../hooks/useAuth';

const statistics = [
    {
        label: "Today's appointments",
        icon: CalendarDays,
    },
    {
        label: 'Completed consultations',
        icon: CalendarCheck,
    },
    {
        label: 'Patients attended',
        icon: Users,
    },
    {
        label: 'Pending consultations',
        icon: Clock,
    },
];

export default function DoctorDashboard() {
    const { user } = useAuth();

    return (
        <DashboardLayout>
            <section className="dashboard-welcome">
                <h1>Welcome back, {user?.name || 'Doctor'}</h1>

                <p>
                    Manage your consultations, patient appointments
                    and clinical schedule from one workspace.
                </p>
            </section>

            <section
                className="dashboard-stats"
                aria-label="Clinical overview"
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
                <h2>Today's schedule</h2>

                <p>
                    View your scheduled patient consultations.
                </p>

                <div className="dashboard-empty">
                    <CalendarDays size={48} />

                    <h3>Consultation schedule</h3>

                    <p>
                        Your daily appointment schedule will appear
                        here once the scheduling module is connected.
                    </p>
                </div>
            </section>

            <section className="dashboard-panel">
                <div className="dashboard-stat-icon">
                    <ClipboardList size={24} />
                </div>

                <h2 style={{ marginTop: '16px' }}>
                    Patient records
                </h2>

                <p>
                    Patient history, consultation notes and
                    prescriptions will be available after clinical
                    module integration.
                </p>
            </section>

            <section className="dashboard-panel">
                <div className="dashboard-stat-icon">
                    <Stethoscope size={24} />
                </div>

                <h2 style={{ marginTop: '16px' }}>
                    Your doctor workspace
                </h2>

                <p>
                    You are signed in to the BookMyDoc doctor portal.
                </p>
            </section>
        </DashboardLayout>
    );
}

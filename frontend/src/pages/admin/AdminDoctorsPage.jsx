import { useEffect, useState } from 'react';
import {
    Stethoscope,
    Plus,
    Pencil,
    ShieldCheck,
    ShieldOff,
    CheckCircle2,
    X,
    Search,
    RefreshCw,
    ChevronLeft,
    ChevronRight,
    Building2,
    AlertCircle,
    Users,
} from 'lucide-react';

import DashboardLayout from '../../layouts/DashboardLayout';
import doctorService from '../../services/doctorService';
import useAuth from '../../hooks/useAuth';
import DoctorForm from '../../components/doctors/DoctorForm';
import DoctorStatusDialog from '../../components/doctors/DoctorStatusDialog';
import DoctorClinicDialog from '../../components/doctors/DoctorClinicDialog';
import DoctorAccountDialog from '../../components/doctors/DoctorAccountDialog';
import { UserRoundCog } from 'lucide-react';
import './AdminDoctorsPage.css';

const formatCurrency = (value) =>
    new Intl.NumberFormat('en-IN', {
        style: 'currency',
        currency: 'INR',
        maximumFractionDigits: 2,
    }).format(Number(value));

export default function AdminDoctorsPage() {
    const { token } = useAuth();

    const [doctors, setDoctors] = useState([]);
    const [search, setSearch] = useState('');
    const [debouncedSearch, setDebouncedSearch] = useState('');
    const [status, setStatus] = useState('');
    const [page, setPage] = useState(1);
    const [lastPage, setLastPage] = useState(1);
    const [total, setTotal] = useState(0);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [refreshKey, setRefreshKey] = useState(0);
    const [formOpen, setFormOpen] = useState(false);
    const [selectedDoctor, setSelectedDoctor] = useState(null);
    const [statusDoctor, setStatusDoctor] = useState(null);
    const [clinicDoctor, setClinicDoctor] = useState(null);
    const [accountDoctor, setAccountDoctor] = useState(null);

    function openAccountDialog(doctor) {
        setSuccess('');
        setAccountDoctor(doctor);
    }

    function handleAccountSuccess(response) {
        setSuccess(
            response.message ||
            'Doctor account updated successfully.'
        );

        setAccountDoctor(null);
        setPage(1);
        setRefreshKey((key) => key + 1);
    }

    function openClinicDialog(doctor) {
        setSuccess('');
        setClinicDoctor(doctor);
    }

    function handleClinicSuccess(response) {
        setSuccess(
            response.message || 'Clinic assignments updated successfully.'
        );

        setClinicDoctor(null);
        setPage(1);
        setRefreshKey((key) => key + 1);
    }

    function openStatusDialog(doctor) {
        setSuccess('');
        setStatusDoctor(doctor);
    }

    function handleStatusSuccess(response) {
        setSuccess(
            response.message || 'Doctor status updated successfully.'
        );

        setStatusDoctor(null);
        setPage(1);
        setRefreshKey((key) => key + 1);
    }
    const [success, setSuccess] = useState('');

    function openCreateForm() {
        setSuccess('');
        setSelectedDoctor(null);
        setFormOpen(true);
    }

    function openEditForm(doctor) {
        setSuccess('');
        setSelectedDoctor(doctor);
        setFormOpen(true);
    }

    function closeForm() {
        setFormOpen(false);
        setSelectedDoctor(null);
    }

    function handleFormSuccess(response) {
        setSuccess(
            response.message || 'Doctor saved successfully.'
        );

        closeForm();
        setPage(1);
        setRefreshKey((key) => key + 1);
    }

    useEffect(() => {
        const timer = setTimeout(() => {
            setDebouncedSearch(search.trim());
            setPage(1);
        }, 400);

        return () => clearTimeout(timer);
    }, [search]);

    useEffect(() => {
        if (!token) {
            setLoading(false);
            setError('Please sign in to continue.');
            return;
        }

        const controller = new AbortController();

        async function loadDoctors() {
            setLoading(true);
            setError('');

            try {
                const params = {
                    page,
                    per_page: 10,
                };

                if (debouncedSearch) {
                    params.search = debouncedSearch;
                }

                if (status !== '') {
                    params.is_active = Number(status);
                }

                const response = await doctorService.getAdminDoctors(
                    token,
                    params,
                    controller.signal
                );

                if (controller.signal.aborted) return;

                setDoctors(response.data ?? []);
                setTotal(response.total ?? 0);
                setLastPage(response.last_page ?? 1);
            } catch (err) {
                if (controller.signal.aborted) return;

                setDoctors([]);
                setTotal(0);
                setLastPage(1);
                setError(
                    err.response?.data?.message ||
                    'Unable to load doctors. Please try again.'
                );
            } finally {
                if (!controller.signal.aborted) {
                    setLoading(false);
                }
            }
        }

        loadDoctors();

        return () => controller.abort();
    }, [token, page, status, debouncedSearch, refreshKey]);

    const activeCount = doctors.filter(
        (doctor) => doctor.is_active
    ).length;

    const inactiveCount = doctors.length - activeCount;

    return (
        <DashboardLayout>
            <div className="doctor-management">
                <header className="doctor-page-header">
                    <div>
                        <span className="doctor-eyebrow">
                            CLINIC NETWORK
                        </span>

                        <h1>Doctor Management</h1>

                        <p>
                            Manage medical professionals across your
                            BookMyDoc clinic network.
                        </p>
                    </div>

                    <button
                        type="button"
                        className="doctor-secondary-button"
                        disabled={loading}
                        onClick={() => setRefreshKey((key) => key + 1)}
                    >
                        <RefreshCw size={17} />
                        Refresh
                    </button>

                    <button
                        type="button"
                        className="doctor-primary-button"
                        onClick={openCreateForm}
                    >
                        <Plus size={19} />
                        Add Doctor
                    </button>
                </header>

                {success && (
                    <div className="doctor-success-banner" role="status">
                        <CheckCircle2 size={21} />
                        <span>{success}</span>

                        <button
                            type="button"
                            aria-label="Dismiss notification"
                            onClick={() => setSuccess('')}
                        >
                            <X size={18} />
                        </button>
                    </div>
                )}

                <section className="doctor-stats-grid">
                    <article className="doctor-stat-card">
                        <div className="doctor-stat-icon">
                            <Stethoscope size={23} />
                        </div>
                        <div>
                            <p>Matching doctors</p>
                            <strong>{loading ? '...' : total}</strong>
                            <small>All matching records</small>
                        </div>
                    </article>

                    <article className="doctor-stat-card">
                        <div className="doctor-stat-icon doctor-stat-green">
                            <Users size={23} />
                        </div>
                        <div>
                            <p>Active doctors</p>
                            <strong>{loading ? '...' : activeCount}</strong>
                            <small>On this page</small>
                        </div>
                    </article>

                    <article className="doctor-stat-card">
                        <div className="doctor-stat-icon doctor-stat-orange">
                            <Users size={23} />
                        </div>
                        <div>
                            <p>Inactive doctors</p>
                            <strong>{loading ? '...' : inactiveCount}</strong>
                            <small>On this page</small>
                        </div>
                    </article>
                </section>

                <section className="doctor-directory-panel">
                    <div className="doctor-panel-heading">
                        <div>
                            <h2>Doctor directory</h2>
                            <p>View registered medical professionals.</p>
                        </div>
                    </div>

                    <div className="doctor-toolbar">
                        <div className="doctor-search">
                            <Search size={19} />

                            <input
                                type="search"
                                aria-label="Search doctors"
                                placeholder="Search name, department or specialisation..."
                                value={search}
                                onChange={(event) =>
                                    setSearch(event.target.value)
                                }
                            />
                        </div>

                        <select
                            aria-label="Filter doctors by status"
                            value={status}
                            onChange={(event) => {
                                setStatus(event.target.value);
                                setPage(1);
                            }}
                        >
                            <option value="">All statuses</option>
                            <option value="1">Active</option>
                            <option value="0">Inactive</option>
                        </select>
                    </div>

                    {loading ? (
                        <div className="doctor-empty-state" role="status">
                            <RefreshCw size={30} className="doctor-spinner" />
                            <h3>Loading doctors...</h3>
                            <p>Retrieving doctor profiles.</p>
                        </div>
                    ) : error ? (
                        <div className="doctor-empty-state" role="alert">
                            <AlertCircle size={34} />
                            <h3>Something went wrong</h3>
                            <p>{error}</p>

                            <button
                                className="doctor-secondary-button"
                                onClick={() =>
                                    setRefreshKey((key) => key + 1)
                                }
                            >
                                Try again
                            </button>
                        </div>
                    ) : doctors.length === 0 ? (
                        <div className="doctor-empty-state">
                            <Stethoscope size={36} />
                            <h3>No doctors found</h3>
                            <p>Try changing your search or status filter.</p>
                        </div>
                    ) : (
                        <div className="doctor-table-wrapper">
                            <table className="doctor-table">
                                <thead>
                                    <tr>
                                        <th>Doctor</th>
                                        <th>Department</th>
                                        <th>Consultation fee</th>
                                        <th>Clinics</th>
                                        <th>Account</th>
                                        <th>Status</th>
                                        <th>Actions</th>
                                    </tr>
                                </thead>

                                <tbody>
                                    {doctors.map((doctor) => {
                                        const assignedClinics = (
                                            doctor.clinics ?? []
                                        ).filter(
                                            (clinic) =>
                                                Boolean(clinic.pivot?.is_active) &&
                                                Boolean(clinic.is_active)
                                        );

                                        return (
                                            <tr key={doctor.id}>
                                                <td>
                                                    <div className="doctor-identity">
                                                        <div className="doctor-avatar">
                                                            <Stethoscope size={20} />
                                                        </div>

                                                        <div>
                                                            <strong>{doctor.name}</strong>
                                                            <small>{doctor.reg_no}</small>
                                                            <small>
                                                                {doctor.experience_years} years experience
                                                            </small>
                                                        </div>
                                                    </div>
                                                </td>

                                                <td>
                                                    <strong>{doctor.department}</strong>
                                                    <small>{doctor.specialisation}</small>
                                                </td>

                                                <td>
                                                    {formatCurrency(doctor.consultation_fee)}
                                                </td>

                                                <td>
                                                    <span className="doctor-clinic-count">
                                                        <Building2 size={16} />
                                                        {assignedClinics.length} assigned
                                                    </span>
                                                </td>

                                                <td>
                                                    {doctor.user ? (
                                                        <>
                                                            <span className="doctor-linked">
                                                                Linked
                                                            </span>
                                                            <small>{doctor.user.email}</small>
                                                        </>
                                                    ) : (
                                                        <span className="doctor-unlinked">
                                                            Not linked
                                                        </span>
                                                    )}
                                                </td>

                                                <td>
                                                    <span className={
                                                        doctor.is_active
                                                            ? 'doctor-status doctor-status-active'
                                                            : 'doctor-status doctor-status-inactive'
                                                    }>
                                                        {doctor.is_active ? 'Active' : 'Inactive'}
                                                    </span>
                                                </td>
                                                <td>
                                                    <button
                                                        type="button"
                                                        className="doctor-edit-button"
                                                        aria-label={`Edit ${doctor.name}`}
                                                        onClick={() => openEditForm(doctor)}
                                                    >
                                                        <Pencil size={15} />
                                                        Edit
                                                    </button>

                                                    <button
                                                        type="button"
                                                        className="doctor-assign-button"
                                                        aria-label={`Assign clinics to ${doctor.name}`}
                                                        onClick={() => openClinicDialog(doctor)}
                                                    >
                                                        <Building2 size={15} />
                                                        Assign clinics
                                                    </button>

                                                    <button
                                                        type="button"
                                                        className="doctor-account-button"
                                                        aria-label={`Manage account for ${doctor.name}`}
                                                        onClick={() => openAccountDialog(doctor)}
                                                    >
                                                        <UserRoundCog size={15} />
                                                        Manage account
                                                    </button>

                                                    <button
                                                        type="button"
                                                        className={
                                                            doctor.is_active
                                                                ? 'doctor-toggle-button deactivate'
                                                                : 'doctor-toggle-button reactivate'
                                                        }
                                                        aria-label={`${doctor.is_active ? 'Deactivate' : 'Reactivate'} ${doctor.name}`}
                                                        onClick={() => openStatusDialog(doctor)}
                                                    >
                                                        {doctor.is_active
                                                            ? <ShieldOff size={15} />
                                                            : <ShieldCheck size={15} />
                                                        }

                                                        {doctor.is_active
                                                            ? 'Deactivate'
                                                            : 'Reactivate'
                                                        }
                                                    </button>
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>
                    )}

                    {!loading && !error && total > 0 && (
                        <footer className="doctor-pagination">
                            <p>
                                Showing {(page - 1) * 10 + 1}-
                                {Math.min(page * 10, total)} of {total} doctors
                            </p>

                            <div className="doctor-pagination-controls">
                                <button
                                    type="button"
                                    aria-label="Previous page"
                                    disabled={page <= 1}
                                    onClick={() => setPage((p) => p - 1)}
                                >
                                    <ChevronLeft size={18} />
                                </button>

                                <span>Page {page} of {lastPage}</span>

                                <button
                                    type="button"
                                    aria-label="Next page"
                                    disabled={page >= lastPage}
                                    onClick={() => setPage((p) => p + 1)}
                                >
                                    <ChevronRight size={18} />
                                </button>
                            </div>
                        </footer>
                    )}
                </section>
            </div>
            {formOpen && (
                <DoctorForm
                    doctor={selectedDoctor}
                    onClose={closeForm}
                    onSuccess={handleFormSuccess}
                />
            )}
            {statusDoctor && (
                <DoctorStatusDialog
                    doctor={statusDoctor}
                    onClose={() => setStatusDoctor(null)}
                    onSuccess={handleStatusSuccess}
                />
            )}
            {clinicDoctor && (
                <DoctorClinicDialog
                    doctor={clinicDoctor}
                    onClose={() => setClinicDoctor(null)}
                    onSuccess={handleClinicSuccess}
                />
            )}
            {accountDoctor && (
                <DoctorAccountDialog
                    doctor={accountDoctor}
                    onClose={() => setAccountDoctor(null)}
                    onSuccess={handleAccountSuccess}
                />
            )}
        </DashboardLayout>
    );
}
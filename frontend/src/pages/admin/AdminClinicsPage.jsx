import ClinicStatusDialog from './ClinicStatusDialog';
import { Power } from 'lucide-react';
import ClinicForm from './ClinicForm';
import './ClinicForm.css';
import { useEffect, useState } from 'react';
import {
    Building2,
    Plus,
    Search,
    MapPin,
    Phone,
    Pencil,
    RefreshCw,
    AlertCircle,
    ChevronLeft,
    ChevronRight,
} from 'lucide-react';

import DashboardLayout from '../../layouts/DashboardLayout';
import useAuth from '../../hooks/useAuth';
import clinicService from '../../services/clinicService';
import './AdminClinicsPage.css';

export default function AdminClinicsPage() {
    const { token } = useAuth();

    const [clinics, setClinics] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [search, setSearch] = useState('');
    const [status, setStatus] = useState('all');
    const [page, setPage] = useState(1);
    const [lastPage, setLastPage] = useState(1);
    const [total, setTotal] = useState(0);
    const [refreshKey, setRefreshKey] = useState(0);
    const [showForm, setShowForm] = useState(false);
    const [editingClinic, setEditingClinic] = useState(null);
    const [statusClinic, setStatusClinic] = useState(null);

    function handleStatusSaved(clinic, message) {
        setStatusClinic(null);
        setSuccessMessage(message);
        setSearch('');
        setStatus('all');
        setPage(1);
        setRefreshKey((key) => key + 1);
    }

    function openEditForm(clinic) {
        setSuccessMessage('');
        setEditingClinic(clinic);
        setShowForm(true);
    }

    function closeClinicForm() {
        setShowForm(false);
        setEditingClinic(null);
    }
    const [successMessage, setSuccessMessage] = useState('');

    function handleClinicSaved(clinic, message) {
        setEditingClinic(null);
        setShowForm(false);
        setSuccessMessage(message || 'Clinic created successfully.');
        setSearch('');
        setStatus('all');
        setPage(1);
        setRefreshKey((key) => key + 1);
    }

    useEffect(() => {
        const controller = new AbortController();

        async function loadClinics() {
            setLoading(true);
            setError('');

            try {
                const params = {
                    page,
                    per_page: 10,
                };

                if (status !== 'all') {
                    params.is_active = status === 'active' ? 1 : 0;
                }

                const result = await clinicService.getAdminClinics(
                    token,
                    params,
                    controller.signal
                );

                if (controller.signal.aborted) return;

                setClinics(result.data);
                setTotal(result.total);
                setLastPage(result.last_page);
            } catch (err) {
                if (controller.signal.aborted) return;

                setError(
                    err.response?.data?.message ||
                    'Unable to load clinics. Please try again.'
                );
            } finally {
                if (!controller.signal.aborted) {
                    setLoading(false);
                }
            }
        }

        loadClinics();

        return () => controller.abort();
    }, [token, page, status, refreshKey]);

    const filteredClinics = clinics.filter((clinic) => {
        const query = search.trim().toLowerCase();

        return [
            clinic.name,
            clinic.code,
            clinic.city,
            clinic.phone,
        ].some((value) =>
            String(value ?? '').toLowerCase().includes(query)
        );
    });

    return (
        <DashboardLayout>
            <section className="clinic-management">
                {statusClinic && (
                    <ClinicStatusDialog
                        clinic={statusClinic}
                        onClose={() => setStatusClinic(null)}
                        onSuccess={handleStatusSaved}
                    />
                )}
                {showForm && (
                    <ClinicForm
                        clinic={editingClinic}
                        onClose={closeClinicForm}
                        onSuccess={handleClinicSaved}
                    />
                )}

                {successMessage && (
                    <div className="clinic-success-message" role="status">
                        <span>{successMessage}</span>

                        <button
                            type="button"
                            aria-label="Dismiss notification"
                            onClick={() => setSuccessMessage('')}
                        >
                            &#10005;
                        </button>
                    </div>
                )}
                <div className="clinic-breadcrumb">
                    Administration / Clinics
                </div>

                <div className="clinic-page-heading">
                    <div>
                        <h1>Manage clinics</h1>
                        <p>
                            Manage healthcare locations across your clinic network.
                        </p>
                    </div>

                    <button
                        type="button"
                        className="btn btn--primary btn--md"
                        onClick={() => { setSuccessMessage(''); setEditingClinic(null); setShowForm(true); }}
                    >
                        <Plus size={18} />
                        Add clinic
                    </button>
                </div>

                <div className="clinic-summary">
                    <div className="clinic-summary-icon">
                        <Building2 size={26} />
                    </div>

                    <div>
                        <p>
                            {status === 'all'
                                ? 'Total clinics'
                                : 'Matching clinics'}
                        </p>
                        <h2>{loading || error ? '-' : total}</h2>
                    </div>
                </div>

                <div className="clinic-panel">
                    <div className="clinic-panel-heading">
                        <div>
                            <h2>Clinic directory</h2>
                            <p>View and manage registered clinic locations.</p>
                        </div>

                        <button
                            type="button"
                            className="btn btn--outline btn--sm"
                            onClick={() => setRefreshKey((key) => key + 1)}
                            disabled={loading}
                        >
                            <RefreshCw size={16} />
                            Refresh
                        </button>
                    </div>

                    <div className="clinic-toolbar">
                        <div className="clinic-search">
                            <Search size={18} />

                            <input
                                type="search"
                                aria-label="Search clinics on this page"
                                placeholder="Search this page..."
                                value={search}
                                onChange={(event) =>
                                    setSearch(event.target.value)
                                }
                            />
                        </div>

                        <select
                            aria-label="Filter clinics by status"
                            value={status}
                            onChange={(event) => {
                                setStatus(event.target.value);
                                setPage(1);
                            }}
                        >
                            <option value="all">All statuses</option>
                            <option value="active">Active</option>
                            <option value="inactive">Inactive</option>
                        </select>
                    </div>

                    {loading ? (
                        <div className="clinic-empty" role="status">
                            <RefreshCw size={28} />
                            <p>Loading clinic records...</p>
                        </div>
                    ) : error ? (
                        <div className="clinic-empty clinic-error" role="alert">
                            <AlertCircle size={28} />
                            <p>{error}</p>

                            <button
                                type="button"
                                className="btn btn--outline btn--sm"
                                onClick={() =>
                                    setRefreshKey((key) => key + 1)
                                }
                            >
                                Try again
                            </button>
                        </div>
                    ) : filteredClinics.length === 0 ? (
                        <div className="clinic-empty">
                            <Building2 size={32} />
                            <h3>No clinics found</h3>
                            <p>Try changing your search or status filter.</p>
                        </div>
                    ) : (
                        <div className="clinic-table-wrapper">
                            <table className="clinic-table">
                                <thead>
                                    <tr>
                                        <th>Clinic name</th>
                                        <th>Location</th>
                                        <th>Contact</th>
                                        <th>Status</th>
                                        <th>Actions</th>
                                    </tr>
                                </thead>

                                <tbody>
                                    {filteredClinics.map((clinic) => (
                                        <tr key={clinic.id}>
                                            <td>
                                                <div className="clinic-name-cell">
                                                    <div className="clinic-avatar">
                                                        <Building2 size={20} />
                                                    </div>

                                                    <div>
                                                        <strong>{clinic.name}</strong>
                                                        <span>{clinic.code}</span>
                                                    </div>
                                                </div>
                                            </td>

                                            <td>
                                                <div className="clinic-detail">
                                                    <MapPin size={15} />
                                                    {clinic.city}, {clinic.state}
                                                </div>
                                            </td>

                                            <td>
                                                <div className="clinic-detail">
                                                    <Phone size={15} />
                                                    {clinic.phone}
                                                </div>
                                            </td>

                                            <td>
                                                <span className={
                                                    clinic.is_active
                                                        ? 'clinic-status active'
                                                        : 'clinic-status inactive'
                                                }>
                                                    {clinic.is_active
                                                        ? 'Active'
                                                        : 'Inactive'}
                                                </span>
                                            </td>

                                            <td>
                                                <div className="clinic-row-actions">
                                                    <button
                                                        type="button"
                                                        className="clinic-action"
                                                        aria-label={`Edit ${clinic.name}`}
                                                        title="Edit clinic"
                                                        onClick={() => openEditForm(clinic)}
                                                    >
                                                        <Pencil size={17} />
                                                    </button>

                                                    <button
                                                        type="button"
                                                        className={
                                                            clinic.is_active
                                                                ? 'clinic-action clinic-action--deactivate'
                                                                : 'clinic-action clinic-action--reactivate'
                                                        }
                                                        aria-label={`${clinic.is_active ? 'Deactivate' : 'Reactivate'} ${clinic.name}`}
                                                        title={clinic.is_active ? 'Deactivate clinic' : 'Reactivate clinic'}
                                                        onClick={() => {
                                                            setSuccessMessage('');
                                                            setStatusClinic(clinic);
                                                        }}
                                                    >
                                                        <Power size={17} />
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}

                    {!loading && !error && (
                        <div className="clinic-pagination">
                            <p>
                                Page {page} of {lastPage} - {total} clinics
                            </p>

                            <div className="clinic-pagination-buttons">
                                <button
                                    type="button"
                                    aria-label="Previous page"
                                    disabled={page <= 1}
                                    onClick={() => setPage((value) => value - 1)}
                                >
                                    <ChevronLeft size={18} />
                                </button>

                                <button
                                    type="button"
                                    aria-label="Next page"
                                    disabled={page >= lastPage}
                                    onClick={() => setPage((value) => value + 1)}
                                >
                                    <ChevronRight size={18} />
                                </button>
                            </div>
                        </div>
                    )}
                </div>
            </section>
        </DashboardLayout>
    );
}

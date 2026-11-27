import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
    Stethoscope,
    Search,
    Building2,
    SlidersHorizontal,
    RefreshCw,
    AlertCircle,
    LoaderCircle,
    ChevronLeft,
    ChevronRight,
    Users,
    X,
} from 'lucide-react';

import DoctorCard from '../../components/doctors/DoctorCard';
import doctorService from '../../services/doctorService';
import clinicService from '../../services/clinicService';

import './DoctorsPage.css';

const PAGE_SIZE = 9;

export default function DoctorsPage() {
    const [searchParams] = useSearchParams();

    const [doctors, setDoctors] = useState([]);
    const [clinics, setClinics] = useState([]);

    const [search, setSearch] = useState('');
    const [debouncedSearch, setDebouncedSearch] = useState('');

    const [department, setDepartment] = useState('');
    const [specialisation, setSpecialisation] = useState('');

    const [clinicId, setClinicId] = useState(() => {
        const value = searchParams.get('clinic') || '';

        return /^[1-9]\d*$/.test(value) ? value : '';
    });

    const [page, setPage] = useState(1);
    const [lastPage, setLastPage] = useState(1);
    const [total, setTotal] = useState(0);

    const [loading, setLoading] = useState(true);
    const [clinicsLoading, setClinicsLoading] = useState(true);

    const [error, setError] = useState('');
    const [clinicError, setClinicError] = useState('');

    const [refreshKey, setRefreshKey] = useState(0);
    const [clinicRefreshKey, setClinicRefreshKey] = useState(0);

    const hasFilters = Boolean(
        search ||
        department ||
        specialisation ||
        clinicId
    );

    // Debounce search input.

    useEffect(() => {
        const timer = setTimeout(() => {
            setDebouncedSearch(search.trim());
            setPage(1);
        }, 400);

        return () => clearTimeout(timer);
    }, [search]);

    // Retrieve all active clinics for the filter.

    useEffect(() => {
        const controller = new AbortController();

        async function loadClinics() {
            setClinicsLoading(true);
            setClinicError('');

            try {
                const records = [];

                let currentPage = 1;
                let finalPage = 1;

                do {
                    const response =
                        await clinicService.getPublicClinics(
                            {
                                page: currentPage,
                                per_page: 100,
                            },
                            controller.signal
                        );

                    if (controller.signal.aborted) {
                        return;
                    }

                    records.push(...(response.data || []));

                    finalPage = response.last_page || 1;
                    currentPage += 1;

                } while (currentPage <= finalPage);

                if (!controller.signal.aborted) {
                    setClinics(records);
                }
            } catch (err) {
                if (!controller.signal.aborted) {
                    setClinicError(
                        err.response?.data?.message ||
                        'Unable to load clinic filters.'
                    );
                }
            } finally {
                if (!controller.signal.aborted) {
                    setClinicsLoading(false);
                }
            }
        }

        loadClinics();

        return () => controller.abort();
    }, [clinicRefreshKey]);

    // Retrieve doctors using server-side filters.

    useEffect(() => {
        const controller = new AbortController();

        async function loadDoctors() {
            setLoading(true);
            setError('');

            const params = {
                page,
                per_page: PAGE_SIZE,
            };

            if (debouncedSearch) {
                params.search = debouncedSearch;
            }

            if (department.trim()) {
                params.department = department.trim();
            }

            if (specialisation.trim()) {
                params.specialisation = specialisation.trim();
            }

            if (clinicId) {
                params.clinic_id = Number(clinicId);
            }

            try {
                const response =
                    await doctorService.getPublicDoctors(
                        params,
                        controller.signal
                    );

                if (!controller.signal.aborted) {
                    const finalPage = response.last_page || 1;

                    if (page > finalPage) {
                        setPage(finalPage);
                        return;
                    }

                    setDoctors(response.data || []);
                    setTotal(response.total || 0);
                    setLastPage(finalPage);
                }
            } catch (err) {
                if (!controller.signal.aborted) {
                    setError(
                        err.response?.data?.message ||
                        'Unable to load doctors. Please try again.'
                    );
                }
            } finally {
                if (!controller.signal.aborted) {
                    setLoading(false);
                }
            }
        }

        loadDoctors();

        return () => controller.abort();
    }, [
        debouncedSearch,
        department,
        specialisation,
        clinicId,
        page,
        refreshKey,
    ]);

    function resetFilters() {
        setSearch('');
        setDebouncedSearch('');
        setDepartment('');
        setSpecialisation('');
        setClinicId('');
        setPage(1);
    }

    function refreshDoctors() {
        setRefreshKey((key) => key + 1);
    }

    function changePage(nextPage) {
        if (
            nextPage < 1 ||
            nextPage > lastPage ||
            loading
        ) {
            return;
        }

        setPage(nextPage);
    }

    const firstRecord =
        total === 0 ? 0 : (page - 1) * PAGE_SIZE + 1;

    const lastRecord = Math.min(
        page * PAGE_SIZE,
        total
    );

    return (
        <main className="public-doctors-page">

            {/* Directory introduction */}

            <section className="doctors-hero">
                <div className="container doctors-hero-inner">

                    <div className="doctors-hero-content">
                        <span className="doctors-eyebrow">
                            <Stethoscope size={16} />
                            OUR CLINIC NETWORK
                        </span>

                        <h1>
                            Find the right doctor
                            <span> for your healthcare needs.</span>
                        </h1>

                        <p>
                            Explore our network of doctors,
                            compare specialisations and
                            consultation locations, and
                            choose the right care for you.
                        </p>
                    </div>

                    <div
                        className="doctors-hero-illustration"
                        aria-hidden="true"
                    >
                        <Stethoscope
                            size={110}
                            strokeWidth={1.2}
                        />
                    </div>
                </div>
            </section>

            <section className="doctors-directory">
                <div className="container">

                    {/* Search and filters */}

                    <div className="doctors-filter-panel">

                        <div className="doctors-filter-heading">
                            <div>
                                <SlidersHorizontal size={20} />
                                <h2>Find your specialist</h2>
                            </div>

                            {hasFilters && (
                                <button
                                    type="button"
                                    className="doctors-reset-button"
                                    onClick={resetFilters}
                                >
                                    <X size={16} />
                                    Reset filters
                                </button>
                            )}
                        </div>

                        <div className="doctors-search-field">
                            <Search
                                size={21}
                                aria-hidden="true"
                            />

                            <input
                                type="search"
                                aria-label="Search doctors"
                                placeholder="Search by doctor name, department or specialisation..."
                                value={search}
                                maxLength={150}
                                onChange={(event) =>
                                    setSearch(event.target.value)
                                }
                            />

                            {search && (
                                <button
                                    type="button"
                                    aria-label="Clear search"
                                    onClick={() => {
                                        setSearch('');
                                        setDebouncedSearch('');
                                        setPage(1);
                                    }}
                                >
                                    <X size={18} />
                                </button>
                            )}
                        </div>

                        <div className="doctors-filter-grid">

                            <div className="doctors-filter-field">
                                <label htmlFor="doctor-department">
                                    Department
                                </label>

                                <input
                                    id="doctor-department"
                                    type="text"
                                    placeholder="e.g. Cardiology"
                                    maxLength={100}
                                    value={department}
                                    onChange={(event) => {
                                        setDepartment(
                                            event.target.value
                                        );
                                        setPage(1);
                                    }}
                                />
                            </div>

                            <div className="doctors-filter-field">
                                <label htmlFor="doctor-specialisation">
                                    Specialisation
                                </label>

                                <input
                                    id="doctor-specialisation"
                                    type="text"
                                    placeholder="e.g. Orthopaedic Surgery"
                                    maxLength={100}
                                    value={specialisation}
                                    onChange={(event) => {
                                        setSpecialisation(
                                            event.target.value
                                        );
                                        setPage(1);
                                    }}
                                />
                            </div>

                            <div className="doctors-filter-field">
                                <label htmlFor="doctor-clinic">
                                    <Building2 size={15} />
                                    Clinic location
                                </label>

                                <select
                                    id="doctor-clinic"
                                    value={clinicId}
                                    disabled={clinicsLoading}
                                    onChange={(event) => {
                                        setClinicId(
                                            event.target.value
                                        );
                                        setPage(1);
                                    }}
                                >
                                    <option value="">
                                        {clinicsLoading
                                            ? 'Loading clinics...'
                                            : 'All clinics'}
                                    </option>

                                    {clinicId &&
                                        !clinics.some(
                                            (clinic) =>
                                                String(clinic.id) ===
                                                clinicId
                                        ) && (
                                            <option value={clinicId}>
                                                Selected clinic
                                            </option>
                                        )}

                                    {clinics.map((clinic) => (
                                        <option
                                            key={clinic.id}
                                            value={String(clinic.id)}
                                        >
                                            {clinic.name}
                                        </option>
                                    ))}
                                </select>
                            </div>
                        </div>

                        <p className="doctors-filter-hint">
                            Department and specialisation filters
                            use exact names. Use the search box
                            for partial matches.
                        </p>

                        {clinicError && (
                            <div
                                className="doctors-clinic-error"
                                role="alert"
                            >
                                <AlertCircle size={17} />
                                <span>{clinicError}</span>

                                <button
                                    type="button"
                                    onClick={() =>
                                        setClinicRefreshKey(
                                            (key) => key + 1
                                        )
                                    }
                                >
                                    Retry
                                </button>
                            </div>
                        )}
                    </div>

                    {/* Results summary */}

                    <div className="doctors-results-header">
                        <div className="doctors-results-summary">
                            <Users size={22} />

                            <div>
                                <h2>
                                    {loading
                                        ? 'Finding doctors...'
                                        : error
                                            ? 'Doctor directory'
                                            : `${total} ${
                                                total === 1
                                                    ? 'doctor'
                                                    : 'doctors'
                                            } found`}
                                </h2>

                                {!loading && !error && total > 0 && (
                                    <p>
                                        Showing {firstRecord}-
                                        {lastRecord} of {total} doctors
                                    </p>
                                )}
                            </div>
                        </div>

                        <button
                            type="button"
                            className="doctors-refresh-button"
                            disabled={loading}
                            onClick={refreshDoctors}
                        >
                            <RefreshCw
                                size={17}
                                className={
                                    loading
                                        ? 'doctors-spinner'
                                        : ''
                                }
                            />
                            Refresh
                        </button>
                    </div>

                    {/* Loading state */}

                    {loading && (
                        <div
                            className="doctors-state-panel"
                            role="status"
                        >
                            <LoaderCircle
                                size={36}
                                className="doctors-spinner"
                            />

                            <h3>Loading doctors</h3>

                            <p>
                                Retrieving doctor profiles
                                from our clinic network.
                            </p>
                        </div>
                    )}

                    {/* Error state */}

                    {!loading && error && (
                        <div
                            className="doctors-state-panel doctors-error-state"
                            role="alert"
                        >
                            <AlertCircle size={36} />

                            <h3>Unable to load doctors</h3>

                            <p>{error}</p>

                            <button
                                type="button"
                                onClick={refreshDoctors}
                            >
                                <RefreshCw size={16} />
                                Try again
                            </button>
                        </div>
                    )}

                    {/* Empty state */}

                    {!loading &&
                        !error &&
                        doctors.length === 0 && (
                            <div className="doctors-state-panel">
                                <Stethoscope size={42} />

                                <h3>No doctors found</h3>

                                <p>
                                    {hasFilters
                                        ? 'Try a different search or adjust your filters.'
                                        : 'Doctor profiles will appear here when they become available.'}
                                </p>

                                {hasFilters && (
                                    <button
                                        type="button"
                                        onClick={resetFilters}
                                    >
                                        Clear all filters
                                    </button>
                                )}
                            </div>
                        )}

                    {/* Doctor profile cards */}

                    {!loading &&
                        !error &&
                        doctors.length > 0 && (
                            <div className="public-doctors-grid">
                                {doctors.map((doctor) => (
                                    <DoctorCard
                                        key={doctor.id}
                                        doctor={doctor}
                                        selectedClinicId={clinicId}
                                    />
                                ))}
                            </div>
                        )}

                    {/* Server-side pagination */}

                    {!loading &&
                        !error &&
                        lastPage > 1 && (
                            <nav
                                className="doctors-pagination"
                                aria-label="Doctor directory pagination"
                            >
                                <button
                                    type="button"
                                    disabled={page <= 1}
                                    onClick={() =>
                                        changePage(page - 1)
                                    }
                                >
                                    <ChevronLeft size={18} />
                                    Previous
                                </button>

                                <span>
                                    Page <strong>{page}</strong>
                                    {' '}of {lastPage}
                                </span>

                                <button
                                    type="button"
                                    disabled={page >= lastPage}
                                    onClick={() =>
                                        changePage(page + 1)
                                    }
                                >
                                    Next
                                    <ChevronRight size={18} />
                                </button>
                            </nav>
                        )}
                </div>
            </section>
        </main>
    );
}
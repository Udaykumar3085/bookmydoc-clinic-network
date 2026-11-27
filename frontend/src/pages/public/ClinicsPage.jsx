import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
    Building2,
    MapPin,
    Phone,
    Mail,
    ArrowRight,
    Search,
    RefreshCw,
    AlertCircle,
    ChevronLeft,
    ChevronRight,
} from 'lucide-react';

import clinicService from '../../services/clinicService';
import './ClinicsPage.css';

export default function ClinicsPage() {
    const [clinics, setClinics] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [cityInput, setCityInput] = useState('');
    const [city, setCity] = useState('');
    const [page, setPage] = useState(1);
    const [lastPage, setLastPage] = useState(1);
    const [total, setTotal] = useState(0);
    const [refreshKey, setRefreshKey] = useState(0);

    useEffect(() => {
        const controller = new AbortController();

        async function loadClinics() {
            setLoading(true);
            setError('');

            try {
                const params = {
                    page,
                    per_page: 9,
                };

                if (city) {
                    params.city = city;
                }

                const result = await clinicService.getPublicClinics(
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
                    'Unable to load our clinic locations. Please try again.'
                );
            } finally {
                if (!controller.signal.aborted) {
                    setLoading(false);
                }
            }
        }

        loadClinics();

        return () => controller.abort();
    }, [city, page, refreshKey]);

    function handleSearch(event) {
        event.preventDefault();
        setCity(cityInput.trim());
        setPage(1);
    }

    function clearSearch() {
        setCityInput('');
        setCity('');
        setPage(1);
    }

    return (
        <main className="public-clinics">
            <section className="public-clinics-hero">
                <div className="container">
                    <div className="public-clinics-eyebrow">
                        <Building2 size={18} />
                        Our healthcare network
                    </div>

                    <h1>Find a clinic near you</h1>

                    <p>
                        Explore our clinic locations and find the right
                        place for your healthcare needs.
                    </p>

                    <form
                        className="public-clinics-search"
                        onSubmit={handleSearch}
                    >
                        <div className="public-clinics-search-input">
                            <Search size={20} />

                            <input
                                type="search"
                                aria-label="Search clinics by city"
                                placeholder="Enter city, e.g. Bengaluru"
                                value={cityInput}
                                maxLength={100}
                                onChange={(event) =>
                                    setCityInput(event.target.value)
                                }
                            />
                        </div>

                        <button
                            type="submit"
                            className="btn btn--primary btn--lg"
                        >
                            Find clinics
                        </button>
                    </form>
                </div>
            </section>

            <section className="container section">
                <div className="public-clinics-heading">
                    <div>
                        <h2>Our clinic locations</h2>

                        <p aria-live="polite">
                            {loading
                                ? 'Finding clinics...'
                                : error
                                    ? 'Clinic locations unavailable'
                                    : `${total} clinic${total === 1 ? '' : 's'} available${city ? ` in ${city}` : ''}`}
                        </p>
                    </div>

                    {city && (
                        <button
                            type="button"
                            className="btn btn--outline btn--sm"
                            onClick={clearSearch}
                        >
                            Clear filter
                        </button>
                    )}
                </div>

                {loading ? (
                    <div
                        className="public-clinics-empty"
                        role="status"
                    >
                        <RefreshCw
                            size={30}
                            className="public-clinics-spinner"
                        />
                        <p>Loading clinic locations...</p>
                    </div>
                ) : error ? (
                    <div
                        className="public-clinics-empty"
                        role="alert"
                    >
                        <AlertCircle size={32} />
                        <h3>Something went wrong</h3>
                        <p>{error}</p>

                        <button
                            type="button"
                            className="btn btn--primary btn--md"
                            onClick={() =>
                                setRefreshKey((key) => key + 1)
                            }
                        >
                            Try again
                        </button>
                    </div>
                ) : clinics.length === 0 ? (
                    <div className="public-clinics-empty">
                        <Building2 size={36} />
                        <h3>No clinics found</h3>
                        <p>
                            Try searching for another city or
                            view all available clinics.
                        </p>

                        <button
                            type="button"
                            className="btn btn--outline btn--md"
                            onClick={clearSearch}
                        >
                            View all clinics
                        </button>
                    </div>
                ) : (
                    <div className="public-clinics-grid">
                        {clinics.map((clinic) => (
                            <article
                                className="public-clinic-card"
                                key={clinic.id}
                            >
                                <div className="public-clinic-banner">
                                    <div className="public-clinic-icon">
                                        <Building2 size={42} />
                                    </div>

                                    <span className="public-clinic-badge">
                                        Active location
                                    </span>
                                </div>

                                <div className="public-clinic-body">
                                    <span className="public-clinic-code">
                                        {clinic.code}
                                    </span>

                                    <h3>{clinic.name}</h3>

                                    <div className="public-clinic-location">
                                        <MapPin size={16} />
                                        {clinic.city}, {clinic.state}
                                    </div>

                                    <div className="public-clinic-details">
                                        <div>
                                            <MapPin size={18} />
                                            <span>
                                                {clinic.address},
                                                {' '}{clinic.postal_code}
                                            </span>
                                        </div>

                                        <div>
                                            <Phone size={18} />
                                            <a href={`tel:${clinic.phone}`}>
                                                {clinic.phone}
                                            </a>
                                        </div>

                                        {clinic.email && (
                                            <div>
                                                <Mail size={18} />
                                                <a href={`mailto:${clinic.email}`}>
                                                    {clinic.email}
                                                </a>
                                            </div>
                                        )}
                                    </div>

                                    <Link
                                        to={`/appointments/book?clinic=${clinic.id}`}
                                        className="btn btn--primary btn--md public-clinic-book"
                                    >
                                        Book appointment
                                        <ArrowRight size={17} />
                                    </Link>
                                </div>
                            </article>
                        ))}
                    </div>
                )}

                {!loading && !error && lastPage > 1 && (
                    <div className="public-clinics-pagination">
                        <button
                            type="button"
                            className="btn btn--outline btn--md"
                            disabled={page <= 1}
                            onClick={() => setPage((value) => value - 1)}
                        >
                            <ChevronLeft size={18} />
                            Previous
                        </button>

                        <span>Page {page} of {lastPage}</span>

                        <button
                            type="button"
                            className="btn btn--outline btn--md"
                            disabled={page >= lastPage}
                            onClick={() => setPage((value) => value + 1)}
                        >
                            Next
                            <ChevronRight size={18} />
                        </button>
                    </div>
                )}
            </section>
        </main>
    );
}

import { formatAppointmentTime } from '../../utils/schedulingTime';
import { useEffect, useState } from 'react';
import {
    CalendarClock,
    CalendarCheck,
    CalendarOff,
    RefreshCw,
    AlertCircle,
    LoaderCircle,
    ChevronLeft,
    ChevronRight,
    LockKeyhole,
    Unlock,
    ShieldCheck,
} from 'lucide-react';

import useAuth from '../../hooks/useAuth';
import schedulingService from '../../services/schedulingService';
import './AppointmentSlotsPanel.css';

const PAGE_SIZE = 20;

function parseDateTime(value) {
    if (!value) return null;

    const raw = String(value).replace(' ', 'T');

    const normalized = /(?:Z|[+-]\d{2}:\d{2})$/i.test(raw)
        ? raw
        : `${raw}Z`;

    const date = new Date(normalized);

    return Number.isNaN(date.getTime())
        ? null
        : date;
}

function formatDate(value) {
    const date = parseDateTime(value);

    if (!date) return '—';

    return new Intl.DateTimeFormat('en-IN', {
        weekday: 'short',
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        timeZone: 'Asia/Kolkata',
    }).format(date);
}

const formatTime = formatAppointmentTime;

const STATUS_LABELS = {
    available: 'Available',
    booked: 'Booked',
    blocked: 'Blocked',
};

export default function AppointmentSlotsPanel({
    scheduleId = null,
    onSlotAction,
    refreshKey = 0,
}) {
    const { token } = useAuth();

    const [slots, setSlots] = useState([]);
    const [status, setStatus] = useState('');
    const [date, setDate] = useState('');
    const [upcoming, setUpcoming] = useState(true);
    const [page, setPage] = useState(1);
    const [lastPage, setLastPage] = useState(1);
    const [total, setTotal] = useState(0);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [localRefresh, setLocalRefresh] = useState(0);

    useEffect(() => {
        setPage(1);
    }, [scheduleId]);

    useEffect(() => {
        const controller = new AbortController();

        async function loadSlots() {
            setLoading(true);
            setError('');

            try {
                const params = {
                    page,
                    per_page: PAGE_SIZE,
                };

                if (status) {
                    params.status = status;
                }

                if (date) {
                    params.date = date;
                }

                if (upcoming) {
                    params.upcoming = 1;
                }

                if (scheduleId) {
                    params.schedule_id = scheduleId;
                }

                const response =
                    await schedulingService.getAppointmentSlots(
                        token,
                        params,
                        controller.signal
                    );

                if (controller.signal.aborted) return;

                const finalPage = response.last_page || 1;

                if (page > finalPage) {
                    setPage(finalPage);
                    return;
                }

                setSlots(response.data || []);
                setTotal(response.total || 0);
                setLastPage(finalPage);
            } catch (err) {
                if (controller.signal.aborted) return;

                setError(
                    err.response?.data?.message ||
                    'Unable to load appointment slots.'
                );

                setSlots([]);
                setTotal(0);
                setLastPage(1);
            } finally {
                if (!controller.signal.aborted) {
                    setLoading(false);
                }
            }
        }

        if (token) loadSlots();

        return () => controller.abort();
    }, [
        token,
        scheduleId,
        status,
        date,
        upcoming,
        page,
        refreshKey,
        localRefresh,
    ]);

    const availableCount = slots.filter(
        (slot) => slot.status === 'available'
    ).length;

    const bookedCount = slots.filter(
        (slot) => slot.status === 'booked'
    ).length;

    const blockedCount = slots.filter(
        (slot) => slot.status === 'blocked'
    ).length;

    function resetFilters() {
        setStatus('');
        setDate('');
        setUpcoming(true);
        setPage(1);
    }

    return (
        <section
            className="scheduling-panel appointment-slots-panel"
            aria-label="Appointment slot management"
        >
            <header className="scheduling-panel-heading">
                <div>
                    <h2>Appointment slots</h2>

                    <p>
                        Manage individual appointment availability.
                        All dates and times are displayed in IST.
                    </p>
                </div>

                <button
                    type="button"
                    className="scheduling-button secondary"
                    disabled={loading}
                    onClick={() => setLocalRefresh(
                        (value) => value + 1
                    )}
                >
                    <RefreshCw size={16} />
                    Refresh
                </button>
            </header>

            <div className="appointment-slot-stats">
                {[
                    {
                        label: 'Available',
                        count: availableCount,
                        status: 'available',
                        Icon: CalendarCheck,
                    },
                    {
                        label: 'Booked',
                        count: bookedCount,
                        status: 'booked',
                        Icon: CalendarClock,
                    },
                    {
                        label: 'Blocked',
                        count: blockedCount,
                        status: 'blocked',
                        Icon: CalendarOff,
                    },
                ].map(({ label, count, status, Icon }) => (
                    <article
                        key={status}
                        className={`appointment-slot-stat ${status}`}
                    >
                        <Icon size={22} />

                        <div>
                            <span>{label}</span>
                            <strong>
                                {loading ? '—' : count}
                            </strong>
                            <small>On this page</small>
                        </div>
                    </article>
                ))}
            </div>

            <div className="scheduling-filters appointment-slot-filters">
                <label>
                    Slot status

                    <select
                        value={status}
                        onChange={(event) => {
                            setStatus(event.target.value);
                            setPage(1);
                        }}
                    >
                        <option value="">All statuses</option>
                        <option value="available">Available</option>
                        <option value="booked">Booked</option>
                        <option value="blocked">Blocked</option>
                    </select>
                </label>

                <label>
                    Appointment date

                    <input
                        type="date"
                        value={date}
                        onChange={(event) => {
                            setDate(event.target.value);
                            setPage(1);
                        }}
                    />
                </label>

                <label className="appointment-upcoming-filter">
                    <input
                        type="checkbox"
                        checked={upcoming}
                        onChange={(event) => {
                            setUpcoming(event.target.checked);
                            setPage(1);
                        }}
                    />

                    Upcoming slots only
                </label>

                <button
                    type="button"
                    className="scheduling-button secondary"
                    onClick={resetFilters}
                >
                    Reset filters
                </button>
            </div>

            {loading ? (
                <div
                    className="scheduling-state"
                    role="status"
                >
                    <LoaderCircle
                        size={32}
                        className="scheduling-spinner"
                    />

                    <h3>Loading appointment slots</h3>

                    <p>
                        Retrieving appointment availability.
                    </p>
                </div>
            ) : error ? (
                <div
                    className="scheduling-state error"
                    role="alert"
                >
                    <AlertCircle size={32} />

                    <h3>Unable to load appointment slots</h3>

                    <p>{error}</p>

                    <button
                        type="button"
                        className="scheduling-button secondary"
                        onClick={() => setLocalRefresh(
                            (value) => value + 1
                        )}
                    >
                        Try again
                    </button>
                </div>
            ) : slots.length === 0 ? (
                <div className="scheduling-state">
                    <CalendarClock size={42} />

                    <h3>No appointment slots found</h3>

                    <p>
                        Generate slots from an active doctor schedule
                        or change the selected filters.
                    </p>

                    <button
                        type="button"
                        className="scheduling-button secondary"
                        onClick={resetFilters}
                    >
                        Reset filters
                    </button>
                </div>
            ) : (
                <>
                    <div className="scheduling-table-wrap">
                        <table className="scheduling-table appointment-slots-table">
                            <thead>
                                <tr>
                                    <th scope="col">Doctor</th>
                                    <th scope="col">Clinic</th>
                                    <th scope="col">Appointment date</th>
                                    <th scope="col">Time (IST)</th>
                                    <th scope="col">Status</th>
                                    <th scope="col">Actions</th>
                                </tr>
                            </thead>

                            <tbody>
                                {slots.map((slot) => {
                                    const start = parseDateTime(
                                        slot.start_at
                                    );

                                    const isPast =
                                        !start ||
                                        start.getTime() <= Date.now();

                                    const canBlock =
                                        !isPast &&
                                        slot.status === 'available';

                                    const canUnblock =
                                        !isPast &&
                                        slot.status === 'blocked' &&
                                        Boolean(slot.doctor?.is_active) &&
                                        Boolean(slot.clinic?.is_active) &&
                                        Boolean(slot.doctor_schedule?.is_active);

                                    return (
                                        <tr key={slot.id}>
                                            <td>
                                                <strong>
                                                    {slot.doctor?.name || '—'}
                                                </strong>

                                                <small>
                                                    {slot.doctor?.department}
                                                </small>
                                            </td>

                                            <td>
                                                <strong>
                                                    {slot.clinic?.name || '—'}
                                                </strong>

                                                <small>
                                                    {slot.clinic?.city}
                                                </small>
                                            </td>

                                            <td>
                                                {formatDate(slot.start_at)}
                                            </td>

                                            <td>
                                                <span className="appointment-slot-time">
                                                    {formatTime(slot.start_at)}
                                                    {' – '}
                                                    {formatTime(slot.end_at)}
                                                </span>
                                            </td>

                                            <td>
                                                <span
                                                    className={`scheduling-status ${slot.status}`}
                                                >
                                                    {STATUS_LABELS[slot.status] || 'Unknown'}
                                                </span>

                                                {slot.blocked_reason && (
                                                    <small className="appointment-block-reason">
                                                        {slot.blocked_reason}
                                                    </small>
                                                )}
                                            </td>

                                            <td>
                                                {slot.status === 'booked' ? (
                                                    <span className="appointment-slot-protected">
                                                        <ShieldCheck size={16} />
                                                        Booking protected
                                                    </span>
                                                ) : isPast ? (
                                                    <span className="appointment-slot-protected">
                                                        Past slot
                                                    </span>
                                                ) : canBlock ? (
                                                    <button
                                                        type="button"
                                                        className="scheduling-button danger"
                                                        disabled={!onSlotAction}
                                                        onClick={() => onSlotAction(
                                                            slot,
                                                            'block'
                                                        )}
                                                    >
                                                        <LockKeyhole size={15} />
                                                        Block slot
                                                    </button>
                                                ) : canUnblock ? (
                                                    <button
                                                        type="button"
                                                        className="scheduling-button secondary"
                                                        disabled={!onSlotAction}
                                                        onClick={() => onSlotAction(
                                                            slot,
                                                            'unblock'
                                                        )}
                                                    >
                                                        <Unlock size={15} />
                                                        Unblock slot
                                                    </button>
                                                ) : (
                                                    <span className="appointment-slot-protected">
                                                        Unavailable
                                                    </span>
                                                )}
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>

                    <footer className="scheduling-pagination">
                        <span>
                            Page {page} of {lastPage}
                            {' · '}
                            {total} matching slots
                        </span>

                        <div>
                            <button
                                type="button"
                                className="scheduling-button secondary"
                                disabled={page <= 1}
                                onClick={() => setPage(
                                    (value) => value - 1
                                )}
                            >
                                <ChevronLeft size={16} />
                                Previous
                            </button>

                            <button
                                type="button"
                                className="scheduling-button secondary"
                                disabled={page >= lastPage}
                                onClick={() => setPage(
                                    (value) => value + 1
                                )}
                            >
                                Next
                                <ChevronRight size={16} />
                            </button>
                        </div>
                    </footer>
                </>
            )}
        </section>
    );
}
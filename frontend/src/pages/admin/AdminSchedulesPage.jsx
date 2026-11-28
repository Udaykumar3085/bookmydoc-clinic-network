import { formatScheduleTime } from '../../utils/schedulingTime';
import { useEffect, useState } from 'react';
import {
    CalendarDays,
    CalendarCheck,
    CalendarOff,
    RefreshCw,
    Plus,
    AlertCircle,
    LoaderCircle,
    ChevronLeft,
    ChevronRight,
    Clock,
    CalendarRange,
    Ban,
} from 'lucide-react';

import DashboardLayout from '../../layouts/DashboardLayout';
import useAuth from '../../hooks/useAuth';
import schedulingService from '../../services/schedulingService';
import ScheduleForm from '../../components/scheduling/ScheduleForm';
import GenerateSlotsDialog from '../../components/scheduling/GenerateSlotsDialog';
import DeactivateScheduleDialog from '../../components/scheduling/DeactivateScheduleDialog';
import AppointmentSlotsPanel from '../../components/scheduling/AppointmentSlotsPanel';
import SlotActionDialog from '../../components/scheduling/SlotActionDialog';
import { CalendarClock } from 'lucide-react';
import { CheckCircle2, X } from 'lucide-react';
import './AdminSchedulesPage.css';

const WEEKDAYS = {
    1: 'Monday',
    2: 'Tuesday',
    3: 'Wednesday',
    4: 'Thursday',
    5: 'Friday',
    6: 'Saturday',
    7: 'Sunday',
};

const formatTime = formatScheduleTime;

const formatDate = (value) => {
    if (!value) return 'No end date';

    const date = new Date(
        `${String(value).slice(0, 10)}T00:00:00+05:30`
    );

    if (Number.isNaN(date.getTime())) return '—';

    return new Intl.DateTimeFormat('en-IN', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        timeZone: 'Asia/Kolkata',
    }).format(date);
};

export default function AdminSchedulesPage() {
    const { token } = useAuth();

    const [schedules, setSchedules] = useState([]);
    const [status, setStatus] = useState('');
    const [weekday, setWeekday] = useState('');
    const [page, setPage] = useState(1);
    const [lastPage, setLastPage] = useState(1);
    const [total, setTotal] = useState(0);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [refreshKey, setRefreshKey] = useState(0);
    const [showScheduleForm, setShowScheduleForm] = useState(false);
    const [generationSchedule, setGenerationSchedule] = useState(null);
    const [deactivationSchedule, setDeactivationSchedule] = useState(null);
    const [activeTab, setActiveTab] = useState('schedules');
    const [slotAction, setSlotAction] = useState(null);
    const [successMessage, setSuccessMessage] = useState('');

    useEffect(() => {
        const controller = new AbortController();

        async function loadSchedules() {
            setLoading(true);
            setError('');

            try {
                const params = {
                    page,
                    per_page: 15,
                };

                if (status !== '') {
                    params.is_active = Number(status);
                }

                if (weekday !== '') {
                    params.day_of_week = Number(weekday);
                }

                const response =
                    await schedulingService.getSchedules(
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

                setSchedules(response.data || []);
                setTotal(response.total || 0);
                setLastPage(finalPage);
            } catch (err) {
                if (controller.signal.aborted) return;

                setError(
                    err.response?.data?.message ||
                    'Unable to load doctor schedules.'
                );

                setSchedules([]);
                setTotal(0);
                setLastPage(1);
            } finally {
                if (!controller.signal.aborted) {
                    setLoading(false);
                }
            }
        }

        if (token) {
            loadSchedules();
        }

        return () => controller.abort();
    }, [token, page, status, weekday, refreshKey]);

    const activeCount = schedules.filter(
        (schedule) => schedule.is_active
    ).length;

    const inactiveCount = schedules.length - activeCount;

    function handleScheduleCreated(message) {
        setShowScheduleForm(false);
        setSuccessMessage(message);
        setStatus('');
        setWeekday('');
        setPage(1);
        setRefreshKey((value) => value + 1);
    }

    function handleSlotsGenerated(message) {
        setGenerationSchedule(null);
        setSuccessMessage(message);
        setRefreshKey((value) => value + 1);
    }

    function handleScheduleDeactivated(message) {
        setDeactivationSchedule(null);
        setSuccessMessage(message);
        setRefreshKey((value) => value + 1);
    }

    function handleSlotAction(slot, action) {
        setSuccessMessage('');
        setSlotAction({ slot, action });
    }

    function handleSlotActionSuccess(message) {
        setSlotAction(null);
        setSuccessMessage(message);
        setRefreshKey((value) => value + 1);
    }

    function resetFilters() {
        setStatus('');
        setWeekday('');
        setPage(1);
    }

    return (
        <DashboardLayout>
            <div className="scheduling-page">
                <header className="scheduling-header">
                    <div>
                        <span className="scheduling-eyebrow">
                            CLINIC NETWORK
                        </span>

                        <h1>Doctor Scheduling</h1>

                        <p>
                            Manage doctor working hours,
                            clinic availability and appointment slots.
                        </p>
                    </div>

                    <div className="scheduling-header-actions">
                        <button
                            type="button"
                            className="scheduling-button secondary"
                            onClick={() => setRefreshKey(
                                (value) => value + 1
                            )}
                            disabled={loading}
                        >
                            <RefreshCw size={17} />
                            Refresh
                        </button>

                        <button
                            type="button"
                            className="scheduling-button primary"
                            onClick={() => {
                                setSuccessMessage('');
                                setShowScheduleForm(true);
                            }}
                        >
                            <Plus size={18} />
                            Add schedule
                        </button>
                    </div>
                </header>

                {successMessage && (
                    <div
                        className="scheduling-success"
                        role="status"
                    >
                        <CheckCircle2 size={20} />

                        <span>{successMessage}</span>

                        <button
                            type="button"
                            aria-label="Dismiss notification"
                            onClick={() => setSuccessMessage('')}
                        >
                            <X size={18} />
                        </button>
                    </div>
                )}

                <nav
                    className="scheduling-tabs"
                    aria-label="Scheduling sections"
                >
                    <button
                        type="button"
                        className={`scheduling-tab ${
                            activeTab === 'schedules' ? 'selected' : ''
                        }`}
                        aria-pressed={activeTab === 'schedules'}
                        onClick={() => setActiveTab('schedules')}
                    >
                        <CalendarDays size={19} />
                        Doctor schedules
                    </button>

                    <button
                        type="button"
                        className={`scheduling-tab ${
                            activeTab === 'slots' ? 'selected' : ''
                        }`}
                        aria-pressed={activeTab === 'slots'}
                        onClick={() => setActiveTab('slots')}
                    >
                        <CalendarClock size={19} />
                        Appointment slots
                    </button>
                </nav>

                {activeTab === 'schedules' ? (
                    <>
                <section
                    className="scheduling-stats"
                    aria-label="Schedule statistics"
                >
                    <article className="scheduling-stat">
                        <div className="scheduling-stat-icon teal">
                            <CalendarDays size={24} />
                        </div>

                        <div>
                            <span>Matching schedules</span>
                            <strong>{loading ? '—' : total}</strong>
                            <small>All matching records</small>
                        </div>
                    </article>

                    <article className="scheduling-stat">
                        <div className="scheduling-stat-icon green">
                            <CalendarCheck size={24} />
                        </div>

                        <div>
                            <span>Active schedules</span>
                            <strong>
                                {loading ? '—' : activeCount}
                            </strong>
                            <small>On this page</small>
                        </div>
                    </article>

                    <article className="scheduling-stat">
                        <div className="scheduling-stat-icon amber">
                            <CalendarOff size={24} />
                        </div>

                        <div>
                            <span>Inactive schedules</span>
                            <strong>
                                {loading ? '—' : inactiveCount}
                            </strong>
                            <small>On this page</small>
                        </div>
                    </article>
                </section>

                <section className="scheduling-panel">
                    <div className="scheduling-panel-heading">
                        <div>
                            <h2>Doctor schedules</h2>
                            <p>
                                Weekly working hours across clinics.
                                All times are in IST.
                            </p>
                        </div>

                        <CalendarRange size={24} />
                    </div>

                    <div className="scheduling-filters">
                        <label>
                            Schedule status
                            <select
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
                        </label>

                        <label>
                            Day of week
                            <select
                                value={weekday}
                                onChange={(event) => {
                                    setWeekday(event.target.value);
                                    setPage(1);
                                }}
                            >
                                <option value="">All days</option>

                                {Object.entries(WEEKDAYS).map(
                                    ([value, label]) => (
                                        <option
                                            key={value}
                                            value={value}
                                        >
                                            {label}
                                        </option>
                                    )
                                )}
                            </select>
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
                            <h3>Loading schedules</h3>
                            <p>Retrieving doctor working hours.</p>
                        </div>
                    ) : error ? (
                        <div
                            className="scheduling-state error"
                            role="alert"
                        >
                            <AlertCircle size={32} />
                            <h3>Unable to load schedules</h3>
                            <p>{error}</p>

                            <button
                                type="button"
                                className="scheduling-button secondary"
                                onClick={() => setRefreshKey(
                                    (value) => value + 1
                                )}
                            >
                                Try again
                            </button>
                        </div>
                    ) : schedules.length === 0 ? (
                        <div className="scheduling-state">
                            <CalendarDays size={42} />
                            <h3>No schedules found</h3>
                            <p>
                                {status !== '' || weekday !== ''
                                    ? 'Try changing the selected filters.'
                                    : 'Doctor working hours will appear here once schedules are created.'}
                            </p>

                            {(status !== '' || weekday !== '') && (
                                <button
                                    type="button"
                                    className="scheduling-button secondary"
                                    onClick={resetFilters}
                                >
                                    Clear filters
                                </button>
                            )}
                        </div>
                    ) : (
                        <>
                            <div className="scheduling-table-wrap">
                                <table className="scheduling-table">
                                    <thead>
                                        <tr>
                                            <th scope="col">Doctor</th>
                                            <th scope="col">Clinic</th>
                                            <th scope="col">Working hours</th>
                                            <th scope="col">Validity</th>
                                            <th scope="col">Slots</th>
                                            <th scope="col">Status</th>
                                            <th scope="col">Actions</th>
                                        </tr>
                                    </thead>

                                    <tbody>
                                        {schedules.map((schedule) => (
                                            <tr key={schedule.id}>
                                                <td>
                                                    <strong>
                                                        {schedule.doctor?.name || '—'}
                                                    </strong>

                                                    <small>
                                                        {schedule.doctor?.department}
                                                    </small>
                                                </td>

                                                <td>
                                                    <strong>
                                                        {schedule.clinic?.name || '—'}
                                                    </strong>

                                                    <small>
                                                        {schedule.clinic?.city}
                                                    </small>
                                                </td>

                                                <td>
                                                    <strong>
                                                        {WEEKDAYS[schedule.day_of_week]}
                                                    </strong>

                                                    <span className="scheduling-time">
                                                        <Clock size={14} />
                                                        {formatTime(schedule.start_time)}
                                                        {' – '}
                                                        {formatTime(schedule.end_time)}
                                                    </span>

                                                    <small>
                                                        {schedule.slot_duration} min / slot
                                                    </small>
                                                </td>

                                                <td>
                                                    <span>
                                                        {formatDate(schedule.effective_from)}
                                                    </span>

                                                    <small>
                                                        To {formatDate(schedule.effective_until)}
                                                    </small>
                                                </td>

                                                <td>
                                                    {schedule.appointment_slots_count ?? 0}
                                                </td>

                                                <td>
                                                    <span
                                                        className={`scheduling-status ${
                                                            schedule.is_active
                                                                ? 'active'
                                                                : 'inactive'
                                                        }`}
                                                    >
                                                        {schedule.is_active
                                                            ? 'Active'
                                                            : 'Inactive'}
                                                    </span>
                                                </td>

                                                <td>
                                                    <div className="scheduling-row-actions">
                                                        <button
                                                            type="button"
                                                            className="scheduling-button secondary"
                                                            disabled={!schedule.is_active}
                                                            title={
                                                                schedule.is_active
                                                                    ? 'Generate appointment slots'
                                                                    : 'Inactive schedules cannot generate slots'
                                                            }
                                                            onClick={() => {
                                                                setSuccessMessage('');
                                                                setGenerationSchedule(schedule);
                                                            }}
                                                        >
                                                            <CalendarRange size={15} />
                                                            Generate slots
                                                        </button>

                                                        {schedule.is_active && (
                                                            <button
                                                                type="button"
                                                                className="scheduling-button danger"
                                                                onClick={() => {
                                                                    setSuccessMessage('');
                                                                    setDeactivationSchedule(schedule);
                                                                }}
                                                            >
                                                                <Ban size={15} />
                                                                Deactivate
                                                            </button>
                                                        )}
                                                    </div>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>

                            <footer className="scheduling-pagination">
                                <span>
                                    Page {page} of {lastPage}
                                    {' · '}
                                    {total} matching schedules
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
                    </>
                ) : (
                    <AppointmentSlotsPanel
                        onSlotAction={handleSlotAction}
                        refreshKey={refreshKey}
                    />
                )}
            </div>

            {showScheduleForm && (
                <ScheduleForm
                    onClose={() => setShowScheduleForm(false)}
                    onSuccess={handleScheduleCreated}
                />
            )}
            {generationSchedule && (
                <GenerateSlotsDialog
                    schedule={generationSchedule}
                    onClose={() => setGenerationSchedule(null)}
                    onSuccess={handleSlotsGenerated}
                />
            )}
            {deactivationSchedule && (
                <DeactivateScheduleDialog
                    schedule={deactivationSchedule}
                    onClose={() => setDeactivationSchedule(null)}
                    onSuccess={handleScheduleDeactivated}
                />
            )}
            {slotAction && (
                <SlotActionDialog
                    slot={slotAction.slot}
                    action={slotAction.action}
                    onClose={() => setSlotAction(null)}
                    onSuccess={handleSlotActionSuccess}
                />
            )}
        </DashboardLayout>
    );
}
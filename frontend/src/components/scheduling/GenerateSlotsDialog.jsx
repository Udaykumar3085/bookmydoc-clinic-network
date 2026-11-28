import { formatScheduleTime } from '../../utils/schedulingTime';
import { useEffect, useRef, useState } from 'react';
import {
    CalendarRange,
    CalendarCheck,
    AlertCircle,
    LoaderCircle,
    X,
} from 'lucide-react';

import useAuth from '../../hooks/useAuth';
import schedulingService from '../../services/schedulingService';
import './ScheduleForm.css';

const WEEKDAYS = [
    'Monday',
    'Tuesday',
    'Wednesday',
    'Thursday',
    'Friday',
    'Saturday',
    'Sunday',
];

function getToday() {
    const parts = new Intl.DateTimeFormat('en-CA', {
        timeZone: 'Asia/Kolkata',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
    }).formatToParts(new Date());

    const values = Object.fromEntries(
        parts.map(({ type, value }) => [type, value])
    );

    return `${values.year}-${values.month}-${values.day}`;
}

function addDays(date, days) {
    const value = new Date(`${date}T00:00:00Z`);

    value.setUTCDate(value.getUTCDate() + days);

    return value.toISOString().slice(0, 10);
}

function countEligibleDays(schedule, from, to) {
    if (!from || !to || from > to) return 0;

    const start = new Date(`${from}T00:00:00Z`);
    const end = new Date(`${to}T00:00:00Z`);

    if (
        Number.isNaN(start.getTime()) ||
        Number.isNaN(end.getTime()) ||
        end - start > 30 * 86400000
    ) {
        return 0;
    }

    const effectiveFrom = String(
        schedule.effective_from || ''
    ).slice(0, 10);

    const effectiveUntil = schedule.effective_until
        ? String(schedule.effective_until).slice(0, 10)
        : null;

    let count = 0;

    for (
        let current = new Date(start);
        current <= end;
        current.setUTCDate(current.getUTCDate() + 1)
    ) {
        const date = current.toISOString().slice(0, 10);

        const weekday = current.getUTCDay() || 7;

        if (
            weekday === Number(schedule.day_of_week) &&
            date >= effectiveFrom &&
            (!effectiveUntil || date <= effectiveUntil)
        ) {
            count += 1;
        }
    }

    return count;
}

function toMinutes(value) {
    const [hours, minutes] = String(value)
        .split(':')
        .map(Number);

    return hours * 60 + minutes;
}

export default function GenerateSlotsDialog({
    schedule,
    onClose,
    onSuccess,
}) {
    const { token } = useAuth();

    const dialogRef = useRef(null);
    const submitRef = useRef(false);

    const today = getToday();
    const maximumDate = addDays(today, 90);

    const effectiveFrom = String(
        schedule.effective_from || today
    ).slice(0, 10);

    const effectiveUntil = schedule.effective_until
        ? String(schedule.effective_until).slice(0, 10)
        : maximumDate;

    const firstDate = effectiveFrom > today
        ? effectiveFrom
        : today;

    const lastDate = effectiveUntil < maximumDate
        ? effectiveUntil
        : maximumDate;

    const suggestedEnd = addDays(firstDate, 6);

    const [fromDate, setFromDate] = useState(firstDate);

    const [toDate, setToDate] = useState(
        suggestedEnd < lastDate
            ? suggestedEnd
            : lastDate
    );

    const [saving, setSaving] = useState(false);
    const [error, setError] = useState('');
    const [result, setResult] = useState(null);

    useEffect(() => {
        const dialog = dialogRef.current;

        if (dialog && !dialog.open) {
            dialog.showModal();
        }

        return () => {
            if (dialog?.open) {
                dialog.close();
            }
        };
    }, []);

    const eligibleDays = countEligibleDays(
        schedule,
        fromDate,
        toDate
    );

    const duration = Number(schedule.slot_duration);

    const workingMinutes =
        toMinutes(schedule.end_time) -
        toMinutes(schedule.start_time);

    const slotsPerDay = duration > 0
        ? Math.floor(workingMinutes / duration)
        : 0;

    const estimatedSlots = eligibleDays * slotsPerDay;

    const validRange =
        Boolean(schedule.is_active) &&
        Boolean(fromDate) &&
        Boolean(toDate) &&
        firstDate <= lastDate &&
        fromDate >= firstDate &&
        toDate >= fromDate &&
        toDate <= lastDate &&
        (
            new Date(`${toDate}T00:00:00Z`) -
            new Date(`${fromDate}T00:00:00Z`)
        ) <= 30 * 86400000;

    function closeDialog() {
        if (submitRef.current) return;

        if (result) {
            onSuccess(
                `Slot generation completed: ${result.created ?? 0} new slots created.`
            );

            return;
        }

        onClose();
    }

    async function handleSubmit(event) {
        event.preventDefault();

        if (submitRef.current || result) return;

        setError('');

        if (!validRange) {
            setError(
                'Choose a valid date range of no more than 31 days within the schedule validity period.'
            );

            return;
        }

        if (eligibleDays === 0) {
            setError(
                'The selected date range contains no eligible working days.'
            );

            return;
        }

        submitRef.current = true;
        setSaving(true);

        try {
            const response =
                await schedulingService.generateSlots(
                    token,
                    schedule.id,
                    {
                        from_date: fromDate,
                        to_date: toDate,
                    }
                );

            setResult(response.data ?? response);
        } catch (err) {
            const validationErrors = Object.values(
                err.response?.data?.errors || {}
            ).flat();

            setError(
                validationErrors[0] ||
                err.response?.data?.message ||
                'Unable to generate appointment slots.'
            );
        } finally {
            submitRef.current = false;
            setSaving(false);
        }
    }

    return (
        <dialog
            ref={dialogRef}
            className="schedule-form-dialog"
            aria-labelledby="generate-slots-title"
            onCancel={(event) => {
                event.preventDefault();
                closeDialog();
            }}
        >
            <form
                className="schedule-form"
                onSubmit={handleSubmit}
            >
                <header className="schedule-form-header">
                    <div className="schedule-form-heading">
                        <div className="schedule-form-icon">
                            <CalendarRange size={24} />
                        </div>

                        <div>
                            <h2 id="generate-slots-title">
                                Generate appointment slots
                            </h2>

                            <p>
                                Publish appointment availability.
                            </p>
                        </div>
                    </div>

                    <button
                        type="button"
                        className="schedule-form-close"
                        aria-label="Close slot generation dialog"
                        disabled={saving}
                        onClick={closeDialog}
                    >
                        <X size={22} />
                    </button>
                </header>

                <div className="schedule-form-body">
                    {error && (
                        <div
                            className="schedule-form-error"
                            role="alert"
                        >
                            <AlertCircle size={18} />
                            <p>{error}</p>
                        </div>
                    )}

                    <fieldset disabled={saving || Boolean(result)}>
                        <section className="schedule-form-section">
                            <h3>Selected schedule</h3>

                            <div className="schedule-generation-summary">
                                <strong>
                                    {schedule.doctor?.name || 'Doctor'}
                                </strong>

                                <p>
                                    {schedule.clinic?.name || 'Clinic'}
                                </p>

                                <p>
                                    {WEEKDAYS[
                                        Number(schedule.day_of_week) - 1
                                    ]}
                                    {' | '}
                                    {formatScheduleTime(schedule.start_time)}
                                    {' - '}
                                    {formatScheduleTime(schedule.end_time)}
                                    {' IST'}
                                </p>

                                <p>
                                    {duration} minutes per appointment
                                </p>
                            </div>
                        </section>

                        <section className="schedule-form-section">
                            <h3>Generation date range</h3>

                            <div className="schedule-form-grid">
                                <label>
                                    From date *
                                    <input
                                        type="date"
                                        required
                                        min={firstDate}
                                        max={lastDate}
                                        value={fromDate}
                                        onChange={(event) => {
                                            setFromDate(event.target.value);
                                            setError('');
                                        }}
                                    />
                                </label>

                                <label>
                                    To date *
                                    <input
                                        type="date"
                                        required
                                        min={fromDate || firstDate}
                                        max={lastDate}
                                        value={toDate}
                                        onChange={(event) => {
                                            setToDate(event.target.value);
                                            setError('');
                                        }}
                                    />
                                </label>
                            </div>

                            {firstDate > lastDate && (
                                <p
                                    className="schedule-field-error"
                                    role="alert"
                                >
                                    This schedule has no eligible dates
                                    within the next 90 days.
                                </p>
                            )}

                            <p className="schedule-form-note">
                                Generate slots for up to 31 calendar
                                days per request, within the next
                                90 days and the schedule validity period.
                            </p>

                            <div
                                className={`schedule-form-preview ${
                                    validRange && eligibleDays > 0
                                        ? 'valid'
                                        : 'invalid'
                                }`}
                                aria-live="polite"
                            >
                                <CalendarCheck size={22} />

                                <div>
                                    <strong>
                                        {validRange
                                            ? estimatedSlots
                                            : 0}
                                        {' potential appointment slots'}
                                    </strong>

                                    <p>
                                        {eligibleDays} eligible working
                                        days × {slotsPerDay} slots per day.
                                    </p>
                                </div>
                            </div>

                            <p className="schedule-form-note">
                                Existing, conflicting and past slots
                                are skipped by the server. Existing
                                bookings are preserved.
                            </p>
                        </section>
                    </fieldset>

                    {result && (
                        <section
                            className="schedule-generation-result"
                            role="status"
                        >
                            <h3>
                                <CalendarCheck size={20} />
                                Slot generation completed
                            </h3>

                            <div className="schedule-generation-grid">
                                {[
                                    ['New slots created', result.created],
                                    ['Already existing', result.existing],
                                    ['Conflicts skipped', result.conflicts],
                                    ['Past slots skipped', result.past],
                                ].map(([label, value]) => (
                                    <div key={label}>
                                        <strong>{value ?? 0}</strong>
                                        <span>{label}</span>
                                    </div>
                                ))}
                            </div>
                        </section>
                    )}
                </div>

                <footer className="schedule-form-footer">
                    <button
                        type="button"
                        className="schedule-form-cancel"
                        disabled={saving}
                        onClick={closeDialog}
                    >
                        {result ? 'Done' : 'Cancel'}
                    </button>

                    {!result && (
                        <button
                            type="submit"
                            className="schedule-form-submit"
                            disabled={
                                saving ||
                                !validRange ||
                                eligibleDays === 0
                            }
                        >
                            {saving ? (
                                <LoaderCircle
                                    size={18}
                                    className="schedule-form-spinner"
                                />
                            ) : (
                                <CalendarRange size={18} />
                            )}

                            {saving
                                ? 'Generating...'
                                : 'Generate slots'}
                        </button>
                    )}
                </footer>
            </form>
        </dialog>
    );
}
import { formatScheduleTime } from '../../utils/schedulingTime';
import { useEffect, useRef, useState } from 'react';
import {
    CalendarOff,
    AlertTriangle,
    AlertCircle,
    CheckCircle2,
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

export default function DeactivateScheduleDialog({
    schedule,
    onClose,
    onSuccess,
}) {
    const { token } = useAuth();

    const dialogRef = useRef(null);
    const submitRef = useRef(false);

    const [saving, setSaving] = useState(false);
    const [error, setError] = useState('');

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

    function closeDialog() {
        if (!submitRef.current) {
            onClose();
        }
    }

    async function handleSubmit(event) {
        event.preventDefault();

        if (submitRef.current || !schedule.is_active) {
            return;
        }

        submitRef.current = true;
        setSaving(true);
        setError('');

        let response;

        try {
            response =
                await schedulingService.deactivateSchedule(
                    token,
                    schedule.id
                );
        } catch (err) {
            const validationErrors = Object.values(
                err.response?.data?.errors || {}
            ).flat();

            setError(
                validationErrors[0] ||
                err.response?.data?.message ||
                'Unable to deactivate the schedule.'
            );

            return;
        } finally {
            submitRef.current = false;
            setSaving(false);
        }

        const result = response.data ?? response;

        const blocked = result.blocked_slots;
        const preserved = result.preserved_bookings;

        const message =
            Number.isInteger(blocked) &&
            Number.isInteger(preserved)
                ? `Schedule deactivated. ${blocked} available slots blocked and ${preserved} upcoming bookings preserved.`
                : 'Doctor schedule deactivated successfully.';

        onSuccess(message);
    }

    return (
        <dialog
            ref={dialogRef}
            className="schedule-form-dialog schedule-deactivate-dialog"
            aria-labelledby="deactivate-schedule-title"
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
                        <div className="schedule-deactivate-icon">
                            <CalendarOff size={24} />
                        </div>

                        <div>
                            <h2 id="deactivate-schedule-title">
                                Deactivate schedule?
                            </h2>

                            <p>
                                Confirm changes to doctor availability.
                            </p>
                        </div>
                    </div>

                    <button
                        type="button"
                        className="schedule-form-close"
                        aria-label="Close confirmation dialog"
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
                    </div>

                    <div className="schedule-deactivate-warning">
                        <AlertTriangle size={22} />

                        <div>
                            <strong>
                                Future availability will be blocked.
                            </strong>

                            <p>
                                Patients will no longer be able to
                                access available appointment slots
                                from this schedule.
                            </p>
                        </div>
                    </div>

                    <div className="schedule-deactivate-protection">
                        <CheckCircle2 size={20} />

                        <div>
                            <strong>
                                Existing bookings are protected.
                            </strong>

                            <p>
                                Booked appointments and historical
                                records will not be deleted or cancelled.
                            </p>
                        </div>
                    </div>

                    <p className="schedule-form-note">
                        Schedule reactivation is not currently supported.
                        Review the selected schedule before confirming.
                    </p>
                </div>

                <footer className="schedule-form-footer">
                    <button
                        type="button"
                        className="schedule-form-cancel"
                        disabled={saving}
                        onClick={closeDialog}
                        autoFocus
                    >
                        Cancel
                    </button>

                    <button
                        type="submit"
                        className="schedule-deactivate-submit"
                        disabled={saving || !schedule.is_active}
                    >
                        {saving ? (
                            <LoaderCircle
                                size={18}
                                className="schedule-form-spinner"
                            />
                        ) : (
                            <CalendarOff size={18} />
                        )}

                        {saving
                            ? 'Deactivating...'
                            : 'Deactivate schedule'}
                    </button>
                </footer>
            </form>
        </dialog>
    );
}
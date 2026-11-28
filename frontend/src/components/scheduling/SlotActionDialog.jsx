import { formatAppointmentDateTime } from '../../utils/schedulingTime';
import { useEffect, useRef, useState } from 'react';
import {
    LockKeyhole,
    Unlock,
    AlertTriangle,
    AlertCircle,
    CheckCircle2,
    LoaderCircle,
    X,
} from 'lucide-react';

import useAuth from '../../hooks/useAuth';
import schedulingService from '../../services/schedulingService';
import './ScheduleForm.css';
import './AppointmentSlotsPanel.css';

const formatDateTime = formatAppointmentDateTime;

export default function SlotActionDialog({
    slot,
    action,
    onClose,
    onSuccess,
}) {
    const { token } = useAuth();

    const dialogRef = useRef(null);
    const submitRef = useRef(false);

    const [reason, setReason] = useState('');
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState('');

    const isBlocking = action === 'block';

    const validAction =
        (action === 'block' && slot.status === 'available') ||
        (action === 'unblock' && slot.status === 'blocked');

    const ActionIcon = isBlocking ? LockKeyhole : Unlock;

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

        if (submitRef.current || !validAction) {
            return;
        }

        setError('');

        const trimmedReason = reason.trim();

        if (
            isBlocking &&
            (!trimmedReason || trimmedReason.length > 255)
        ) {
            setError(
                'Enter a blocking reason between 1 and 255 characters.'
            );

            return;
        }

        submitRef.current = true;
        setSaving(true);

        let response;

        try {
            if (isBlocking) {
                response = await schedulingService.blockSlot(
                    token,
                    slot.id,
                    trimmedReason
                );
            } else {
                response = await schedulingService.unblockSlot(
                    token,
                    slot.id
                );
            }
        } catch (err) {
            const validationErrors = Object.values(
                err.response?.data?.errors || {}
            ).flat();

            setError(
                validationErrors[0] ||
                err.response?.data?.message ||
                'Unable to update the appointment slot.'
            );

            return;
        } finally {
            submitRef.current = false;
            setSaving(false);
        }

        onSuccess(
            response.message ||
            (
                isBlocking
                    ? 'Appointment slot blocked successfully.'
                    : 'Appointment slot restored successfully.'
            )
        );
    }

    return (
        <dialog
            ref={dialogRef}
            className="schedule-form-dialog slot-action-dialog"
            aria-labelledby="slot-action-title"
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
                        <div
                            className={
                                isBlocking
                                    ? 'schedule-deactivate-icon'
                                    : 'schedule-form-icon'
                            }
                        >
                            <ActionIcon size={24} />
                        </div>

                        <div>
                            <h2 id="slot-action-title">
                                {isBlocking
                                    ? 'Block appointment slot'
                                    : 'Unblock appointment slot'}
                            </h2>

                            <p>
                                Manage individual appointment availability.
                            </p>
                        </div>
                    </div>

                    <button
                        type="button"
                        className="schedule-form-close"
                        aria-label="Close slot action dialog"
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

                    {!validAction && (
                        <div
                            className="schedule-form-error"
                            role="alert"
                        >
                            <AlertCircle size={18} />

                            <p>
                                This action is not permitted for the
                                selected slot status.
                            </p>
                        </div>
                    )}

                    <div className="schedule-generation-summary">
                        <strong>
                            {slot.doctor?.name || 'Doctor'}
                        </strong>

                        <p>
                            {slot.clinic?.name || 'Clinic'}
                        </p>

                        <p>
                            Start: {formatDateTime(slot.start_at)}
                        </p>

                        <p>
                            End: {formatDateTime(slot.end_at)}
                        </p>

                        <p>Timezone: IST (Asia/Kolkata)</p>
                    </div>

                    {isBlocking ? (
                        <>
                            <label>
                                Reason for blocking *

                                <textarea
                                    required
                                    maxLength={255}
                                    rows={4}
                                    value={reason}
                                    disabled={saving}
                                    placeholder="Enter the reason this appointment slot is unavailable..."
                                    onChange={(event) => {
                                        setReason(event.target.value);
                                        setError('');
                                    }}
                                />

                                <span className="slot-action-character-count">
                                    {reason.length}/255 characters
                                </span>
                            </label>

                            <div className="schedule-deactivate-warning">
                                <AlertTriangle size={22} />

                                <div>
                                    <strong>
                                        This slot will become unavailable.
                                    </strong>

                                    <p>
                                        Patients will not be able to book
                                        this slot while it is blocked.
                                        Booked slots cannot be blocked.
                                    </p>
                                </div>
                            </div>
                        </>
                    ) : (
                        <>
                            <div className="slot-action-existing-reason">
                                <strong>
                                    Current blocked reason
                                </strong>

                                <p>
                                    {slot.blocked_reason ||
                                        'No reason recorded.'}
                                </p>
                            </div>

                            <div className="schedule-deactivate-protection">
                                <CheckCircle2 size={22} />

                                <div>
                                    <strong>
                                        Restore appointment availability.
                                    </strong>

                                    <p>
                                        The slot will become available
                                        after the server verifies the
                                        doctor, clinic, schedule and
                                        appointment time.
                                    </p>
                                </div>
                            </div>
                        </>
                    )}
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
                        className={
                            isBlocking
                                ? 'schedule-deactivate-submit'
                                : 'schedule-form-submit'
                        }
                        disabled={
                            saving ||
                            !validAction ||
                            (isBlocking && !reason.trim())
                        }
                    >
                        {saving ? (
                            <LoaderCircle
                                size={18}
                                className="schedule-form-spinner"
                            />
                        ) : (
                            <ActionIcon size={18} />
                        )}

                        {saving
                            ? 'Updating...'
                            : isBlocking
                                ? 'Confirm block'
                                : 'Confirm unblock'}
                    </button>
                </footer>
            </form>
        </dialog>
    );
}
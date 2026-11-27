import { useEffect, useRef, useState } from 'react';
import { Power, AlertTriangle, LoaderCircle, X } from 'lucide-react';
import useAuth from '../../hooks/useAuth';
import clinicService from '../../services/clinicService';
import './ClinicStatusDialog.css';

export default function ClinicStatusDialog({
    clinic,
    onClose,
    onSuccess,
}) {
    const { token } = useAuth();
    const dialogRef = useRef(null);
    const submittingRef = useRef(false);

    const [saving, setSaving] = useState(false);
    const [error, setError] = useState('');

    const isDeactivating = clinic.is_active;

    useEffect(() => {
        const dialog = dialogRef.current;

        if (dialog && !dialog.open) {
            dialog.showModal();
        }

        return () => {
            if (dialog?.open) dialog.close();
        };
    }, []);

    async function handleConfirm() {
        if (submittingRef.current) return;

        submittingRef.current = true;
        setSaving(true);
        setError('');

        let result;

        try {
            result = isDeactivating
                ? await clinicService.deactivateClinic(token, clinic.id)
                : await clinicService.reactivateClinic(token, clinic.id);
        } catch (err) {
            setError(
                err.response?.data?.message ||
                'Unable to confirm the status change. Refresh the directory before retrying.'
            );

            return;
        } finally {
            submittingRef.current = false;
            setSaving(false);
        }

        onSuccess(
            result.data,
            isDeactivating
                ? 'Clinic deactivated successfully.'
                : 'Clinic reactivated successfully.'
        );
    }

    return (
        <dialog
            ref={dialogRef}
            className="clinic-status-dialog"
            aria-labelledby="clinic-status-title"
            aria-describedby="clinic-status-description"
            onCancel={(event) => {
                event.preventDefault();
                if (!saving) onClose();
            }}
        >
            <div className="clinic-status-dialog-header">
                <div className={
                    isDeactivating
                        ? 'clinic-confirm-icon warning'
                        : 'clinic-confirm-icon positive'
                }>
                    {isDeactivating
                        ? <AlertTriangle size={26} />
                        : <Power size={26} />}
                </div>

                <button
                    type="button"
                    className="clinic-form-close"
                    aria-label="Close confirmation"
                    disabled={saving}
                    onClick={onClose}
                >
                    <X size={20} />
                </button>
            </div>

            <h2 id="clinic-status-title">
                {isDeactivating
                    ? 'Deactivate clinic?'
                    : 'Reactivate clinic?'}
            </h2>

            <p id="clinic-status-description">
                {isDeactivating
                    ? 'This clinic will no longer appear in the public clinic directory. Existing records will be preserved.'
                    : 'This clinic will become visible in the public clinic directory again.'}
            </p>

            <div className="clinic-confirm-details">
                <strong>{clinic.name}</strong>
                <span>{clinic.code}</span>
                <span>{clinic.city}, {clinic.state}</span>
            </div>

            {error && (
                <div className="clinic-form-error" role="alert">
                    {error}
                </div>
            )}

            <div className="clinic-confirm-actions">
                <button
                    type="button"
                    className="btn btn--outline btn--md"
                    disabled={saving}
                    onClick={onClose}
                    autoFocus
                >
                    Cancel
                </button>

                <button
                    type="button"
                    className={
                        isDeactivating
                            ? 'btn btn--danger btn--md'
                            : 'btn btn--primary btn--md'
                    }
                    disabled={saving}
                    onClick={handleConfirm}
                >
                    {saving && (
                        <LoaderCircle
                            size={18}
                            className="clinic-confirm-spinner"
                        />
                    )}

                    {saving
                        ? 'Updating...'
                        : isDeactivating
                            ? 'Deactivate clinic'
                            : 'Reactivate clinic'}
                </button>
            </div>
        </dialog>
    );
}

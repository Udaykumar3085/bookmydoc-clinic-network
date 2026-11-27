import { useEffect, useRef, useState } from 'react';
import {
    ShieldAlert,
    ShieldCheck,
    X,
    LoaderCircle,
} from 'lucide-react';

import useAuth from '../../hooks/useAuth';
import doctorService from '../../services/doctorService';
import './DoctorStatusDialog.css';

export default function DoctorStatusDialog({
    doctor,
    onClose,
    onSuccess,
}) {
    const { token } = useAuth();
    const dialogRef = useRef(null);
    const submittingRef = useRef(false);

    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    const isDeactivating = Boolean(doctor.is_active);
    const action = isDeactivating ? 'Deactivate' : 'Reactivate';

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
        setLoading(true);
        setError('');

        try {
            const response = isDeactivating
                ? await doctorService.deactivateDoctor(
                    token,
                    doctor.id
                )
                : await doctorService.reactivateDoctor(
                    token,
                    doctor.id
                );

            onSuccess(response);
        } catch (err) {
            setError(
                err.response?.data?.message ||
                'Unable to update doctor status. Please try again.'
            );
        } finally {
            submittingRef.current = false;
            setLoading(false);
        }
    }

    return (
        <dialog
            ref={dialogRef}
            className="doctor-status-dialog"
            aria-labelledby="doctor-status-title"
            aria-describedby="doctor-status-description"
            onCancel={(event) => {
                event.preventDefault();
                if (!submittingRef.current) onClose();
            }}
        >
            <div className="doctor-status-dialog-header">
                <div className={
                    isDeactivating
                        ? 'doctor-status-symbol warning'
                        : 'doctor-status-symbol positive'
                }>
                    {isDeactivating
                        ? <ShieldAlert size={28} />
                        : <ShieldCheck size={28} />
                    }
                </div>

                <button
                    type="button"
                    className="doctor-status-close"
                    aria-label="Close confirmation"
                    disabled={loading}
                    onClick={onClose}
                >
                    <X size={21} />
                </button>
            </div>

            <h2 id="doctor-status-title">
                {action} doctor?
            </h2>

            <p id="doctor-status-description">
                Are you sure you want to {action.toLowerCase()}
                {' '}<strong>{doctor.name}</strong>?
            </p>

            <div className="doctor-status-information">
                {isDeactivating ? (
                    <>
                        <strong>What will happen?</strong>
                        <ul>
                            <li>
                                The doctor will be hidden from the public directory.
                            </li>
                            <li>
                                Profile and clinic relationships will be preserved.
                            </li>
                            <li>
                                The profile can be reactivated later.
                            </li>
                        </ul>
                    </>
                ) : (
                    <>
                        <strong>What will happen?</strong>
                        <ul>
                            <li>
                                The doctor profile will become active.
                            </li>
                            <li>
                                Public visibility requires an active clinic assignment.
                            </li>
                            <li>
                                Existing clinic relationships will be preserved.
                            </li>
                        </ul>
                    </>
                )}
            </div>

            {error && (
                <div className="doctor-status-error" role="alert">
                    {error}
                </div>
            )}

            <div className="doctor-status-dialog-footer">
                <button
                    type="button"
                    className="doctor-status-cancel"
                    disabled={loading}
                    onClick={onClose}
                    autoFocus
                >
                    Cancel
                </button>

                <button
                    type="button"
                    className={
                        isDeactivating
                            ? 'doctor-status-confirm danger'
                            : 'doctor-status-confirm positive'
                    }
                    disabled={loading}
                    onClick={handleConfirm}
                >
                    {loading && (
                        <LoaderCircle
                            size={17}
                            className="doctor-spinner"
                        />
                    )}

                    {loading ? 'Updating...' : `${action} doctor`}
                </button>
            </div>
        </dialog>
    );
}
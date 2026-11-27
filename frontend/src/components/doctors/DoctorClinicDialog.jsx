import { useEffect, useRef, useState } from 'react';
import {
    Building2,
    MapPin,
    X,
    Save,
    LoaderCircle,
    AlertCircle,
} from 'lucide-react';

import useAuth from '../../hooks/useAuth';
import clinicService from '../../services/clinicService';
import doctorService from '../../services/doctorService';
import './DoctorClinicDialog.css';

export default function DoctorClinicDialog({
    doctor,
    onClose,
    onSuccess,
}) {
    const { token } = useAuth();
    const dialogRef = useRef(null);
    const submittingRef = useRef(false);

    const [clinics, setClinics] = useState([]);
    const [selectedIds, setSelectedIds] = useState([]);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [loadError, setLoadError] = useState('');
    const [saveError, setSaveError] = useState('');
    const [retryKey, setRetryKey] = useState(0);

    useEffect(() => {
        const dialog = dialogRef.current;

        if (dialog && !dialog.open) {
            dialog.showModal();
        }

        return () => {
            if (dialog?.open) dialog.close();
        };
    }, []);

    useEffect(() => {
        const controller = new AbortController();

        async function loadClinics() {
            setLoading(true);
            setLoadError('');
            setSaveError('');

            try {
                const allClinics = [];
                let page = 1;
                let lastPage = 1;

                do {
                    const response = await clinicService.getAdminClinics(
                        token,
                        {
                            is_active: 1,
                            per_page: 100,
                            page,
                        },
                        controller.signal
                    );

                    allClinics.push(...(response.data ?? []));
                    lastPage = response.last_page ?? 1;
                    page += 1;
                } while (
                    page <= lastPage &&
                    !controller.signal.aborted
                );

                if (controller.signal.aborted) return;

                const availableIds = new Set(
                    allClinics.map((clinic) => Number(clinic.id))
                );

                const assignedIds = (doctor.clinics ?? [])
                    .filter(
                        (clinic) =>
                            clinic.pivot?.is_active &&
                            availableIds.has(Number(clinic.id))
                    )
                    .map((clinic) => Number(clinic.id));

                setClinics(allClinics);
                setSelectedIds(assignedIds);
            } catch (err) {
                if (controller.signal.aborted) return;

                setLoadError(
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
    }, [token, doctor, retryKey]);

    function toggleClinic(id) {
        const clinicId = Number(id);

        setSelectedIds((previous) =>
            previous.includes(clinicId)
                ? previous.filter((value) => value !== clinicId)
                : [...previous, clinicId]
        );

        setSaveError('');
    }

    async function handleSubmit(event) {
        event.preventDefault();

        if (submittingRef.current || loading || loadError) {
            return;
        }

        if (selectedIds.length > 100) {
            setSaveError('A maximum of 100 clinics can be assigned.');
            return;
        }

        submittingRef.current = true;
        setSaving(true);
        setSaveError('');

        try {
            const response = await doctorService.assignClinics(
                token,
                doctor.id,
                selectedIds
            );

            onSuccess(response);
        } catch (err) {
            const validationErrors = err.response?.data?.errors;

            setSaveError(
                validationErrors
                    ? Object.values(validationErrors).flat().join(' ')
                    : err.response?.data?.message ||
                      'Unable to save clinic assignments.'
            );
        } finally {
            submittingRef.current = false;
            setSaving(false);
        }
    }

    return (
        <dialog
            ref={dialogRef}
            className="doctor-clinic-dialog"
            aria-labelledby="doctor-clinic-title"
            onCancel={(event) => {
                event.preventDefault();
                if (!submittingRef.current) onClose();
            }}
        >
            <header className="doctor-clinic-header">
                <div className="doctor-clinic-symbol">
                    <Building2 size={25} />
                </div>

                <div className="doctor-clinic-heading">
                    <h2 id="doctor-clinic-title">
                        Assign clinics
                    </h2>
                    <p>{doctor.name}</p>
                </div>

                <button
                    type="button"
                    className="doctor-clinic-close"
                    aria-label="Close clinic assignments"
                    disabled={saving}
                    onClick={onClose}
                >
                    <X size={22} />
                </button>
            </header>

            <form onSubmit={handleSubmit}>
                <div className="doctor-clinic-body">
                    <p className="doctor-clinic-description">
                        Select the active clinics where this doctor
                        will provide consultations.
                    </p>

                    {loading ? (
                        <div className="doctor-clinic-empty" role="status">
                            <LoaderCircle
                                size={28}
                                className="doctor-spinner"
                            />
                            <p>Loading available clinics...</p>
                        </div>
                    ) : loadError ? (
                        <div className="doctor-clinic-empty" role="alert">
                            <AlertCircle size={28} />
                            <p>{loadError}</p>

                            <button
                                type="button"
                                className="doctor-form-cancel"
                                onClick={() =>
                                    setRetryKey((key) => key + 1)
                                }
                            >
                                Try again
                            </button>
                        </div>
                    ) : (
                        <>
                            <div className="doctor-clinic-selection">
                                <strong>
                                    {selectedIds.length} clinics selected
                                </strong>

                                <button
                                    type="button"
                                    disabled={saving || !selectedIds.length}
                                    onClick={() => setSelectedIds([])}
                                >
                                    Clear selection
                                </button>
                            </div>

                            <fieldset disabled={saving}>
                                <div className="doctor-clinic-list">
                                    {clinics.length === 0 && (
                                        <p>No active clinics are available.</p>
                                    )}

                                    {clinics.map((clinic) => (
                                        <label
                                            key={clinic.id}
                                            className={
                                                selectedIds.includes(Number(clinic.id))
                                                    ? 'doctor-clinic-option selected'
                                                    : 'doctor-clinic-option'
                                            }
                                        >
                                            <input
                                                type="checkbox"
                                                checked={
                                                    selectedIds.includes(Number(clinic.id))
                                                }
                                                onChange={() =>
                                                    toggleClinic(clinic.id)
                                                }
                                            />

                                            <div className="doctor-clinic-option-icon">
                                                <Building2 size={21} />
                                            </div>

                                            <div className="doctor-clinic-details">
                                                <strong>{clinic.name}</strong>
                                                <small>{clinic.code}</small>

                                                <span>
                                                    <MapPin size={13} />
                                                    {clinic.city}, {clinic.state}
                                                </span>
                                            </div>
                                        </label>
                                    ))}
                                </div>
                            </fieldset>

                            <div className="doctor-clinic-note">
                                <strong>Assignment information</strong>
                                <p>
                                    Saving replaces the active clinic assignments.
                                    Unselected assignments are deactivated,
                                    while historical records are preserved.
                                </p>
                            </div>
                        </>
                    )}

                    {saveError && (
                        <div className="doctor-clinic-error" role="alert">
                            {saveError}
                        </div>
                    )}
                </div>

                <footer className="doctor-clinic-footer">
                    <button
                        type="button"
                        className="doctor-form-cancel"
                        disabled={saving}
                        onClick={onClose}
                    >
                        Cancel
                    </button>

                    <button
                        type="submit"
                        className="doctor-form-submit"
                        disabled={loading || saving || Boolean(loadError)}
                    >
                        {saving
                            ? <LoaderCircle size={18} className="doctor-spinner" />
                            : <Save size={18} />
                        }

                        {saving ? 'Saving...' : 'Save assignments'}
                    </button>
                </footer>
            </form>
        </dialog>
    );
}
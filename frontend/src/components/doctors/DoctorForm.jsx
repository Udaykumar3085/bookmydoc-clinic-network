import { useEffect, useRef, useState } from 'react';
import { X, Stethoscope, Save, LoaderCircle } from 'lucide-react';

import useAuth from '../../hooks/useAuth';
import doctorService from '../../services/doctorService';
import './DoctorForm.css';

const fields = [
    { name: 'name', label: 'Full name', placeholder: 'Dr. Full Name', maxLength: 150, required: true },
    { name: 'reg_no', label: 'Registration number', placeholder: 'MED-123456', maxLength: 20, required: true },
    { name: 'department', label: 'Department', placeholder: 'Cardiology', maxLength: 100, required: true },
    { name: 'specialisation', label: 'Specialisation', placeholder: 'Interventional Cardiology', maxLength: 100, required: true },
    { name: 'qualification', label: 'Qualifications', placeholder: 'MBBS, MD', maxLength: 255 },
    { name: 'experience_years', label: 'Experience (years)', type: 'number', min: 0, max: 70, step: 1, required: true },
    { name: 'consultation_fee', label: 'Consultation fee (INR)', type: 'number', min: 0, max: 999999.99, step: 0.01, required: true },
];

export default function DoctorForm({
    doctor = null,
    onClose,
    onSuccess,
}) {
    const { token } = useAuth();
    const dialogRef = useRef(null);
    const submittingRef = useRef(false);
    const isEditing = Boolean(doctor);

    const [form, setForm] = useState({
        name: doctor?.name ?? '',
        reg_no: doctor?.reg_no ?? '',
        department: doctor?.department ?? '',
        specialisation: doctor?.specialisation ?? '',
        qualification: doctor?.qualification ?? '',
        experience_years: doctor?.experience_years ?? 0,
        consultation_fee: doctor?.consultation_fee ?? '',
        bio: doctor?.bio ?? '',
        is_active: doctor?.is_active ?? true,
    });

    const [errors, setErrors] = useState({});
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        const dialog = dialogRef.current;

        if (dialog && !dialog.open) {
            dialog.showModal();
        }

        return () => {
            if (dialog?.open) dialog.close();
        };
    }, []);

    function updateField(name, value) {
        setForm((previous) => ({
            ...previous,
            [name]: value,
        }));

        setErrors((previous) => ({
            ...previous,
            [name]: undefined,
        }));
    }

    async function handleSubmit(event) {
        event.preventDefault();

        if (submittingRef.current) return;

        submittingRef.current = true;
        setLoading(true);
        setErrors({});
        setError('');

        const payload = {
            name: form.name.trim(),
            reg_no: form.reg_no.trim().toUpperCase(),
            department: form.department.trim(),
            specialisation: form.specialisation.trim(),
            qualification: form.qualification.trim() || null,
            experience_years: Number(form.experience_years),
            consultation_fee: Number(form.consultation_fee),
            bio: form.bio.trim() || null,
            is_active: Boolean(form.is_active),
        };

        try {
            const response = isEditing
                ? await doctorService.updateDoctor(
                    token,
                    doctor.id,
                    payload
                )
                : await doctorService.createDoctor(
                    token,
                    payload
                );

            onSuccess(response);
        } catch (err) {
            if (err.response?.status === 422) {
                setErrors(err.response.data.errors ?? {});
                setError('Please correct the highlighted fields.');
            } else {
                setError(
                    err.response?.data?.message ||
                    'Unable to save doctor. Please try again.'
                );
            }
        } finally {
            submittingRef.current = false;
            setLoading(false);
        }
    }

    return (
        <dialog
            ref={dialogRef}
            className="doctor-form-dialog"
            aria-labelledby="doctor-form-title"
            onCancel={(event) => {
                event.preventDefault();
                if (!submittingRef.current) onClose();
            }}
        >
            <div className="doctor-form-header">
                <div className="doctor-form-heading">
                    <div className="doctor-form-icon">
                        <Stethoscope size={24} />
                    </div>

                    <div>
                        <h2 id="doctor-form-title">
                            {isEditing ? 'Edit doctor' : 'Add new doctor'}
                        </h2>

                        <p>
                            {isEditing
                                ? 'Update professional profile details.'
                                : 'Register a medical professional in your network.'}
                        </p>
                    </div>
                </div>

                <button
                    type="button"
                    className="doctor-form-close"
                    aria-label="Close doctor form"
                    disabled={loading}
                    onClick={onClose}
                >
                    <X size={22} />
                </button>
            </div>

            <form onSubmit={handleSubmit}>
                <div className="doctor-form-body">
                    {error && (
                        <div className="doctor-form-error" role="alert">
                            {error}
                        </div>
                    )}

                    <fieldset disabled={loading}>
                        <div className="doctor-form-grid">
                            {fields.map(({ name, label, type, ...attributes }) => (
                                <div className="doctor-form-field" key={name}>
                                    <label htmlFor={`doctor-${name}`}>
                                        {label}
                                        {attributes.required && (
                                            <span className="doctor-required"> *</span>
                                        )}
                                    </label>

                                    <input
                                        {...attributes}
                                        id={`doctor-${name}`}
                                        name={name}
                                        type={type ?? 'text'}
                                        value={form[name]}
                                        aria-invalid={Boolean(errors[name])}
                                        aria-describedby={
                                            errors[name]
                                                ? `doctor-error-${name}`
                                                : undefined
                                        }
                                        onChange={(event) =>
                                            updateField(name, event.target.value)
                                        }
                                    />

                                    {errors[name] && (
                                        <small
                                            id={`doctor-error-${name}`}
                                            className="doctor-field-error"
                                        >
                                            {errors[name][0]}
                                        </small>
                                    )}
                                </div>
                            ))}
                        </div>

                        <div className="doctor-form-field doctor-bio-field">
                            <label htmlFor="doctor-bio">
                                Professional biography
                            </label>

                            <textarea
                                id="doctor-bio"
                                rows={4}
                                maxLength={2000}
                                value={form.bio}
                                placeholder="Describe professional experience and expertise..."
                                aria-invalid={Boolean(errors.bio)}
                                onChange={(event) =>
                                    updateField('bio', event.target.value)
                                }
                            />

                            <small>{form.bio.length}/2000 characters</small>

                            {errors.bio && (
                                <small className="doctor-field-error">
                                    {errors.bio[0]}
                                </small>
                            )}
                        </div>

                        <label className="doctor-active-option">
                            <input
                                type="checkbox"
                                checked={form.is_active}
                                onChange={(event) =>
                                    updateField('is_active', event.target.checked)
                                }
                            />

                            <span>
                                <strong>Active doctor profile</strong>
                                <small>
                                    Eligible for public listing when assigned to an active clinic.
                                </small>
                            </span>
                        </label>

                        {errors.is_active && (
                            <small className="doctor-field-error">
                                {errors.is_active[0]}
                            </small>
                        )}
                    </fieldset>
                </div>

                <div className="doctor-form-footer">
                    <button
                        type="button"
                        className="doctor-form-cancel"
                        disabled={loading}
                        onClick={onClose}
                    >
                        Cancel
                    </button>

                    <button
                        type="submit"
                        className="doctor-form-submit"
                        disabled={loading}
                    >
                        {loading
                            ? <LoaderCircle size={18} className="doctor-spinner" />
                            : <Save size={18} />
                        }

                        {loading
                            ? 'Saving...'
                            : isEditing
                                ? 'Save changes'
                                : 'Create doctor'
                        }
                    </button>
                </div>
            </form>
        </dialog>
    );
}
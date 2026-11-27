import { useEffect, useRef, useState } from 'react';
import { Building2, X, LoaderCircle } from 'lucide-react';
import clinicService from '../../services/clinicService';
import useAuth from '../../hooks/useAuth';

const initialValues = {
    name: '',
    code: '',
    email: '',
    phone: '',
    address: '',
    city: '',
    state: '',
    postal_code: '',
    is_active: true,
};

const fields = [
    { name: 'name', label: 'Clinic name', placeholder: 'Enter clinic name', required: true, maxLength: 150 },
    { name: 'code', label: 'Clinic code', placeholder: 'BMD-BLR-002', required: true, maxLength: 30, pattern: '[A-Za-z0-9-]+' },
    { name: 'email', label: 'Email address', placeholder: 'clinic@example.com', type: 'email', maxLength: 255 },
    { name: 'phone', label: 'Phone number', placeholder: '+919000000003', type: 'tel', required: true, pattern: '\\+?[0-9]{10,15}' },
    { name: 'city', label: 'City', placeholder: 'Bengaluru', required: true, maxLength: 100 },
    { name: 'state', label: 'State', placeholder: 'Karnataka', required: true, maxLength: 100 },
    { name: 'postal_code', label: 'Postal code', placeholder: '560001', required: true, pattern: '[1-9][0-9]{5}', maxLength: 6 },
];

export default function ClinicForm({ clinic = null, onClose, onSuccess }) {
    const { token } = useAuth();
    const dialogRef = useRef(null);
    const submittingRef = useRef(false);

    const [values, setValues] = useState(() => ({
        ...initialValues,
        ...(clinic || {}),
    }));

    const [errors, setErrors] = useState({});
    const [error, setError] = useState('');
    const [saving, setSaving] = useState(false);

    const isEditing = Boolean(clinic);

    useEffect(() => {
        const dialog = dialogRef.current;

        if (dialog && !dialog.open) {
            dialog.showModal();
        }

        return () => {
            if (dialog?.open) dialog.close();
        };
    }, []);

    function handleChange(event) {
        const { name, value, checked, type } = event.target;

        setValues((previous) => ({
            ...previous,
            [name]: type === 'checkbox' ? checked : value,
        }));

        setErrors((previous) => ({
            ...previous,
            [name]: undefined,
        }));

        setError('');
    }

    async function handleSubmit(event) {
        event.preventDefault();

        if (submittingRef.current) return;

        submittingRef.current = true;
        setSaving(true);
        setErrors({});
        setError('');

        const payload = {
            name: values.name.trim(),
            code: values.code.trim().toUpperCase(),
            email: values.email?.trim() || null,
            phone: values.phone.trim(),
            address: values.address.trim(),
            city: values.city.trim(),
            state: values.state.trim(),
            postal_code: values.postal_code.trim(),
            is_active: Boolean(values.is_active),
        };

        let result;

        try {
            result = isEditing
                ? await clinicService.updateClinic(token, clinic.id, payload)
                : await clinicService.createClinic(token, payload);
        } catch (err) {
            if (err.response?.status === 422) {
                setErrors(err.response.data.errors || {});
                setError('Please correct the highlighted fields.');
            } else {
                setError(
                    err.response?.data?.message ||
                    'Unable to save the clinic. Check the directory before retrying.'
                );
            }

            return;
        } finally {
            submittingRef.current = false;
            setSaving(false);
        }

        onSuccess(result.data, result.message);
    }

    return (
        <dialog
            ref={dialogRef}
            className="clinic-form-dialog"
            aria-labelledby="clinic-form-title"
            onCancel={(event) => {
                event.preventDefault();
                if (!saving) onClose();
            }}
        >
            <form onSubmit={handleSubmit}>
                <div className="clinic-form-header">
                    <div className="clinic-form-heading">
                        <div className="clinic-form-icon">
                            <Building2 size={24} />
                        </div>

                        <div>
                            <h2 id="clinic-form-title">
                                {isEditing ? 'Edit clinic' : 'Add new clinic'}
                            </h2>

                            <p>
                                {isEditing
                                    ? 'Update clinic information.'
                                    : 'Register a new healthcare location.'}
                            </p>
                        </div>
                    </div>

                    <button
                        type="button"
                        className="clinic-form-close"
                        aria-label="Close form"
                        onClick={onClose}
                        disabled={saving}
                    >
                        <X size={22} />
                    </button>
                </div>

                <div className="clinic-form-body">
                    {error && (
                        <div className="clinic-form-error" role="alert">
                            {error}
                        </div>
                    )}

                    <div className="clinic-form-grid">
                        {fields.map((field) => (
                            <div
                                className="clinic-form-field"
                                key={field.name}
                            >
                                <label htmlFor={`clinic-${field.name}`}>
                                    {field.label}
                                    {field.required && <span> *</span>}
                                </label>

                                <input
                                    id={`clinic-${field.name}`}
                                    name={field.name}
                                    type={field.type || 'text'}
                                    value={values[field.name] ?? ''}
                                    placeholder={field.placeholder}
                                    required={field.required}
                                    maxLength={field.maxLength}
                                    pattern={field.pattern}
                                    onChange={handleChange}
                                    disabled={saving}
                                    aria-invalid={Boolean(errors[field.name])}
                                    aria-describedby={
                                        errors[field.name]
                                            ? `clinic-error-${field.name}`
                                            : undefined
                                    }
                                />

                                {errors[field.name] && (
                                    <small
                                        id={`clinic-error-${field.name}`}
                                        className="clinic-field-error"
                                    >
                                        {errors[field.name][0]}
                                    </small>
                                )}
                            </div>
                        ))}

                        <div className="clinic-form-field clinic-form-status">
                            <label>Clinic status</label>

                            <label className="clinic-checkbox">
                                <input
                                    type="checkbox"
                                    name="is_active"
                                    checked={values.is_active}
                                    onChange={handleChange}
                                    disabled={saving}
                                />
                                Active clinic
                            </label>
                        </div>

                        <div className="clinic-form-field clinic-form-full">
                            <label htmlFor="clinic-address">
                                Clinic address <span>*</span>
                            </label>

                            <textarea
                                id="clinic-address"
                                name="address"
                                value={values.address}
                                onChange={handleChange}
                                placeholder="Enter complete clinic address"
                                rows={3}
                                maxLength={500}
                                required
                                disabled={saving}
                                aria-invalid={Boolean(errors.address)}
                                aria-describedby={
                                    errors.address
                                        ? 'clinic-error-address'
                                        : undefined
                                }
                            />

                            {errors.address && (
                                <small
                                    id="clinic-error-address"
                                    className="clinic-field-error"
                                >
                                    {errors.address[0]}
                                </small>
                            )}
                        </div>
                    </div>
                </div>

                <div className="clinic-form-footer">
                    <button
                        type="button"
                        className="btn btn--outline btn--md"
                        onClick={onClose}
                        disabled={saving}
                    >
                        Cancel
                    </button>

                    <button
                        type="submit"
                        className="btn btn--primary btn--md"
                        disabled={saving}
                    >
                        {saving && <LoaderCircle size={18} />}

                        {saving
                            ? 'Saving...'
                            : isEditing
                                ? 'Save changes'
                                : 'Create clinic'}
                    </button>
                </div>
            </form>
        </dialog>
    );
}

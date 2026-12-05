import { useState } from 'react';
import { Save, UserRound, LoaderCircle } from 'lucide-react';
import './PatientProfileForm.css';

const BLOOD_GROUPS = [
    'A+', 'A-', 'B+', 'B-',
    'AB+', 'AB-', 'O+', 'O-',
];

const GENDERS = [
    { value: 'M', label: 'Male' },
    { value: 'F', label: 'Female' },
    { value: 'Other', label: 'Other' },
];

function getToday() {
    const now = new Date();

    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');

    return `${year}-${month}-${day}`;
}

function initialValues(profile, accountName) {
    return {
        full_name: profile?.full_name ?? accountName ?? '',
        dob: profile?.dob ?? '',
        gender: profile?.gender ?? '',
        phone: profile?.phone ?? '',
        blood_group: profile?.blood_group ?? '',
        address: profile?.address ?? '',
    };
}

function validate(values) {
    const errors = {};

    if (!values.full_name.trim()) {
        errors.full_name = 'Please enter your full name.';
    } else if (values.full_name.trim().length > 150) {
        errors.full_name = 'Full name cannot exceed 150 characters.';
    }

    if (!values.dob) {
        errors.dob = 'Please select your date of birth.';
    } else if (values.dob > getToday()) {
        errors.dob = 'Date of birth cannot be in the future.';
    }

    if (!GENDERS.some((item) => item.value === values.gender)) {
        errors.gender = 'Please select your gender.';
    }

    if (!/^[0-9]{10,15}$/.test(values.phone.trim())) {
        errors.phone = 'Phone number must contain 10 to 15 digits.';
    }

    if (
        values.blood_group &&
        !BLOOD_GROUPS.includes(values.blood_group)
    ) {
        errors.blood_group = 'Please select a valid blood group.';
    }

    if (values.address.trim().length > 1000) {
        errors.address = 'Address cannot exceed 1000 characters.';
    }

    return errors;
}

export default function PatientProfileForm({
    profile = null,
    accountName = '',
    onSubmit,
    onCancel,
    saving = false,
    serverErrors = {},
}) {
    const [values, setValues] = useState(() =>
        initialValues(profile, accountName)
    );

    const [errors, setErrors] = useState({});
    const [editedFields, setEditedFields] = useState({});

    const isEditing = Boolean(profile);

    function getError(field) {
        if (errors[field]) {
            return errors[field];
        }

        if (editedFields[field]) {
            return '';
        }

        const serverError = serverErrors[field];

        return Array.isArray(serverError)
            ? serverError[0]
            : serverError || '';
    }

    function handleChange(event) {
        const { name, value } = event.target;

        setValues((previous) => ({
            ...previous,
            [name]: value,
        }));

        setErrors((previous) => ({
            ...previous,
            [name]: '',
        }));

        setEditedFields((previous) => ({
            ...previous,
            [name]: true,
        }));
    }

    async function handleSubmit(event) {
        event.preventDefault();

        if (saving) return;

        const validationErrors = validate(values);

        setErrors(validationErrors);
        setEditedFields({});

        if (Object.keys(validationErrors).length > 0) {
            return;
        }

        const payload = {
            full_name: values.full_name.trim(),
            dob: values.dob,
            gender: values.gender,
            phone: values.phone.trim(),
            blood_group: values.blood_group || null,
            address: values.address.trim() || null,
        };

        await onSubmit(payload);
    }

    function fieldError(field) {
        const message = getError(field);

        return message ? (
            <span
                id={`${field}-error`}
                className="patient-form__error"
                role="alert"
            >
                {message}
            </span>
        ) : null;
    }

    function accessibilityProps(field) {
        return {
            'aria-invalid': Boolean(getError(field)),
            'aria-describedby': getError(field)
                ? `${field}-error`
                : undefined,
        };
    }

    return (
        <form
            className="patient-form"
            onSubmit={handleSubmit}
            noValidate
        >
            <div className="patient-form__heading">
                <div className="patient-form__icon">
                    <UserRound size={24} aria-hidden="true" />
                </div>

                <div>
                    <h2>
                        {isEditing
                            ? 'Edit personal information'
                            : 'Complete your patient profile'}
                    </h2>

                    <p>
                        Enter accurate information for your
                        healthcare records.
                    </p>
                </div>
            </div>

            <fieldset
                className="patient-form__fieldset"
                disabled={saving}
            >
                <div className="patient-form__grid">

                    <div className="patient-form__field patient-form__field--full">
                        <label htmlFor="patient-full-name">
                            Full name <span>*</span>
                        </label>

                        <input
                            id="patient-full-name"
                            name="full_name"
                            type="text"
                            value={values.full_name}
                            onChange={handleChange}
                            maxLength={150}
                            autoComplete="name"
                            placeholder="Enter your full name"
                            required
                            {...accessibilityProps('full_name')}
                        />

                        {fieldError('full_name')}
                    </div>

                    <div className="patient-form__field">
                        <label htmlFor="patient-dob">
                            Date of birth <span>*</span>
                        </label>

                        <input
                            id="patient-dob"
                            name="dob"
                            type="date"
                            value={values.dob}
                            onChange={handleChange}
                            max={getToday()}
                            autoComplete="bday"
                            required
                            {...accessibilityProps('dob')}
                        />

                        {fieldError('dob')}
                    </div>

                    <div className="patient-form__field">
                        <label htmlFor="patient-gender">
                            Gender <span>*</span>
                        </label>

                        <select
                            id="patient-gender"
                            name="gender"
                            value={values.gender}
                            onChange={handleChange}
                            required
                            {...accessibilityProps('gender')}
                        >
                            <option value="">Select gender</option>

                            {GENDERS.map(({ value, label }) => (
                                <option key={value} value={value}>
                                    {label}
                                </option>
                            ))}
                        </select>

                        {fieldError('gender')}
                    </div>

                    <div className="patient-form__field">
                        <label htmlFor="patient-phone">
                            Phone number <span>*</span>
                        </label>

                        <input
                            id="patient-phone"
                            name="phone"
                            type="tel"
                            inputMode="numeric"
                            value={values.phone}
                            onChange={handleChange}
                            maxLength={15}
                            autoComplete="tel"
                            placeholder="Enter phone number"
                            required
                            {...accessibilityProps('phone')}
                        />

                        {fieldError('phone')}
                    </div>

                    <div className="patient-form__field">
                        <label htmlFor="patient-blood-group">
                            Blood group
                        </label>

                        <select
                            id="patient-blood-group"
                            name="blood_group"
                            value={values.blood_group}
                            onChange={handleChange}
                            {...accessibilityProps('blood_group')}
                        >
                            <option value="">Not specified</option>

                            {BLOOD_GROUPS.map((group) => (
                                <option key={group} value={group}>
                                    {group}
                                </option>
                            ))}
                        </select>

                        {fieldError('blood_group')}
                    </div>

                    <div className="patient-form__field patient-form__field--full">
                        <label htmlFor="patient-address">
                            Address
                        </label>

                        <textarea
                            id="patient-address"
                            name="address"
                            value={values.address}
                            onChange={handleChange}
                            rows={4}
                            maxLength={1000}
                            autoComplete="street-address"
                            placeholder="Enter your residential address"
                            {...accessibilityProps('address')}
                        />

                        <small className="patient-form__counter">
                            {values.address.length}/1000 characters
                        </small>

                        {fieldError('address')}
                    </div>
                </div>
            </fieldset>

            <div className="patient-form__notice">
                {isEditing
                    ? 'Your UHID and account ownership will remain unchanged.'
                    : 'Your unique patient identifier (UHID) will be generated automatically.'}
            </div>

            <div className="patient-form__actions">
                {onCancel && (
                    <button
                        type="button"
                        className="btn btn--outline btn--md"
                        onClick={onCancel}
                        disabled={saving}
                    >
                        Cancel
                    </button>
                )}

                <button
                    type="submit"
                    className="btn btn--primary btn--md"
                    disabled={saving}
                >
                    {saving ? (
                        <LoaderCircle
                            size={18}
                            className="patient-form__spinner"
                            aria-hidden="true"
                        />
                    ) : (
                        <Save size={18} aria-hidden="true" />
                    )}

                    {saving
                        ? 'Saving...'
                        : isEditing
                            ? 'Save changes'
                            : 'Create patient profile'}
                </button>
            </div>
        </form>
    );
}

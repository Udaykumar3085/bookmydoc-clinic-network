import ScheduleTimePicker from './ScheduleTimePicker';
import AppointmentDurationPicker from './AppointmentDurationPicker';

import { useEffect, useRef, useState } from 'react';
import {
    CalendarPlus,
    CalendarCheck,
    X,
    AlertCircle,
    LoaderCircle,
} from 'lucide-react';

import useAuth from '../../hooks/useAuth';
import doctorService from '../../services/doctorService';
import schedulingService from '../../services/schedulingService';
import './ScheduleForm.css';

const DAYS = [
    'Monday',
    'Tuesday',
    'Wednesday',
    'Thursday',
    'Friday',
    'Saturday',
    'Sunday',
];

const getToday = () =>
    new Intl.DateTimeFormat('en-CA', {
        timeZone: 'Asia/Kolkata',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
    }).format(new Date());

const toMinutes = (time) => {
    if (!time) return 0;

    const [hours, minutes] = time.split(':').map(Number);

    return hours * 60 + minutes;
};

export default function ScheduleForm({
    onClose,
    onSuccess,
}) {
    const { token } = useAuth();

    const dialogRef = useRef(null);
    const submitRef = useRef(false);

    const [doctors, setDoctors] = useState([]);
    const [loading, setLoading] = useState(true);
    const [loadError, setLoadError] = useState('');
    const [retryKey, setRetryKey] = useState(0);
    const [saving, setSaving] = useState(false);
    const [errors, setErrors] = useState({});
    const [submitError, setSubmitError] = useState('');

    const [form, setForm] = useState({
        doctor_id: '',
        clinic_id: '',
        day_of_week: '1',
        start_time: '09:00',
        end_time: '12:00',
        slot_duration: '30',
        effective_from: getToday(),
        effective_until: '',
    });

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

    useEffect(() => {
        const controller = new AbortController();

        async function loadDoctors() {
            setLoading(true);
            setLoadError('');

            try {
                let page = 1;
                let lastPage = 1;
                const records = [];

                do {
                    const response =
                        await doctorService.getAdminDoctors(
                            token,
                            {
                                is_active: 1,
                                per_page: 100,
                                page,
                            },
                            controller.signal
                        );

                    records.push(...(response.data || []));

                    lastPage = response.last_page || 1;
                    page += 1;
                } while (
                    page <= lastPage &&
                    !controller.signal.aborted
                );

                if (!controller.signal.aborted) {
                    setDoctors(records);
                }
            } catch (error) {
                if (controller.signal.aborted) return;

                setDoctors([]);

                setLoadError(
                    error.response?.data?.message ||
                    'Unable to load active doctors.'
                );
            } finally {
                if (!controller.signal.aborted) {
                    setLoading(false);
                }
            }
        }

        if (token) loadDoctors();

        return () => controller.abort();
    }, [token, retryKey]);

    const selectedDoctor = doctors.find(
        (doctor) => String(doctor.id) === form.doctor_id
    );

    const clinics = (selectedDoctor?.clinics || []).filter(
        (clinic) =>
            Number(clinic.is_active) === 1 &&
            Number(clinic.pivot?.is_active) === 1
    );

    const workingMinutes =
        toMinutes(form.end_time) -
        toMinutes(form.start_time);

    const duration = Number(form.slot_duration);

    const validDuration =
        duration >= 5 &&
        duration <= 120 &&
        workingMinutes >= duration &&
        workingMinutes % duration === 0;

    const slotCount = validDuration
        ? workingMinutes / duration
        : 0;

    function updateField(name, value) {
        setForm((previous) => ({
            ...previous,
            [name]: value,
            ...(name === 'doctor_id'
                ? { clinic_id: '' }
                : {}),
        }));

        setErrors((previous) => ({
            ...previous,
            [name]: undefined,
            ...(name === 'doctor_id'
                ? { clinic_id: undefined }
                : {}),
        }));

        setSubmitError('');
    }

    function fieldError(name) {
        const message = errors[name];

        if (!message) return null;

        return (
            <span className="schedule-field-error" role="alert">
                {Array.isArray(message) ? message[0] : message}
            </span>
        );
    }

    function closeDialog() {
        if (!submitRef.current) {
            onClose();
        }
    }

    async function handleSubmit(event) {
        event.preventDefault();

        if (submitRef.current) return;

        const validation = {};

        if (!selectedDoctor) {
            validation.doctor_id = 'Please select an active doctor.';
        }

        if (!clinics.some(
            (clinic) => String(clinic.id) === form.clinic_id
        )) {
            validation.clinic_id =
                'Please select an assigned active clinic.';
        }

        if (workingMinutes <= 0) {
            validation.end_time =
                'End time must be later than start time.';
        }

        if (!validDuration) {
            validation.slot_duration =
                'Working hours must divide evenly into the selected slot duration.';
        }

        if (!form.effective_from) {
            validation.effective_from =
                'Please select a start date.';
        }

        if (
            form.effective_until &&
            form.effective_until < form.effective_from
        ) {
            validation.effective_until =
                'End date cannot be before the start date.';
        }

        setErrors(validation);
        setSubmitError('');

        if (Object.keys(validation).length > 0) return;

        submitRef.current = true;
        setSaving(true);

        let response;

        try {
            response = await schedulingService.createSchedule(
                token,
                {
                    doctor_id: Number(form.doctor_id),
                    clinic_id: Number(form.clinic_id),
                    day_of_week: Number(form.day_of_week),
                    start_time: form.start_time,
                    end_time: form.end_time,
                    slot_duration: duration,
                    effective_from: form.effective_from,
                    effective_until: form.effective_until || null,
                }
            );
        } catch (error) {
            if (error.response?.status === 422) {
                setErrors(error.response.data?.errors || {});
            }

            setSubmitError(
                error.response?.data?.message ||
                'Unable to create the doctor schedule.'
            );

            return;
        } finally {
            submitRef.current = false;
            setSaving(false);
        }

        onSuccess(
            response.message || 'Doctor schedule created successfully.'
        );
    }

    return (
        <dialog
            ref={dialogRef}
            className="schedule-form-dialog"
            aria-labelledby="schedule-form-title"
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
                            <CalendarPlus size={24} />
                        </div>

                        <div>
                            <h2 id="schedule-form-title">
                                Add doctor schedule
                            </h2>

                            <p>
                                Configure weekly working hours.
                            </p>
                        </div>
                    </div>

                    <button
                        type="button"
                        className="schedule-form-close"
                        aria-label="Close schedule form"
                        onClick={closeDialog}
                        disabled={saving}
                    >
                        <X size={22} />
                    </button>
                </header>

                <div className="schedule-form-body">
                    {loadError && (
                        <div className="schedule-form-error" role="alert">
                            <AlertCircle size={18} />
                            <div>
                                <p>{loadError}</p>
                                <button
                                    type="button"
                                    onClick={() => setRetryKey(
                                        (value) => value + 1
                                    )}
                                >
                                    Try again
                                </button>
                            </div>
                        </div>
                    )}

                    {submitError && (
                        <div className="schedule-form-error" role="alert">
                            <AlertCircle size={18} />
                            <p>{submitError}</p>
                        </div>
                    )}

                    <fieldset disabled={saving}>
                        <section className="schedule-form-section">
                            <h3>Doctor and clinic</h3>

                            <div className="schedule-form-grid">
                                <label>
                                    Doctor *
                                    <select
                                        required
                                        value={form.doctor_id}
                                        disabled={loading || Boolean(loadError)}
                                        onChange={(event) => updateField(
                                            'doctor_id',
                                            event.target.value
                                        )}
                                    >
                                        <option value="">
                                            {loading
                                                ? 'Loading doctors...'
                                                : 'Select doctor'}
                                        </option>

                                        {doctors.map((doctor) => (
                                            <option
                                                key={doctor.id}
                                                value={doctor.id}
                                            >
                                                {doctor.name}
                                                {' - '}
                                                {doctor.department}
                                            </option>
                                        ))}
                                    </select>

                                    {fieldError('doctor_id')}
                                </label>

                                <label>
                                    Assigned clinic *
                                    <select
                                        required
                                        value={form.clinic_id}
                                        disabled={
                                            !selectedDoctor ||
                                            clinics.length === 0
                                        }
                                        onChange={(event) => updateField(
                                            'clinic_id',
                                            event.target.value
                                        )}
                                    >
                                        <option value="">
                                            Select clinic
                                        </option>

                                        {clinics.map((clinic) => (
                                            <option
                                                key={clinic.id}
                                                value={clinic.id}
                                            >
                                                {clinic.name}
                                            </option>
                                        ))}
                                    </select>

                                    {fieldError('clinic_id')}
                                </label>
                            </div>

                            {!loading &&
                                !loadError &&
                                doctors.length === 0 && (
                                    <p className="schedule-form-note">
                                        No active doctors are available.
                                        Create or activate a doctor first.
                                    </p>
                                )}

                            {selectedDoctor &&
                                clinics.length === 0 && (
                                    <p className="schedule-form-note">
                                        This doctor has no active clinic
                                        assignments. Assign a clinic first.
                                    </p>
                                )}
                        </section>

                        <section className="schedule-form-section">
                            <h3>Working hours</h3>

                            <label>
                                Day of week *
                                <select
                                    required
                                    value={form.day_of_week}
                                    onChange={(event) => updateField(
                                        'day_of_week',
                                        event.target.value
                                    )}
                                >
                                    {DAYS.map((day, index) => (
                                        <option
                                            key={day}
                                            value={index + 1}
                                        >
                                            {day}
                                        </option>
                                    ))}
                                </select>

                                {fieldError('day_of_week')}
                            </label>

                            <div className="schedule-form-grid">
                                <div className="schedule-picker-field">
                                    Start time *
                                    <ScheduleTimePicker
                                        label="Start time"
                                        value={form.start_time}
                                        onChange={(value) =>
                                            updateField('start_time', value)
                                        }
                                    />

                                    {fieldError('start_time')}
                                </div>

                                <div className="schedule-picker-field">
                                    End time *
                                    <ScheduleTimePicker
                                        label="End time"
                                        value={form.end_time}
                                        onChange={(value) =>
                                            updateField('end_time', value)
                                        }
                                    />

                                    {fieldError('end_time')}
                                </div>
                            </div>

                            <div className="schedule-picker-field">
                                Appointment duration (minutes) *
                                <AppointmentDurationPicker
                                    value={form.slot_duration}
                                    onChange={(value) =>
                                        updateField('slot_duration', value)
                                    }
                                />

                                {fieldError('slot_duration')}
                            </div>

                            <div
                                className={`schedule-form-preview ${
                                    validDuration ? 'valid' : 'invalid'
                                }`}
                                aria-live="polite"
                            >
                                {validDuration ? (
                                    <CalendarCheck size={22} />
                                ) : (
                                    <AlertCircle size={22} />
                                )}

                                <div>
                                    <strong>
                                        {validDuration
                                            ? `${slotCount} appointment slots per working day`
                                            : (
                                                workingMinutes <= 0
                                                    ? 'End time must be after start time'
                                                    : !Number.isInteger(duration) ||
                                                      duration < 5 ||
                                                      duration > 120
                                                        ? 'Invalid appointment duration'
                                                        : 'Appointment duration does not divide evenly'
                                            )}
                                    </strong>

                                    <p>
                                        {validDuration
                                            ? `${workingMinutes} working minutes / ${duration} minutes per slot`
                                            : (
                                                workingMinutes <= 0
                                                    ? 'Select an end time later than the start time.'
                                                    : !Number.isInteger(duration) ||
                                                      duration < 5 ||
                                                      duration > 120
                                                        ? 'Enter a whole number between 5 and 120 minutes.'
                                                        : `${workingMinutes} working minutes cannot be divided evenly into ${duration}-minute appointments. Adjust the working hours or duration.`
                                            )}
                                    </p>
                                </div>
                            </div>

                            <p className="schedule-form-note">
                                All working hours use Indian Standard Time
                                (Asia/Kolkata).
                            </p>
                        </section>

                        <section className="schedule-form-section">
                            <h3>Schedule validity</h3>

                            <div className="schedule-form-grid">
                                <label>
                                    Effective from *
                                    <input
                                        type="date"
                                        required
                                        value={form.effective_from}
                                        onChange={(event) => updateField(
                                            'effective_from',
                                            event.target.value
                                        )}
                                    />

                                    {fieldError('effective_from')}
                                </label>

                                <label>
                                    Effective until
                                    <input
                                        type="date"
                                        min={form.effective_from}
                                        value={form.effective_until}
                                        onChange={(event) => updateField(
                                            'effective_until',
                                            event.target.value
                                        )}
                                    />

                                    {fieldError('effective_until')}
                                </label>
                            </div>

                            <p className="schedule-form-note">
                                Leave the end date empty for an ongoing
                                weekly schedule. Appointment slots are
                                generated separately after creation.
                            </p>
                        </section>
                    </fieldset>
                </div>

                <footer className="schedule-form-footer">
                    <button
                        type="button"
                        className="schedule-form-cancel"
                        disabled={saving}
                        onClick={closeDialog}
                    >
                        Cancel
                    </button>

                    <button
                        type="submit"
                        className="schedule-form-submit"
                        disabled={
                            saving ||
                            loading ||
                            Boolean(loadError) ||
                            !selectedDoctor ||
                            clinics.length === 0 ||
                            !validDuration
                        }
                    >
                        {saving ? (
                            <LoaderCircle
                                size={18}
                                className="schedule-form-spinner"
                            />
                        ) : (
                            <CalendarPlus size={18} />
                        )}

                        {saving ? 'Creating...' : 'Create schedule'}
                    </button>
                </footer>
            </form>
        </dialog>
    );
}
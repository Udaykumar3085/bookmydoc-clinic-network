import { createElement, useEffect, useState } from 'react';
import {
    UserRound,
    ShieldCheck,
    Fingerprint,
    CalendarDays,
    Phone,
    Droplets,
    MapPin,
    Pencil,
    LoaderCircle,
    AlertCircle,
    CheckCircle,
    RefreshCw,
    Mail,
} from 'lucide-react';

import DashboardLayout from '../../layouts/DashboardLayout';
import PatientProfileForm from '../../components/patients/PatientProfileForm';
import patientProfileService from '../../services/patientProfileService';
import useAuth from '../../hooks/useAuth';
import './PatientProfilePage.css';

const GENDER_LABELS = {
    M: 'Male',
    F: 'Female',
    Other: 'Other',
};

function formatDate(value) {
    if (!value) return 'Not specified';

    const date = new Date(
        /^\d{4}-\d{2}-\d{2}$/.test(value)
            ? `${value}T00:00:00`
            : value
    );

    if (Number.isNaN(date.getTime())) {
        return 'Not specified';
    }

    return new Intl.DateTimeFormat('en-IN', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
    }).format(date);
}

function getErrorMessage(error) {
    const status = error.response?.status;

    if (status === 401) {
        return 'Your session has expired. Please sign out and sign in again.';
    }

    if (status === 403) {
        return 'You do not have permission to access this patient profile.';
    }

    if (status === 429) {
        return 'Too many requests. Please wait a moment and try again.';
    }

    if (status === 422) {
        return error.response?.data?.errors?.profile?.[0]
            || 'Please review the information entered below.';
    }

    if (!error.response) {
        return 'Unable to connect to the server. Please check your connection.';
    }

    return 'Something went wrong. Please try again.';
}

function ProfileDetail({ icon, label, value }) {
    const Icon = icon;
    return (
        <div className="patient-profile__detail">
            <div className="patient-profile__detail-icon">
                {createElement(Icon, { size: 20, 'aria-hidden': true })}
            </div>

            <div>
                <span>{label}</span>
                <strong>{value || 'Not specified'}</strong>
            </div>
        </div>
    );
}

export default function PatientProfilePage() {
    const { user, token } = useAuth();

    const [profile, setProfile] = useState(null);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [editing, setEditing] = useState(false);
    const [loadError, setLoadError] = useState('');
    const [saveError, setSaveError] = useState('');
    const [success, setSuccess] = useState('');
    const [serverErrors, setServerErrors] = useState({});
    const [reloadKey, setReloadKey] = useState(0);

    useEffect(() => {
        const controller = new AbortController();

        async function loadProfile() {
            setLoading(true);
            setLoadError('');

            try {
                const data = await patientProfileService.getProfile(
                    token,
                    controller.signal
                );

                if (!controller.signal.aborted) {
                    setProfile(data);
                    setEditing(false);
                }
            } catch (error) {
                if (!controller.signal.aborted) {
                    setLoadError(getErrorMessage(error));
                }
            } finally {
                if (!controller.signal.aborted) {
                    setLoading(false);
                }
            }
        }

        loadProfile();

        return () => controller.abort();
    }, [token, reloadKey]);

    async function handleSave(payload) {
        if (saving) return;

        setSaving(true);
        setSaveError('');
        setSuccess('');
        setServerErrors({});

        const isUpdate = Boolean(profile);

        try {
            const result = isUpdate
                ? await patientProfileService.updateProfile(
                    token,
                    payload
                )
                : await patientProfileService.createProfile(
                    token,
                    payload
                );

            setProfile(result);
            setEditing(false);

            setSuccess(
                isUpdate
                    ? 'Your patient profile has been updated successfully.'
                    : 'Your patient profile has been created successfully.'
            );
        } catch (error) {
            if (error.response?.status === 422) {
                setServerErrors(
                    error.response.data.errors || {}
                );
            }

            setSaveError(getErrorMessage(error));
        } finally {
            setSaving(false);
        }
    }

    function handleEdit() {
        setSuccess('');
        setSaveError('');
        setServerErrors({});
        setEditing(true);
    }

    function handleCancel() {
        setEditing(false);
        setSaveError('');
        setServerErrors({});
    }

    function handleRetry() {
        setReloadKey((previous) => previous + 1);
    }

    const initials = (
        profile?.full_name || user?.name || 'Patient'
    )
        .trim()
        .split(/\s+/)
        .slice(0, 2)
        .map((word) => word.charAt(0).toUpperCase())
        .join('');

    return (
        <DashboardLayout>
            <div className="patient-profile">

                <header className="patient-profile__header">
                    <div>
                        <span className="patient-profile__eyebrow">
                            Patient workspace
                        </span>

                        <h1>My profile</h1>

                        <p>
                            Manage your personal information and
                            unique healthcare identity.
                        </p>
                    </div>

                    {profile && !editing && !loading && !loadError && (
                        <button
                            type="button"
                            className="btn btn--primary btn--md"
                            onClick={handleEdit}
                        >
                            <Pencil size={18} aria-hidden="true" />
                            Edit profile
                        </button>
                    )}
                </header>

                {success && (
                    <div
                        className="patient-profile__alert patient-profile__alert--success"
                        role="status"
                    >
                        <CheckCircle size={21} aria-hidden="true" />
                        <span>{success}</span>
                    </div>
                )}

                {loading ? (
                    <section
                        className="patient-profile__state"
                        role="status"
                    >
                        <LoaderCircle
                            size={36}
                            className="patient-profile__spinner"
                            aria-hidden="true"
                        />

                        <h2>Loading your profile</h2>
                        <p>Please wait a moment.</p>
                    </section>
                ) : loadError ? (
                    <section className="patient-profile__state">
                        <AlertCircle size={38} aria-hidden="true" />

                        <h2>Unable to load profile</h2>

                        <p role="alert">{loadError}</p>

                        <button
                            type="button"
                            className="btn btn--outline btn--md"
                            onClick={handleRetry}
                        >
                            <RefreshCw size={18} aria-hidden="true" />
                            Try again
                        </button>
                    </section>
                ) : (
                    <>
                        {!profile && (
                            <section className="patient-profile__onboarding">
                                <div className="patient-profile__onboarding-icon">
                                    <Fingerprint
                                        size={32}
                                        aria-hidden="true"
                                    />
                                </div>

                                <div>
                                    <h2>Your healthcare identity starts here</h2>

                                    <p>
                                        Complete your patient profile to
                                        receive your Unique Health
                                        Identification Number (UHID).
                                        This identifier connects your
                                        patient account to your healthcare
                                        records within BookMyDoc.
                                    </p>
                                </div>
                            </section>
                        )}

                        {profile && (
                            <section className="patient-profile__identity">
                                <div className="patient-profile__identity-main">
                                    <div className="patient-profile__avatar">
                                        {initials}
                                    </div>

                                    <div>
                                        <span className="patient-profile__identity-label">
                                            Registered patient
                                        </span>

                                        <h2>{profile.full_name}</h2>

                                        <div className="patient-profile__status">
                                            <CheckCircle
                                                size={16}
                                                aria-hidden="true"
                                            />

                                            {profile.is_active
                                                ? 'Active profile'
                                                : 'Inactive profile'}
                                        </div>
                                    </div>
                                </div>

                                <div className="patient-profile__uhid">
                                    <Fingerprint
                                        size={25}
                                        aria-hidden="true"
                                    />

                                    <div>
                                        <span>Unique Health ID (UHID)</span>
                                        <strong>{profile.uhid}</strong>
                                    </div>
                                </div>

                                <div className="patient-profile__registered">
                                    Member since {formatDate(profile.registered_at)}
                                </div>
                            </section>
                        )}

                        {saveError && (
                            <div
                                className="patient-profile__alert patient-profile__alert--error"
                                role="alert"
                            >
                                <AlertCircle
                                    size={21}
                                    aria-hidden="true"
                                />

                                <span>{saveError}</span>
                            </div>
                        )}

                        {!profile || editing ? (
                            <PatientProfileForm
                                key={profile?.uhid || 'new-profile'}
                                profile={profile}
                                accountName={user?.name || ''}
                                onSubmit={handleSave}
                                onCancel={profile ? handleCancel : undefined}
                                saving={saving}
                                serverErrors={serverErrors}
                            />
                        ) : (
                            <section className="patient-profile__information">
                                <div className="patient-profile__section-heading">
                                    <h2>Personal information</h2>

                                    <p>
                                        Your registered patient details.
                                    </p>
                                </div>

                                <div className="patient-profile__details-grid">
                                    <ProfileDetail
                                        icon={UserRound}
                                        label="Full name"
                                        value={profile.full_name}
                                    />

                                    <ProfileDetail
                                        icon={CalendarDays}
                                        label="Date of birth"
                                        value={formatDate(profile.dob)}
                                    />

                                    <ProfileDetail
                                        icon={UserRound}
                                        label="Gender"
                                        value={GENDER_LABELS[profile.gender]}
                                    />

                                    <ProfileDetail
                                        icon={Phone}
                                        label="Phone number"
                                        value={profile.phone}
                                    />

                                    <ProfileDetail
                                        icon={Droplets}
                                        label="Blood group"
                                        value={profile.blood_group}
                                    />

                                    <ProfileDetail
                                        icon={Mail}
                                        label="Account email"
                                        value={user?.email}
                                    />

                                    <ProfileDetail
                                        icon={MapPin}
                                        label="Residential address"
                                        value={profile.address}
                                    />
                                </div>
                            </section>
                        )}

                        <section className="patient-profile__security">
                            <ShieldCheck size={26} aria-hidden="true" />

                            <div>
                                <h3>Your patient account</h3>

                                <p>
                                    Access to your personal profile is
                                    restricted to your authenticated
                                    patient account. Your UHID cannot
                                    be changed through this form.
                                </p>
                            </div>
                        </section>
                    </>
                )}
            </div>
        </DashboardLayout>
    );
}

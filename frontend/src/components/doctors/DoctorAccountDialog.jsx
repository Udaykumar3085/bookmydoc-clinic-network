import { useEffect, useRef, useState } from 'react';
import {
    X,
    UserRound,
    UserPlus,
    Link2,
    Unlink,
    Search,
    LoaderCircle,
    AlertCircle,
    ChevronLeft,
    ChevronRight,
    ShieldCheck,
    CheckCircle2,
} from 'lucide-react';

import useAuth from '../../hooks/useAuth';
import doctorService from '../../services/doctorService';
import doctorAccountService from '../../services/doctorAccountService';
import './DoctorAccountDialog.css';

export default function DoctorAccountDialog({
    doctor,
    onClose,
    onSuccess,
}) {
    const { token } = useAuth();

    const dialogRef = useRef(null);
    const submitRef = useRef(false);

    const [mode, setMode] = useState(
        doctor.user ? 'linked' : 'existing'
    );

    const [accounts, setAccounts] = useState([]);
    const [search, setSearch] = useState('');
    const [debouncedSearch, setDebouncedSearch] = useState('');
    const [selectedAccount, setSelectedAccount] = useState(null);

    const [page, setPage] = useState(1);
    const [lastPage, setLastPage] = useState(1);
    const [refreshKey, setRefreshKey] = useState(0);

    const [loading, setLoading] = useState(false);
    const [saving, setSaving] = useState(false);
    const [loadError, setLoadError] = useState('');
    const [error, setError] = useState('');
    const [notice, setNotice] = useState('');
    const [fieldErrors, setFieldErrors] = useState({});

    const [form, setForm] = useState({
        name: doctor.name || '',
        email: '',
        password: '',
        password_confirmation: '',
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
        const timer = setTimeout(() => {
            setDebouncedSearch(search.trim());
            setPage(1);
        }, 350);

        return () => clearTimeout(timer);
    }, [search]);

    useEffect(() => {
        if (mode !== 'existing') {
            return;
        }

        const controller = new AbortController();

        async function loadAccounts() {
            setLoading(true);
            setLoadError('');

            try {
                const response =
                    await doctorAccountService.getEligibleAccounts(
                        token,
                        {
                            search: debouncedSearch,
                            page,
                            per_page: 10,
                        },
                        controller.signal
                    );

                if (!controller.signal.aborted) {
                    setAccounts(response.data || []);
                    setLastPage(response.last_page || 1);
                }
            } catch (err) {
                if (!controller.signal.aborted) {
                    setLoadError(
                        err.response?.data?.message ||
                        'Unable to retrieve doctor accounts.'
                    );
                }
            } finally {
                if (!controller.signal.aborted) {
                    setLoading(false);
                }
            }
        }

        loadAccounts();

        return () => controller.abort();
    }, [
        token,
        mode,
        debouncedSearch,
        page,
        refreshKey,
    ]);

    function closeDialog() {
        if (!submitRef.current) {
            onClose();
        }
    }

    function changeMode(nextMode) {
        setMode(nextMode);
        setError('');
        setFieldErrors({});
        setNotice('');
    }

    function updateField(event) {
        const { name, value } = event.target;

        setForm((previous) => ({
            ...previous,
            [name]: value,
        }));

        setFieldErrors((previous) => ({
            ...previous,
            [name]: undefined,
        }));
    }

    function handleApiError(err) {
        const response = err.response?.data;

        setError(
            response?.message ||
            'The request could not be completed. Please try again.'
        );

        setFieldErrors(response?.errors || {});
    }

    async function createAccount(event) {
        event.preventDefault();

        if (submitRef.current) {
            return;
        }

        setError('');
        setFieldErrors({});

        if (form.password !== form.password_confirmation) {
            setFieldErrors({
                password_confirmation: [
                    'Passwords do not match.',
                ],
            });

            return;
        }

        submitRef.current = true;
        setSaving(true);

        try {
            const response =
                await doctorAccountService.createAccount(
                    token,
                    {
                        name: form.name.trim(),
                        email: form.email.trim().toLowerCase(),
                        password: form.password,
                        password_confirmation:
                            form.password_confirmation,
                    }
                );

            setSelectedAccount(response.data);

            setForm({
                name: doctor.name || '',
                email: '',
                password: '',
                password_confirmation: '',
            });

            setSearch('');
            setDebouncedSearch('');
            setPage(1);
            setRefreshKey((key) => key + 1);

            setMode('existing');

            setNotice(
                'Account created successfully. Confirm linking below.'
            );
        } catch (err) {
            handleApiError(err);
        } finally {
            submitRef.current = false;
            setSaving(false);
        }
    }

    async function linkAccount() {
        if (!selectedAccount || submitRef.current) {
            return;
        }

        submitRef.current = true;
        setSaving(true);
        setError('');

        try {
            const response = await doctorService.linkAccount(
                token,
                doctor.id,
                selectedAccount.id
            );

            onSuccess(response);
        } catch (err) {
            handleApiError(err);
            setRefreshKey((key) => key + 1);
        } finally {
            submitRef.current = false;
            setSaving(false);
        }
    }

    async function unlinkAccount() {
        if (submitRef.current) {
            return;
        }

        submitRef.current = true;
        setSaving(true);
        setError('');

        try {
            const response =
                await doctorService.unlinkAccount(
                    token,
                    doctor.id
                );

            onSuccess(response);
        } catch (err) {
            handleApiError(err);
        } finally {
            submitRef.current = false;
            setSaving(false);
        }
    }

    function renderField(label, name, type, options = {}) {
        const fieldError = fieldErrors[name]?.[0];

        return (
            <div className="account-form-field">
                <label htmlFor={`doctor-account-${name}`}>
                    {label}
                </label>

                <input
                    id={`doctor-account-${name}`}
                    name={name}
                    type={type}
                    value={form[name]}
                    onChange={updateField}
                    disabled={saving}
                    required
                    aria-invalid={Boolean(fieldError)}
                    aria-describedby={
                        fieldError
                            ? `doctor-account-${name}-error`
                            : undefined
                    }
                    {...options}
                />

                {fieldError && (
                    <span
                        id={`doctor-account-${name}-error`}
                        className="account-field-error"
                    >
                        {fieldError}
                    </span>
                )}
            </div>
        );
    }

    return (
        <dialog
            ref={dialogRef}
            className="doctor-account-dialog"
            aria-labelledby="doctor-account-title"
            onCancel={(event) => {
                event.preventDefault();
                closeDialog();
            }}
        >
            <header className="account-dialog-header">
                <div className="account-header-icon">
                    <ShieldCheck size={24} />
                </div>

                <div className="account-header-copy">
                    <h2 id="doctor-account-title">
                        Manage Doctor Account
                    </h2>
                    <p>{doctor.name}</p>
                </div>

                <button
                    type="button"
                    className="account-close-button"
                    aria-label="Close account management"
                    onClick={closeDialog}
                    disabled={saving}
                >
                    <X size={22} />
                </button>
            </header>

            <div className="account-dialog-body">

                {error && (
                    <div className="account-error" role="alert">
                        <AlertCircle size={18} />
                        <span>{error}</span>
                    </div>
                )}

                {notice && (
                    <div className="account-notice" role="status">
                        <CheckCircle2 size={18} />
                        <span>{notice}</span>
                    </div>
                )}

                {doctor.user ? (
                    <>
                        <div className="account-current-card">
                            <UserRound size={28} />

                            <div>
                                <span className="account-status-linked">
                                    Linked account
                                </span>
                                <h3>{doctor.user.name}</h3>
                                <p>{doctor.user.email}</p>
                            </div>
                        </div>

                        <div className="account-information">
                            This login account is connected to
                            the selected doctor profile.
                        </div>

                        {mode === 'unlink' && (
                            <div className="account-unlink-warning">
                                <AlertCircle size={20} />
                                <div>
                                    <strong>
                                        Confirm account unlinking
                                    </strong>
                                    <p>
                                        The login account will not
                                        be deleted. Existing clinic
                                        assignments will be preserved.
                                        Unlinking does not revoke
                                        existing login sessions.
                                    </p>
                                </div>
                            </div>
                        )}
                    </>
                ) : (
                    <>
                        <div className="account-information">
                            This doctor profile is not linked
                            to a login account.
                        </div>

                        <div
                            className="account-mode-buttons"
                            aria-label="Account management options"
                        >
                            <button
                                type="button"
                                className={
                                    mode === 'existing'
                                        ? 'active'
                                        : ''
                                }
                                aria-pressed={mode === 'existing'}
                                disabled={saving}
                                onClick={() =>
                                    changeMode('existing')
                                }
                            >
                                <Link2 size={18} />
                                Link existing account
                            </button>

                            <button
                                type="button"
                                className={
                                    mode === 'create'
                                        ? 'active'
                                        : ''
                                }
                                aria-pressed={mode === 'create'}
                                disabled={saving}
                                onClick={() =>
                                    changeMode('create')
                                }
                            >
                                <UserPlus size={18} />
                                Create new account
                            </button>
                        </div>

                        {mode === 'existing' && (
                            <section className="account-list-section">
                                <h3>Available doctor accounts</h3>

                                <div className="account-search">
                                    <Search size={18} />

                                    <input
                                        type="search"
                                        aria-label="Search doctor accounts"
                                        placeholder="Search name or email..."
                                        value={search}
                                        maxLength={150}
                                        disabled={saving}
                                        onChange={(event) =>
                                            setSearch(event.target.value)
                                        }
                                    />
                                </div>

                                {loading ? (
                                    <div
                                        className="account-list-state"
                                        role="status"
                                    >
                                        <LoaderCircle
                                            size={24}
                                            className="doctor-spinner"
                                        />
                                        Loading accounts...
                                    </div>
                                ) : loadError ? (
                                    <div
                                        className="account-list-state"
                                        role="alert"
                                    >
                                        <p>{loadError}</p>
                                        <button
                                            type="button"
                                            onClick={() =>
                                                setRefreshKey(
                                                    (key) => key + 1
                                                )
                                            }
                                        >
                                            Retry
                                        </button>
                                    </div>
                                ) : accounts.length === 0 ? (
                                    <div className="account-list-state">
                                        <UserRound size={28} />
                                        No eligible accounts found.
                                    </div>
                                ) : (
                                    <div className="account-list">
                                        {accounts.map((account) => (
                                            <label
                                                key={account.id}
                                                className={
                                                    'account-option' +
                                                    (
                                                        selectedAccount?.id
                                                            === account.id
                                                            ? ' selected'
                                                            : ''
                                                    )
                                                }
                                            >
                                                <input
                                                    type="radio"
                                                    name="eligible-doctor-account"
                                                    checked={
                                                        selectedAccount?.id
                                                            === account.id
                                                    }
                                                    disabled={saving}
                                                    onChange={() =>
                                                        setSelectedAccount(
                                                            account
                                                        )
                                                    }
                                                />

                                                <UserRound size={22} />

                                                <div>
                                                    <strong>
                                                        {account.name}
                                                    </strong>
                                                    <span>
                                                        {account.email}
                                                    </span>
                                                </div>
                                            </label>
                                        ))}
                                    </div>
                                )}

                                {lastPage > 1 && (
                                    <div className="account-pagination">
                                        <button
                                            type="button"
                                            aria-label="Previous page"
                                            disabled={
                                                page <= 1 ||
                                                loading ||
                                                saving
                                            }
                                            onClick={() =>
                                                setPage(
                                                    (value) => value - 1
                                                )
                                            }
                                        >
                                            <ChevronLeft size={18} />
                                        </button>

                                        <span>
                                            Page {page} of {lastPage}
                                        </span>

                                        <button
                                            type="button"
                                            aria-label="Next page"
                                            disabled={
                                                page >= lastPage ||
                                                loading ||
                                                saving
                                            }
                                            onClick={() =>
                                                setPage(
                                                    (value) => value + 1
                                                )
                                            }
                                        >
                                            <ChevronRight size={18} />
                                        </button>
                                    </div>
                                )}

                                {selectedAccount && (
                                    <div className="account-selection">
                                        <CheckCircle2 size={18} />
                                        <div>
                                            <strong>
                                                Selected account
                                            </strong>
                                            <p>
                                                {selectedAccount.name}
                                            </p>
                                            <span>
                                                {selectedAccount.email}
                                            </span>
                                        </div>
                                    </div>
                                )}
                            </section>
                        )}

                        {mode === 'create' && (
                            <form
                                id="create-doctor-account-form"
                                className="account-create-form"
                                onSubmit={createAccount}
                            >
                                {renderField(
                                    'Full name',
                                    'name',
                                    'text',
                                    {
                                        maxLength: 150,
                                        autoComplete: 'name',
                                    }
                                )}

                                {renderField(
                                    'Email address',
                                    'email',
                                    'email',
                                    {
                                        maxLength: 255,
                                        autoComplete: 'email',
                                    }
                                )}

                                {renderField(
                                    'Initial password',
                                    'password',
                                    'password',
                                    {
                                        minLength: 12,
                                        maxLength: 72,
                                        autoComplete: 'new-password',
                                    }
                                )}

                                {renderField(
                                    'Confirm password',
                                    'password_confirmation',
                                    'password',
                                    {
                                        minLength: 12,
                                        maxLength: 72,
                                        autoComplete: 'new-password',
                                    }
                                )}

                                <div className="account-information">
                                    Use a unique password containing
                                    at least 12 characters.
                                    Creating an account does not
                                    automatically link it to this
                                    doctor profile.
                                </div>
                            </form>
                        )}
                    </>
                )}
            </div>

            <footer className="account-dialog-footer">
                <button
                    type="button"
                    className="doctor-form-cancel"
                    disabled={saving}
                    onClick={
                        mode === 'unlink'
                            ? () => changeMode('linked')
                            : closeDialog
                    }
                >
                    {mode === 'linked' ? 'Close' : 'Cancel'}
                </button>

                {mode === 'linked' && (
                    <button
                        type="button"
                        className="account-danger-button"
                        onClick={() => changeMode('unlink')}
                    >
                        <Unlink size={17} />
                        Unlink account
                    </button>
                )}

                {mode === 'unlink' && (
                    <button
                        type="button"
                        className="account-danger-button"
                        disabled={saving}
                        onClick={unlinkAccount}
                    >
                        {saving ? (
                            <LoaderCircle
                                size={17}
                                className="doctor-spinner"
                            />
                        ) : (
                            <Unlink size={17} />
                        )}

                        {saving
                            ? 'Unlinking...'
                            : 'Confirm unlink'}
                    </button>
                )}

                {mode === 'existing' && (
                    <button
                        type="button"
                        className="doctor-form-submit"
                        disabled={
                            saving ||
                            loading ||
                            !selectedAccount
                        }
                        onClick={linkAccount}
                    >
                        {saving ? (
                            <LoaderCircle
                                size={17}
                                className="doctor-spinner"
                            />
                        ) : (
                            <Link2 size={17} />
                        )}

                        {saving
                            ? 'Linking...'
                            : 'Link doctor account'}
                    </button>
                )}

                {mode === 'create' && (
                    <button
                        type="submit"
                        form="create-doctor-account-form"
                        className="doctor-form-submit"
                        disabled={saving}
                    >
                        {saving ? (
                            <LoaderCircle
                                size={17}
                                className="doctor-spinner"
                            />
                        ) : (
                            <UserPlus size={17} />
                        )}

                        {saving
                            ? 'Creating...'
                            : 'Create account'}
                    </button>
                )}
            </footer>
        </dialog>
    );
}
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
    HeartPulse,
    UserRound,
    Mail,
    LockKeyhole,
    Eye,
    EyeOff,
    CalendarDays,
    ShieldCheck,
    Building2,
    UserPlus,
    AlertCircle,
} from 'lucide-react';

import useAuth from '../../hooks/useAuth';
import Button from '../../components/ui/Button';
import './AuthPage.css';

export default function RegisterPage() {
    const navigate = useNavigate();
    const { register, loading } = useAuth();

    const [form, setForm] = useState({
        name: '',
        email: '',
        password: '',
        password_confirmation: '',
    });

    const [showPassword, setShowPassword] = useState(false);
    const [error, setError] = useState('');
    const [fieldErrors, setFieldErrors] = useState({});

    function handleChange(event) {
        const { name, value } = event.target;

        setForm((previous) => ({
            ...previous,
            [name]: value,
        }));

        setFieldErrors((previous) => ({
            ...previous,
            [name]: undefined,
        }));

        setError('');
    }

    async function handleSubmit(event) {
        event.preventDefault();

        if (loading) return;

        setError('');
        setFieldErrors({});

        if (form.password !== form.password_confirmation) {
            setError('The passwords do not match.');
            return;
        }

        if (new TextEncoder().encode(form.password).length > 72) {
            setError('The password must not exceed 72 bytes.');
            return;
        }

        try {
            await register({
                ...form,
                name: form.name.trim(),
                email: form.email.trim().toLowerCase(),
            });

            navigate('/login', {
                replace: true,
                state: { registered: true },
            });
        } catch (err) {
            const status = err.response?.status;

            if (status === 422) {
                setFieldErrors(err.response?.data?.errors || {});
                setError('Please correct the highlighted fields.');
            } else if (status === 429) {
                setError('Too many attempts. Please try again shortly.');
            } else {
                setError('Unable to create your account. Please try again.');
            }
        }
    }

    const fields = [
        {
            name: 'name',
            label: 'Full name',
            type: 'text',
            placeholder: 'Enter your full name',
            autoComplete: 'name',
            maxLength: 150,
            icon: UserRound,
        },
        {
            name: 'email',
            label: 'Email address',
            type: 'email',
            placeholder: 'you@example.com',
            autoComplete: 'email',
            maxLength: 255,
            icon: Mail,
        },
        {
            name: 'password',
            label: 'Password',
            type: showPassword ? 'text' : 'password',
            placeholder: 'Create a strong password',
            autoComplete: 'new-password',
            minLength: 12,
            maxLength: 72,
            icon: LockKeyhole,
        },
        {
            name: 'password_confirmation',
            label: 'Confirm password',
            type: showPassword ? 'text' : 'password',
            placeholder: 'Re-enter your password',
            autoComplete: 'new-password',
            minLength: 12,
            maxLength: 72,
            icon: LockKeyhole,
        },
    ];

    return (
        <main className="auth-page">
            <div className="auth-container">
                <aside className="auth-brand">
                    <div className="auth-brand-icon">
                        <HeartPulse size={36} />
                    </div>

                    <h1>Better healthcare begins with you.</h1>

                    <p>
                        Create your patient account and take the
                        first step towards simpler healthcare.
                    </p>

                    <div className="auth-benefits">
                        <div>
                            <CalendarDays />
                            <span>Convenient appointment booking</span>
                        </div>
                        <div>
                            <ShieldCheck />
                            <span>Personal patient account</span>
                        </div>
                        <div>
                            <Building2 />
                            <span>Access multiple clinics</span>
                        </div>
                    </div>
                </aside>

                <section className="auth-panel">
                    <div className="auth-heading">
                        <span className="auth-eyebrow">
                            BOOKMYDOC CLINIC NETWORK
                        </span>

                        <h2>Create your account</h2>
                        <p>Register to access patient services.</p>
                    </div>

                    {error && (
                        <div className="auth-error" role="alert">
                            <AlertCircle size={20} />
                            <span>{error}</span>
                        </div>
                    )}

                    <form
                        className="auth-form"
                        onSubmit={handleSubmit}
                    >
                        {fields.map((field) => {
                            const Icon = field.icon;
                            const fieldError = fieldErrors[field.name]?.[0];

                            return (
                                <div
                                    className="auth-field"
                                    key={field.name}
                                >
                                    <label htmlFor={field.name}>
                                        {field.label}
                                    </label>

                                    <div className="auth-input">
                                        <Icon size={19} />

                                        <input
                                            id={field.name}
                                            name={field.name}
                                            type={field.type}
                                            placeholder={field.placeholder}
                                            autoComplete={field.autoComplete}
                                            value={form[field.name]}
                                            onChange={handleChange}
                                            minLength={field.minLength}
                                            maxLength={field.maxLength}
                                            aria-invalid={Boolean(fieldError)}
                                            aria-describedby={
                                                fieldError
                                                    ? `${field.name}-error`
                                                    : undefined
                                            }
                                            required
                                            disabled={loading}
                                        />

                                        {field.name === 'password' && (
                                            <button
                                                type="button"
                                                className="auth-password-toggle"
                                                aria-label={
                                                    showPassword
                                                        ? 'Hide passwords'
                                                        : 'Show passwords'
                                                }
                                                onClick={() =>
                                                    setShowPassword(!showPassword)
                                                }
                                            >
                                                {showPassword
                                                    ? <EyeOff size={19} />
                                                    : <Eye size={19} />}
                                            </button>
                                        )}
                                    </div>

                                    {fieldError && (
                                        <small
                                            id={`${field.name}-error`}
                                            className="auth-field-error"
                                        >
                                            {fieldError}
                                        </small>
                                    )}

                                    {field.name === 'password' && (
                                        <small className="auth-field-hint">
                                            Use at least 12 characters.
                                        </small>
                                    )}
                                </div>
                            );
                        })}

                        <Button
                            type="submit"
                            size="lg"
                            fullWidth
                            loading={loading}
                            icon={UserPlus}
                        >
                            Create account
                        </Button>
                    </form>

                    <p className="auth-switch">
                        Already have an account?{' '}
                        <Link to="/login">Sign in</Link>
                    </p>
                </section>
            </div>
        </main>
    );
}

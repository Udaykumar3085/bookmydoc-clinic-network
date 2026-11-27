import { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import {
    HeartPulse,
    Mail,
    LockKeyhole,
    Eye,
    EyeOff,
    CalendarDays,
    ShieldCheck,
    Building2,
    ArrowRight,
    AlertCircle,
} from 'lucide-react';

import useAuth from '../../hooks/useAuth';
import Button from '../../components/ui/Button';
import './AuthPage.css';

export default function LoginPage() {
    const navigate = useNavigate();
    const location = useLocation();
    const { login, loading } = useAuth();

    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [error, setError] = useState('');

    async function handleSubmit(event) {
        event.preventDefault();

        if (loading) return;

        setError('');

        try {
            const user = await login({
                email: email.trim().toLowerCase(),
                password,
            });

            const destinations = {
                patient: '/patient/dashboard',
                doctor: '/doctor/dashboard',
                admin: '/admin/dashboard',
            };

            navigate(destinations[user.role] || '/', {
                replace: true,
            });
        } catch (err) {
            const status = err.response?.status;

            if (status === 401) {
                setError('Invalid email address or password.');
            } else if (status === 429) {
                setError('Too many attempts. Please try again shortly.');
            } else if (status === 422) {
                setError('Please check your email and password.');
            } else {
                setError('Unable to sign in. Please try again.');
            }
        }
    }

    return (
        <main className="auth-page">
            <div className="auth-container">
                <aside className="auth-brand">
                    <div className="auth-brand-icon">
                        <HeartPulse size={36} />
                    </div>

                    <h1>Your healthcare journey starts here.</h1>

                    <p>
                        Manage appointments and access your healthcare
                        services in one convenient place.
                    </p>

                    <div className="auth-benefits">
                        <div>
                            <CalendarDays />
                            <span>Easy appointment booking</span>
                        </div>

                        <div>
                            <ShieldCheck />
                            <span>Role-based account access</span>
                        </div>

                        <div>
                            <Building2 />
                            <span>Connected clinic network</span>
                        </div>
                    </div>
                </aside>

                <section className="auth-panel">
                    <div className="auth-heading">
                        <span className="auth-eyebrow">
                            BOOKMYDOC CLINIC NETWORK
                        </span>

                        <h2>Welcome back</h2>

                        <p>Sign in to your BookMyDoc account.</p>
                    </div>

                    {location.state?.registered && !error && (
                        <div className="auth-success" role="status">
                            Account created successfully. Please sign in.
                        </div>
                    )}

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
                        <div className="auth-field">
                            <label htmlFor="email">
                                Email address
                            </label>

                            <div className="auth-input">
                                <Mail size={19} />

                                <input
                                    id="email"
                                    type="email"
                                    placeholder="you@example.com"
                                    autoComplete="email"
                                    value={email}
                                    onChange={(event) =>
                                        setEmail(event.target.value)
                                    }
                                    required
                                    maxLength={255}
                                    disabled={loading}
                                />
                            </div>
                        </div>

                        <div className="auth-field">
                            <label htmlFor="password">
                                Password
                            </label>

                            <div className="auth-input">
                                <LockKeyhole size={19} />

                                <input
                                    id="password"
                                    type={showPassword ? 'text' : 'password'}
                                    placeholder="Enter your password"
                                    autoComplete="current-password"
                                    value={password}
                                    onChange={(event) =>
                                        setPassword(event.target.value)
                                    }
                                    required
                                    maxLength={72}
                                    disabled={loading}
                                />

                                <button
                                    type="button"
                                    className="auth-password-toggle"
                                    aria-label={
                                        showPassword
                                            ? 'Hide password'
                                            : 'Show password'
                                    }
                                    onClick={() =>
                                        setShowPassword(!showPassword)
                                    }
                                >
                                    {showPassword
                                        ? <EyeOff size={19} />
                                        : <Eye size={19} />}
                                </button>
                            </div>
                        </div>

                        <Button
                            type="submit"
                            size="lg"
                            fullWidth
                            loading={loading}
                            icon={ArrowRight}
                        >
                            Sign in
                        </Button>
                    </form>

                    <p className="auth-switch">
                        New to BookMyDoc?{' '}
                        <Link to="/register">
                            Create an account
                        </Link>
                    </p>
                </section>
            </div>
        </main>
    );
}

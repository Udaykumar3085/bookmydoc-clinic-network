import { Link } from 'react-router-dom';
import {
    Stethoscope,
    GraduationCap,
    BriefcaseMedical,
    Building2,
    CalendarDays,
    ArrowRight,
    MapPin,
} from 'lucide-react';

import './DoctorCard.css';

const currencyFormatter = new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
});

export default function DoctorCard({
    doctor,
    selectedClinicId = '',
}) {
    const clinics = Array.isArray(doctor.clinics)
        ? doctor.clinics
        : [];

    const experience = Number(doctor.experience_years ?? 0);

    const fee = Number(doctor.consultation_fee);

    const formattedFee =
        doctor.consultation_fee !== null &&
        doctor.consultation_fee !== undefined &&
        Number.isFinite(fee)
            ? currencyFormatter.format(fee)
            : 'Not available';

    const bookingParams = new URLSearchParams({
        doctor: String(doctor.id),
    });

    const matchingClinic = clinics.find(
        (clinic) =>
            String(clinic.id) === String(selectedClinicId)
    );

    if (matchingClinic) {
        bookingParams.set(
            'clinic',
            String(matchingClinic.id)
        );
    } else if (clinics.length === 1) {
        bookingParams.set(
            'clinic',
            String(clinics[0].id)
        );
    }

    return (
        <article className="public-doctor-card">
            <div className="public-doctor-card-header">
                <div
                    className="public-doctor-avatar"
                    aria-hidden="true"
                >
                    <Stethoscope size={32} strokeWidth={1.7} />
                </div>

                <div className="public-doctor-identity">
                    <span className="public-doctor-department">
                        {doctor.department}
                    </span>

                    <h2>{doctor.name}</h2>

                    <p>{doctor.specialisation}</p>
                </div>
            </div>

            <div className="public-doctor-details">
                {doctor.qualification && (
                    <div className="public-doctor-detail">
                        <GraduationCap
                            size={19}
                            aria-hidden="true"
                        />

                        <div>
                            <span>Qualification</span>
                            <strong>
                                {doctor.qualification}
                            </strong>
                        </div>
                    </div>
                )}

                <div className="public-doctor-detail">
                    <BriefcaseMedical
                        size={19}
                        aria-hidden="true"
                    />

                    <div>
                        <span>Experience</span>
                        <strong>
                            {experience}{' '}
                            {experience === 1 ? 'year' : 'years'}
                        </strong>
                    </div>
                </div>
            </div>

            {doctor.bio && (
                <p className="public-doctor-bio">
                    {doctor.bio}
                </p>
            )}

            <section className="public-doctor-clinics">
                <div className="public-doctor-clinics-heading">
                    <Building2
                        size={18}
                        aria-hidden="true"
                    />

                    <h3>Consultation locations</h3>

                    <span className="public-doctor-clinic-count">
                        {clinics.length}
                    </span>
                </div>

                {clinics.length > 0 ? (
                    <ul className="public-doctor-clinic-list">
                        {clinics.map((clinic) => (
                            <li key={clinic.id}>
                                <MapPin
                                    size={16}
                                    aria-hidden="true"
                                />

                                <div>
                                    <strong>
                                        {clinic.name}
                                    </strong>

                                    {(clinic.city || clinic.state) && (
                                        <span>
                                            {[
                                                clinic.city,
                                                clinic.state,
                                            ]
                                                .filter(Boolean)
                                                .join(', ')}
                                        </span>
                                    )}
                                </div>
                            </li>
                        ))}
                    </ul>
                ) : (
                    <p className="public-doctor-no-clinics">
                        No consultation locations available.
                    </p>
                )}
            </section>

            <footer className="public-doctor-card-footer">
                <div className="public-doctor-fee">
                    <span>Consultation fee</span>
                    <strong>{formattedFee}</strong>
                    <small>Per consultation</small>
                </div>

                {clinics.length > 0 ? (
                    <Link
                        className="public-doctor-book-button"
                        to={
                            '/appointments/book?' +
                            bookingParams.toString()
                        }
                        aria-label={
                            `Book appointment with ${doctor.name}`
                        }
                    >
                        <CalendarDays
                            size={17}
                            aria-hidden="true"
                        />

                        <span>Book appointment</span>

                        <ArrowRight
                            size={16}
                            aria-hidden="true"
                        />
                    </Link>
                ) : (
                    <button
                        type="button"
                        className="public-doctor-book-button"
                        disabled
                    >
                        Booking unavailable
                    </button>
                )}
            </footer>
        </article>
    );
}
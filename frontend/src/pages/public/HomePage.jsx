import { Link } from "react-router-dom";
import {
  ArrowRight,
  HeartPulse,
  Stethoscope,
  CalendarDays,
  CalendarCheck,
  Building2,
  MapPin,
  FileText,
} from "lucide-react";
import "./HomePage.css";

const features = [
  {
    icon: Building2,
    title: "Multiple clinics",
    description: "Choose a convenient clinic location for your healthcare needs.",
  },
  {
    icon: CalendarDays,
    title: "Easy scheduling",
    description: "Find available appointment slots that fit your schedule.",
  },
  {
    icon: FileText,
    title: "Digital appointments",
    description: "Manage your appointments and access booking confirmations.",
  },
];

const bookingSteps = [
  {
    icon: MapPin,
    title: "Choose your clinic",
    description: "Find a convenient location",
  },
  {
    icon: Stethoscope,
    title: "Find your doctor",
    description: "Choose the right specialist",
  },
  {
    icon: CalendarCheck,
    title: "Select your time slot",
    description: "Schedule your appointment",
  },
];

export default function HomePage() {
  return (
    <main id="main-content">
      <section className="hero">
        <div className="container hero__grid">
          <div className="hero__content">

            <span className="hero__eyebrow">
              <HeartPulse size={17} aria-hidden="true" />
              Healthcare made accessible
            </span>

            <h1>
              Quality healthcare,
              <span> just a click away.</span>
            </h1>

            <p className="hero__description">
              Find the right doctor, choose your preferred clinic
              and book appointments with ease. Your healthcare
              journey starts here.
            </p>

            <div className="hero__actions">
              <Link
                to="/appointments/book"
                className="btn btn--primary btn--lg"
              >
                Book an appointment
                <ArrowRight size={19} aria-hidden="true" />
              </Link>

              <Link
                to="/doctors"
                className="btn btn--outline btn--lg"
              >
                Explore doctors
              </Link>
            </div>

            <div className="hero__benefits">
              <span>
                <Building2 size={18} aria-hidden="true" />
                Multi-clinic network
              </span>
              <span>
                <CalendarCheck size={18} aria-hidden="true" />
                Convenient scheduling
              </span>
            </div>
          </div>

          <div className="hero__visual">
            <div className="booking-preview">

              <div className="booking-preview__header">
                <div className="booking-preview__logo">
                  <HeartPulse size={30} aria-hidden="true" />
                </div>
                <div>
                  <h2>Your healthcare journey</h2>
                  <p>Three simple steps to get started</p>
                </div>
              </div>

              <div className="booking-preview__steps">
                {bookingSteps.map(({ icon: Icon, title, description }, index) => (
                  <div className="booking-step" key={title}>
                    <div className="booking-step__icon">
                      <Icon size={24} aria-hidden="true" />
                    </div>
                    <div className="booking-step__content">
                      <h3>{title}</h3>
                      <p>{description}</p>
                    </div>
                    <span className="booking-step__number">
                      {String(index + 1).padStart(2, "0")}
                    </span>
                  </div>
                ))}
              </div>

              <Link
                to="/appointments/book"
                className="btn btn--primary btn--lg btn--full"
              >
                Get started
                <ArrowRight size={18} aria-hidden="true" />
              </Link>

            </div>
          </div>
        </div>
      </section>

      <section className="section home-features">
        <div className="container">
          <div className="section-heading">
            <span className="section-heading__label">
              THE BOOKMYDOC EXPERIENCE
            </span>
            <h2>Healthcare designed around you</h2>
            <p>
              A simpler way to connect with clinics,
              doctors and healthcare services.
            </p>
          </div>

          <div className="features-grid">
            {features.map(({ icon: Icon, title, description }) => (
              <article className="feature-card" key={title}>
                <div className="feature-card__icon">
                  <Icon size={27} aria-hidden="true" />
                </div>
                <h3>{title}</h3>
                <p>{description}</p>
              </article>
            ))}
          </div>
        </div>
      </section>
    </main>
  );
}

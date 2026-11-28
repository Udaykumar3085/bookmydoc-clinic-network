export const SCHEDULING_TIME_ZONE = 'Asia/Kolkata';

const timeFormatter = new Intl.DateTimeFormat('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
    timeZone: SCHEDULING_TIME_ZONE,
});

const dateTimeFormatter = new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
    timeZone: SCHEDULING_TIME_ZONE,
});

function uppercasePeriod(value) {
    return value.replace(
        /\b(am|pm)\b/gi,
        (period) => period.toUpperCase()
    );
}

// Weekly schedules store local IST wall-clock times.
export function formatScheduleTime(value) {
    if (!value) return '—';

    const match = /^(\d{2}):(\d{2})(?::\d{2})?$/
        .exec(String(value).trim());

    if (!match) return '—';

    const hour = Number(match[1]);
    const minute = Number(match[2]);

    if (hour > 23 || minute > 59) return '—';

    const hour12 = hour % 12 || 12;
    const period = hour >= 12 ? 'PM' : 'AM';

    return `${String(hour12).padStart(2, '0')}:${match[2]} ${period}`;
}

// Appointment timestamps are stored in UTC.
function parseAppointmentDateTime(value) {
    if (!value) return null;

    const raw = String(value).trim().replace(' ', 'T');

    const normalized = /(?:Z|[+-]\d{2}:?\d{2})$/i.test(raw)
        ? raw
        : `${raw}Z`;

    const date = new Date(normalized);

    return Number.isNaN(date.getTime()) ? null : date;
}

export function formatAppointmentTime(value) {
    const date = parseAppointmentDateTime(value);

    return date
        ? uppercasePeriod(timeFormatter.format(date))
        : '—';
}

export function formatAppointmentDateTime(value) {
    const date = parseAppointmentDateTime(value);

    return date
        ? uppercasePeriod(dateTimeFormatter.format(date))
        : '—';
}
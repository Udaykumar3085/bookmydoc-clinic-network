const HOURS = Array.from(
    { length: 12 },
    (_, index) => index + 1
);

const MINUTES = Array.from(
    { length: 60 },
    (_, index) => index
);

function pad(value) {
    return String(value).padStart(2, '0');
}

export default function ScheduleTimePicker({
    value,
    onChange,
    label,
    disabled = false,
}) {
    const [rawHour, rawMinute] = (value || '09:00')
        .split(':')
        .map(Number);

    const hour24 = Number.isFinite(rawHour)
        ? rawHour
        : 9;

    const minute = Number.isFinite(rawMinute)
        ? rawMinute
        : 0;

    const hour = hour24 % 12 || 12;
    const period = hour24 >= 12 ? 'PM' : 'AM';

    function updateTime(
        nextHour,
        nextMinute,
        nextPeriod
    ) {
        const convertedHour =
            Number(nextHour) % 12 +
            (nextPeriod === 'PM' ? 12 : 0);

        onChange(
            `${pad(convertedHour)}:${pad(nextMinute)}`
        );
    }

    return (
        <div
            className="schedule-time-picker"
            role="group"
            aria-label={label}
        >
            <select
                aria-label={`${label} hour`}
                value={hour}
                disabled={disabled}
                onChange={(event) =>
                    updateTime(
                        event.target.value,
                        minute,
                        period
                    )
                }
            >
                {HOURS.map((item) => (
                    <option key={item} value={item}>
                        {pad(item)}
                    </option>
                ))}
            </select>

            <span
                className="schedule-time-separator"
                aria-hidden="true"
            >
                :
            </span>

            <select
                aria-label={`${label} minute`}
                value={minute}
                disabled={disabled}
                onChange={(event) =>
                    updateTime(
                        hour,
                        event.target.value,
                        period
                    )
                }
            >
                {MINUTES.map((item) => (
                    <option key={item} value={item}>
                        {pad(item)}
                    </option>
                ))}
            </select>

            <select
                className="schedule-time-period"
                aria-label={`${label} AM or PM`}
                value={period}
                disabled={disabled}
                onChange={(event) =>
                    updateTime(
                        hour,
                        minute,
                        event.target.value
                    )
                }
            >
                <option value="AM">AM</option>
                <option value="PM">PM</option>
            </select>
        </div>
    );
}
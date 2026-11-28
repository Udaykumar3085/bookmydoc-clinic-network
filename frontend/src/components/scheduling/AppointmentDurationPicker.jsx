import { useState } from 'react';

const PRESETS = [15, 20, 30, 60];

export default function AppointmentDurationPicker({
    value,
    onChange,
    disabled = false,
}) {
    const [custom, setCustom] = useState(
        !PRESETS.includes(Number(value))
    );

    function selectPreset(minutes) {
        setCustom(false);
        onChange(String(minutes));
    }

    return (
        <div className="schedule-duration-picker">
            <div
                className="schedule-duration-options"
                role="group"
                aria-label="Appointment duration presets"
            >
                {PRESETS.map((minutes) => (
                    <button
                        key={minutes}
                        type="button"
                        disabled={disabled}
                        aria-pressed={
                            !custom &&
                            Number(value) === minutes
                        }
                        className={`schedule-duration-option ${
                            !custom &&
                            Number(value) === minutes
                                ? 'selected'
                                : ''
                        }`}
                        onClick={() => selectPreset(minutes)}
                    >
                        {minutes} min
                    </button>
                ))}
            </div>

            <button
                type="button"
                disabled={disabled}
                aria-expanded={custom}
                className="schedule-duration-custom"
                onClick={() => {
                    if (custom) {
                        selectPreset(30);
                    } else {
                        setCustom(true);
                    }
                }}
            >
                {custom
                    ? 'Use standard duration'
                    : '+ Set custom duration'}
            </button>

            {custom && (
                <div className="schedule-duration-custom-field">
                    <input
                        type="number"
                        aria-label="Custom duration in minutes"
                        required
                        min="5"
                        max="120"
                        step="1"
                        value={value}
                        disabled={disabled}
                        onChange={(event) =>
                            onChange(event.target.value)
                        }
                    />

                    <span>
                        Enter a duration between 5 and 120 minutes.
                    </span>
                </div>
            )}
        </div>
    );
}
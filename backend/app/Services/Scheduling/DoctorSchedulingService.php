<?php

namespace App\Services\Scheduling;

use App\Models\Clinic;
use App\Models\Doctor;
use App\Models\DoctorSchedule;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Validator;
use Illuminate\Validation\ValidationException;

class DoctorSchedulingService
{
    public const CLINIC_TIMEZONE = 'Asia/Kolkata';

    public function createSchedule(array $data): DoctorSchedule
    {
        $validated = Validator::make($data, [
            'doctor_id' => ['required', 'integer', 'min:1'],
            'clinic_id' => ['required', 'integer', 'min:1'],
            'day_of_week' => ['required', 'integer', 'between:1,7'],
            'start_time' => ['required', 'date_format:H:i'],
            'end_time' => [
                'required',
                'date_format:H:i',
                'after:start_time',
            ],
            'slot_duration' => [
                'required',
                'integer',
                'between:5,120',
            ],
            'effective_from' => [
                'required',
                'date_format:Y-m-d',
            ],
            'effective_until' => [
                'nullable',
                'date_format:Y-m-d',
                'after_or_equal:effective_from',
            ],
        ])->validate();

        $validated['effective_until'] =
            $validated['effective_until'] ?? null;

        $validated['start_time'] .= ':00';
        $validated['end_time'] .= ':00';

        $this->validateSlotDuration($validated);

        return DB::transaction(function () use ($validated) {
            $doctor = Doctor::query()
                ->lockForUpdate()
                ->find($validated['doctor_id']);

            if (!$doctor || !$doctor->is_active) {
                throw ValidationException::withMessages([
                    'doctor_id' => [
                        'The selected doctor is unavailable.',
                    ],
                ]);
            }

            $clinic = Clinic::query()
                ->lockForUpdate()
                ->find($validated['clinic_id']);

            if (!$clinic || !$clinic->is_active) {
                throw ValidationException::withMessages([
                    'clinic_id' => [
                        'The selected clinic is unavailable.',
                    ],
                ]);
            }

            $this->validateClinicAssignment(
                $doctor,
                $clinic
            );

            $this->ensureNoScheduleConflict(
                $validated
            );

            try {
                return DoctorSchedule::create([
                    ...$validated,
                    'is_active' => true,
                ]);
            } catch (\Illuminate\Database\UniqueConstraintViolationException $e) {
                throw ValidationException::withMessages([
                    'start_time' => [
                        'An identical doctor schedule already exists.',
                    ],
                ]);
            }
        }, 3);
    }

    private function validateClinicAssignment(
        Doctor $doctor,
        Clinic $clinic
    ): void {
        $assigned = DB::table('clinic_doctor')
            ->where('doctor_id', $doctor->id)
            ->where('clinic_id', $clinic->id)
            ->where('is_active', true)
            ->lockForUpdate()
            ->first();

        if (!$assigned) {
            throw ValidationException::withMessages([
                'clinic_id' => [
                    'The doctor is not actively assigned to this clinic.',
                ],
            ]);
        }
    }

    private function validateSlotDuration(array $data): void
    {
        $start = $this->timeToMinutes(
            $data['start_time']
        );

        $end = $this->timeToMinutes(
            $data['end_time']
        );

        $workingMinutes = $end - $start;
        $slotDuration = (int) $data['slot_duration'];

        if ($workingMinutes < $slotDuration) {
            throw ValidationException::withMessages([
                'slot_duration' => [
                    'Slot duration exceeds the working period.',
                ],
            ]);
        }

        if ($workingMinutes % $slotDuration !== 0) {
            throw ValidationException::withMessages([
                'slot_duration' => [
                    'Working hours must divide evenly into appointment slots.',
                ],
            ]);
        }
    }

    private function timeToMinutes(string $time): int
    {
        $parts = explode(':', $time);

        return ((int) $parts[0] * 60)
            + (int) $parts[1];
    }

    private function ensureNoScheduleConflict(
        array $data
    ): void {
        $query = DoctorSchedule::query()
            ->active()
            ->forDoctor((int) $data['doctor_id'])
            ->onWeekday((int) $data['day_of_week'])
            ->where('start_time', '<', $data['end_time'])
            ->where('end_time', '>', $data['start_time'])
            ->where(function ($builder) use ($data) {
                $builder
                    ->whereNull('effective_until')
                    ->orWhereDate('effective_until',
                        '>=',
                        $data['effective_from']
                    );
            });

        if ($data['effective_until'] !== null) {
            $query->whereDate('effective_from',
                '<=',
                $data['effective_until']
            );
        }

        $conflict = $query
            ->lockForUpdate()
            ->first();

        if ($conflict) {
            throw ValidationException::withMessages([
                'start_time' => [
                    'The doctor already has an overlapping schedule during this period.',
                ],
            ]);
        }
    }

    public function generateSlots(
        int $scheduleId,
        string $fromDate,
        string $toDate
    ): array {
        \Illuminate\Support\Facades\Validator::make([
            'from_date' => $fromDate,
            'to_date' => $toDate,
        ], [
            'from_date' => ['required', 'date_format:Y-m-d'],
            'to_date' => [
                'required',
                'date_format:Y-m-d',
                'after_or_equal:from_date',
            ],
        ])->validate();

        $from = \Carbon\CarbonImmutable::parse(
            $fromDate,
            self::CLINIC_TIMEZONE
        )->startOfDay();

        $to = \Carbon\CarbonImmutable::parse(
            $toDate,
            self::CLINIC_TIMEZONE
        )->startOfDay();

        $today = \Carbon\CarbonImmutable::today(
            self::CLINIC_TIMEZONE
        );

        if ($from->lessThan($today)) {
            throw ValidationException::withMessages([
                'from_date' => [
                    'Slots cannot be generated for past dates.',
                ],
            ]);
        }

        if (
            $to->greaterThan($from->addDays(30)) ||
            $to->greaterThan($today->addDays(90))
        ) {
            throw ValidationException::withMessages([
                'to_date' => [
                    'Generate a maximum of 31 days within the next 90 days.',
                ],
            ]);
        }

        $reference = DoctorSchedule::findOrFail($scheduleId);

        return DB::transaction(function () use (
            $reference,
            $scheduleId,
            $from,
            $to
        ) {
            // Consistent lock order: doctor, clinic, schedule.
            $doctor = Doctor::query()
                ->lockForUpdate()
                ->findOrFail($reference->doctor_id);

            $clinic = Clinic::query()
                ->lockForUpdate()
                ->findOrFail($reference->clinic_id);

            $schedule = DoctorSchedule::query()
                ->lockForUpdate()
                ->findOrFail($scheduleId);

            if (
                $schedule->doctor_id !== $doctor->id ||
                $schedule->clinic_id !== $clinic->id
            ) {
                throw ValidationException::withMessages([
                    'schedule' => [
                        'The schedule changed. Please retry.',
                    ],
                ]);
            }

            if (
                !$doctor->is_active ||
                !$clinic->is_active ||
                !$schedule->is_active
            ) {
                throw ValidationException::withMessages([
                    'schedule' => [
                        'The doctor, clinic or schedule is inactive.',
                    ],
                ]);
            }

            $this->validateClinicAssignment(
                $doctor,
                $clinic
            );

            $this->validateSlotDuration([
                'start_time' => $schedule->start_time,
                'end_time' => $schedule->end_time,
                'slot_duration' => $schedule->slot_duration,
            ]);

            $result = [
                'schedule_id' => $schedule->id,
                'created' => 0,
                'existing' => 0,
                'conflicts' => 0,
                'past' => 0,
                'eligible_days' => 0,
            ];

            $now = \Carbon\CarbonImmutable::now('UTC');

            for (
                $date = $from;
                $date->lessThanOrEqualTo($to);
                $date = $date->addDay()
            ) {
                $dateString = $date->toDateString();

                if (
                    $date->dayOfWeekIso !==
                    $schedule->day_of_week
                ) {
                    continue;
                }

                if (
                    $dateString <
                    $schedule->effective_from->toDateString()
                ) {
                    continue;
                }

                if (
                    $schedule->effective_until &&
                    $dateString >
                    $schedule->effective_until->toDateString()
                ) {
                    continue;
                }

                $result['eligible_days']++;

                $start = \Carbon\CarbonImmutable::parse(
                    $dateString . ' ' . $schedule->start_time,
                    self::CLINIC_TIMEZONE
                );

                $end = \Carbon\CarbonImmutable::parse(
                    $dateString . ' ' . $schedule->end_time,
                    self::CLINIC_TIMEZONE
                );

                for (
                    $cursor = $start;
                    $cursor->addMinutes($schedule->slot_duration)
                        ->lessThanOrEqualTo($end);
                    $cursor = $cursor->addMinutes(
                        $schedule->slot_duration
                    )
                ) {
                    $slotStart = $cursor->utc();

                    $slotEnd = $cursor
                        ->addMinutes($schedule->slot_duration)
                        ->utc();

                    if ($slotStart->lessThanOrEqualTo($now)) {
                        $result['past']++;
                        continue;
                    }

                    $existing = \App\Models\AppointmentSlot::query()
                        ->forDoctor($doctor->id)
                        ->overlapping($slotStart, $slotEnd)
                        ->lockForUpdate()
                        ->get();

                    if ($existing->isNotEmpty()) {
                        $sameSlot = $existing->count() === 1
                            && $existing->contains(
                                function ($slot) use (
                                    $schedule,
                                    $slotStart,
                                    $slotEnd
                                ) {
                                    return
                                        $slot->doctor_schedule_id
                                            === $schedule->id
                                        && $slot->clinic_id
                                            === $schedule->clinic_id
                                        && $slot->start_at
                                            ->equalTo($slotStart)
                                        && $slot->end_at
                                            ->equalTo($slotEnd);
                                }
                            );

                        if ($sameSlot) {
                            $result['existing']++;
                        } else {
                            $result['conflicts']++;
                        }

                        continue;
                    }

                    \App\Models\AppointmentSlot::create([
                        'doctor_schedule_id' => $schedule->id,
                        'doctor_id' => $doctor->id,
                        'clinic_id' => $clinic->id,
                        'start_at' => $slotStart,
                        'end_at' => $slotEnd,
                    ]);

                    $result['created']++;
                }
            }

            return $result;
        }, 3);
    }

    public function deactivateSchedule(int $scheduleId): array
    {
        $reference = DoctorSchedule::findOrFail($scheduleId);

        return DB::transaction(function () use (
            $reference,
            $scheduleId
        ) {
            $doctor = Doctor::query()
                ->lockForUpdate()
                ->findOrFail($reference->doctor_id);

            $clinic = Clinic::query()
                ->lockForUpdate()
                ->findOrFail($reference->clinic_id);

            $schedule = DoctorSchedule::query()
                ->lockForUpdate()
                ->findOrFail($scheduleId);

            if (
                $schedule->doctor_id !== $doctor->id ||
                $schedule->clinic_id !== $clinic->id
            ) {
                throw ValidationException::withMessages([
                    'schedule' => [
                        'The schedule changed. Please retry.',
                    ],
                ]);
            }

            $schedule->is_active = false;
            $schedule->save();

            $blockedCount = $schedule->appointmentSlots()
                ->available()
                ->upcoming()
                ->update([
                    'status' =>
                        \App\Models\AppointmentSlot::STATUS_BLOCKED,
                    'blocked_reason' => 'Schedule deactivated.',
                ]);

            $bookedCount = $schedule->appointmentSlots()
                ->booked()
                ->upcoming()
                ->count();

            return [
                'schedule_id' => $schedule->id,
                'is_active' => false,
                'blocked_slots' => $blockedCount,
                'preserved_bookings' => $bookedCount,
            ];
        }, 3);
    }

    public function blockSlot(
        int $slotId,
        string $reason
    ): \App\Models\AppointmentSlot {
        $validated = Validator::make([
            'reason' => trim($reason),
        ], [
            'reason' => ['required', 'string', 'max:255'],
        ])->validate();

        $reference = \App\Models\AppointmentSlot::findOrFail(
            $slotId
        );

        return DB::transaction(function () use (
            $reference,
            $validated
        ) {
            [$doctor, $clinic, $schedule, $slot] =
                $this->lockSlotContext($reference);

            if (!$slot->isUpcoming()) {
                throw ValidationException::withMessages([
                    'slot' => [
                        'Past appointment slots cannot be blocked.',
                    ],
                ]);
            }

            if ($slot->isBooked()) {
                throw ValidationException::withMessages([
                    'slot' => [
                        'A booked slot cannot be blocked.',
                    ],
                ]);
            }

            if ($slot->isBlocked()) {
                return $slot;
            }

            $slot->status =
                \App\Models\AppointmentSlot::STATUS_BLOCKED;

            $slot->blocked_reason = $validated['reason'];
            $slot->save();

            return $slot;
        }, 3);
    }

    public function unblockSlot(
        int $slotId
    ): \App\Models\AppointmentSlot {
        $reference = \App\Models\AppointmentSlot::findOrFail(
            $slotId
        );

        return DB::transaction(function () use ($reference) {
            [$doctor, $clinic, $schedule, $slot] =
                $this->lockSlotContext($reference);

            if (!$slot->isUpcoming()) {
                throw ValidationException::withMessages([
                    'slot' => [
                        'Past appointment slots cannot be unblocked.',
                    ],
                ]);
            }

            if ($slot->isBooked()) {
                throw ValidationException::withMessages([
                    'slot' => [
                        'A booked slot cannot be unblocked.',
                    ],
                ]);
            }

            if (
                !$doctor->is_active ||
                !$clinic->is_active ||
                !$schedule->is_active
            ) {
                throw ValidationException::withMessages([
                    'slot' => [
                        'The doctor, clinic or schedule is inactive.',
                    ],
                ]);
            }

            $this->validateClinicAssignment($doctor, $clinic);

            $localStart = $slot->start_at
                ->setTimezone(self::CLINIC_TIMEZONE);

            $localEnd = $slot->end_at
                ->setTimezone(self::CLINIC_TIMEZONE);

            $localDate = $localStart->toDateString();

            $validSchedule =
                $localStart->dayOfWeekIso === $schedule->day_of_week
                && $localDate >= $schedule->effective_from->toDateString()
                && (
                    !$schedule->effective_until ||
                    $localDate <= $schedule->effective_until->toDateString()
                )
                && $localStart->format('H:i:s') >= $schedule->start_time
                && $localEnd->format('H:i:s') <= $schedule->end_time
                && $localEnd->toDateString() === $localDate
                && $localStart->addMinutes($schedule->slot_duration)
                    ->equalTo($localEnd);

            if (!$validSchedule) {
                throw ValidationException::withMessages([
                    'slot' => [
                        'The slot no longer matches the working schedule.',
                    ],
                ]);
            }

            $conflict = \App\Models\AppointmentSlot::query()
                ->forDoctor($doctor->id)
                ->where('id', '!=', $slot->id)
                ->overlapping($slot->start_at, $slot->end_at)
                ->lockForUpdate()
                ->first();

            if ($conflict) {
                throw ValidationException::withMessages([
                    'slot' => [
                        'The slot conflicts with another appointment slot.',
                    ],
                ]);
            }

            $slot->status =
                \App\Models\AppointmentSlot::STATUS_AVAILABLE;

            $slot->blocked_reason = null;
            $slot->save();

            return $slot;
        }, 3);
    }

    private function lockSlotContext(
        \App\Models\AppointmentSlot $reference
    ): array {
        $doctor = Doctor::query()
            ->lockForUpdate()
            ->findOrFail($reference->doctor_id);

        $clinic = Clinic::query()
            ->lockForUpdate()
            ->findOrFail($reference->clinic_id);

        $schedule = DoctorSchedule::query()
            ->lockForUpdate()
            ->findOrFail($reference->doctor_schedule_id);

        $slot = \App\Models\AppointmentSlot::query()
            ->lockForUpdate()
            ->findOrFail($reference->id);

        if (
            $slot->doctor_id !== $doctor->id ||
            $slot->clinic_id !== $clinic->id ||
            $slot->doctor_schedule_id !== $schedule->id ||
            $schedule->doctor_id !== $doctor->id ||
            $schedule->clinic_id !== $clinic->id
        ) {
            throw ValidationException::withMessages([
                'slot' => [
                    'The appointment slot has inconsistent relationships.',
                ],
            ]);
        }

        return [$doctor, $clinic, $schedule, $slot];
    }
}
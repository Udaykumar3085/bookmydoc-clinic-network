<?php

namespace App\Models;

use DateTimeInterface;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class AppointmentSlot extends Model
{
    use HasFactory;

    public const STATUS_AVAILABLE = 'available';
    public const STATUS_BOOKED = 'booked';
    public const STATUS_BLOCKED = 'blocked';

    protected $fillable = [
        'doctor_schedule_id',
        'doctor_id',
        'clinic_id',
        'start_at',
        'end_at',
    ];

    protected $attributes = [
        'status' => self::STATUS_AVAILABLE,
    ];

    protected function casts(): array
    {
        return [
            'doctor_schedule_id' => 'integer',
            'doctor_id' => 'integer',
            'clinic_id' => 'integer',
            'start_at' => 'immutable_datetime',
            'end_at' => 'immutable_datetime',
        ];
    }

    public function doctorSchedule(): BelongsTo
    {
        return $this->belongsTo(DoctorSchedule::class);
    }

    public function doctor(): BelongsTo
    {
        return $this->belongsTo(Doctor::class);
    }

    public function clinic(): BelongsTo
    {
        return $this->belongsTo(Clinic::class);
    }

    public function scopeAvailable(Builder $query): Builder
    {
        return $query->where(
            'appointment_slots.status',
            self::STATUS_AVAILABLE
        );
    }

    public function scopeBooked(Builder $query): Builder
    {
        return $query->where(
            'appointment_slots.status',
            self::STATUS_BOOKED
        );
    }

    public function scopeBlocked(Builder $query): Builder
    {
        return $query->where(
            'appointment_slots.status',
            self::STATUS_BLOCKED
        );
    }

    public function scopeUpcoming(Builder $query): Builder
    {
        return $query->where(
            'appointment_slots.start_at',
            '>',
            now('UTC')->format('Y-m-d H:i:s')
        );
    }

    public function scopeForDoctor(
        Builder $query,
        int $doctorId
    ): Builder {
        return $query->where(
            'appointment_slots.doctor_id',
            $doctorId
        );
    }

    public function scopeAtClinic(
        Builder $query,
        int $clinicId
    ): Builder {
        return $query->where(
            'appointment_slots.clinic_id',
            $clinicId
        );
    }

    public function scopeOverlapping(
        Builder $query,
        DateTimeInterface $start,
        DateTimeInterface $end
    ): Builder {
        $startUtc = \Carbon\CarbonImmutable::instance($start)
            ->utc()
            ->format('Y-m-d H:i:s');

        $endUtc = \Carbon\CarbonImmutable::instance($end)
            ->utc()
            ->format('Y-m-d H:i:s');

        return $query
            ->where('appointment_slots.start_at', '<', $endUtc)
            ->where('appointment_slots.end_at', '>', $startUtc);
    }

    public function isAvailable(): bool
    {
        return $this->status === self::STATUS_AVAILABLE;
    }

    public function isBooked(): bool
    {
        return $this->status === self::STATUS_BOOKED;
    }

    public function isBlocked(): bool
    {
        return $this->status === self::STATUS_BLOCKED;
    }

    public function isUpcoming(): bool
    {
        return $this->start_at->greaterThan(now('UTC'));
    }
}
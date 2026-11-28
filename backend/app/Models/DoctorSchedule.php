<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class DoctorSchedule extends Model
{
    use HasFactory;

    protected $fillable = [
        'doctor_id',
        'clinic_id',
        'day_of_week',
        'start_time',
        'end_time',
        'slot_duration',
        'effective_from',
        'effective_until',
        'is_active',
    ];

    protected $attributes = [
        'slot_duration' => 30,
        'is_active' => true,
    ];

    protected function casts(): array
    {
        return [
            'doctor_id' => 'integer',
            'clinic_id' => 'integer',
            'day_of_week' => 'integer',
            'slot_duration' => 'integer',
            'effective_from' => 'immutable_date',
            'effective_until' => 'immutable_date',
            'is_active' => 'boolean',
        ];
    }

    public function doctor(): BelongsTo
    {
        return $this->belongsTo(Doctor::class);
    }

    public function clinic(): BelongsTo
    {
        return $this->belongsTo(Clinic::class);
    }

    public function appointmentSlots(): HasMany
    {
        return $this->hasMany(AppointmentSlot::class);
    }

    public function scopeActive(Builder $query): Builder
    {
        return $query->where(
            'doctor_schedules.is_active',
            true
        );
    }

    public function scopeForDoctor(
        Builder $query,
        int $doctorId
    ): Builder {
        return $query->where(
            'doctor_schedules.doctor_id',
            $doctorId
        );
    }

    public function scopeAtClinic(
        Builder $query,
        int $clinicId
    ): Builder {
        return $query->where(
            'doctor_schedules.clinic_id',
            $clinicId
        );
    }

    public function scopeOnWeekday(
        Builder $query,
        int $dayOfWeek
    ): Builder {
        return $query->where(
            'doctor_schedules.day_of_week',
            $dayOfWeek
        );
    }

    public function scopeEffectiveOn(
        Builder $query,
        string $date
    ): Builder {
        return $query
            ->whereDate('doctor_schedules.effective_from', '<=', $date)
            ->where(function (Builder $builder) use ($date) {
                $builder
                    ->whereNull('doctor_schedules.effective_until')
                    ->orWhereDate(
                        'doctor_schedules.effective_until',
                        '>=',
                        $date
                    );
            });
    }
}
<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;

class Doctor extends Model
{
    use HasFactory;

    protected $fillable = [
        'reg_no',
        'name',
        'specialisation',
        'department',
        'qualification',
        'experience_years',
        'consultation_fee',
        'availability_schedule',
        'bio',
        'is_active',
    ];

    protected $attributes = [
        'is_active' => true,
        'experience_years' => 0,
    ];

    protected function casts(): array
    {
        return [
            'experience_years' => 'integer',
            'consultation_fee' => 'decimal:2',
            'availability_schedule' => 'array',
            'is_active' => 'boolean',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function clinics(): BelongsToMany
    {
        return $this->belongsToMany(
            Clinic::class,
            'clinic_doctor'
        )
            ->withPivot('id', 'is_active')
            ->withTimestamps();
    }

    public function activeClinics(): BelongsToMany
    {
        return $this->clinics()
            ->wherePivot('is_active', true)
            ->where('clinics.is_active', true);
    }

    public function scopeActive(Builder $query): Builder
    {
        return $query->where('doctors.is_active', true);
    }

    public function scopeInDepartment(
        Builder $query,
        string $department
    ): Builder {
        return $query->where('department', $department);
    }

    public function scopeWithSpecialisation(
        Builder $query,
        string $specialisation
    ): Builder {
        return $query->where('specialisation', $specialisation);
    }

    public function scopeAtClinic(
        Builder $query,
        int $clinicId
    ): Builder {
        return $query->whereHas(
            'activeClinics',
            fn (Builder $clinicQuery) =>
                $clinicQuery->where('clinics.id', $clinicId)
        );
    }

    public function schedules(): \Illuminate\Database\Eloquent\Relations\HasMany
    {
        return $this->hasMany(DoctorSchedule::class);
    }

    public function activeSchedules(): \Illuminate\Database\Eloquent\Relations\HasMany
    {
        return $this->schedules()->where('doctor_schedules.is_active', true);
    }

    public function appointmentSlots(): \Illuminate\Database\Eloquent\Relations\HasMany
    {
        return $this->hasMany(AppointmentSlot::class);
    }
}

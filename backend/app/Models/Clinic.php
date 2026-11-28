<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Clinic extends Model
{
    use HasFactory;

    protected $fillable = [
        'name',
        'code',
        'email',
        'phone',
        'address',
        'city',
        'state',
        'postal_code',
        'is_active',
    ];

    protected function casts(): array
    {
        return [
            'is_active' => 'boolean',
        ];
    }

    public function scopeActive(Builder $query): Builder
    {
        return $query->where('is_active', true);
    }

    public function scopeInCity(
        Builder $query,
        string $city
    ): Builder {
        return $query->where('city', $city);
    }

    public function doctors(): \Illuminate\Database\Eloquent\Relations\BelongsToMany
    {
        return $this->belongsToMany(
            Doctor::class,
            'clinic_doctor'
        )
            ->withPivot('id', 'is_active')
            ->withTimestamps();
    }

    public function activeDoctors(): \Illuminate\Database\Eloquent\Relations\BelongsToMany
    {
        return $this->doctors()
            ->wherePivot('is_active', true)
            ->where('doctors.is_active', true);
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

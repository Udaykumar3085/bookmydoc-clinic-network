<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Patient extends Model
{
    use HasFactory;

    public const GENDER_MALE = 'M';
    public const GENDER_FEMALE = 'F';
    public const GENDER_OTHER = 'Other';

    public const BLOOD_GROUPS = [
        'A+', 'A-',
        'B+', 'B-',
        'AB+', 'AB-',
        'O+', 'O-',
    ];

    protected $fillable = [
        'full_name',
        'dob',
        'gender',
        'phone',
        'blood_group',
        'address',
    ];

    protected $attributes = [
        'is_active' => true,
    ];

    protected function casts(): array
    {
        return [
            'user_id' => 'integer',
            'dob' => 'immutable_date:Y-m-d',
            'is_active' => 'boolean',
            'registered_at' => 'immutable_datetime',
        ];
    }

    /**
     * The registered account associated with this patient.
     */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    /**
     * Filter active patient profiles.
     */
    public function scopeActive(Builder $query): Builder
    {
        return $query->where('patients.is_active', true);
    }

    /**
     * Determine whether the patient profile is active.
     */
    public function isActive(): bool
    {
        return $this->is_active;
    }
}
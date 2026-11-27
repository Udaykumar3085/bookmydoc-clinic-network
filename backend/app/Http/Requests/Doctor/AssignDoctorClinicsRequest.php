<?php

namespace App\Http\Requests\Doctor;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class AssignDoctorClinicsRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()?->isAdmin() ?? false;
    }

    public function rules(): array
    {
        return [
            'clinic_ids' => [
                'present',
                'array',
                'list',
                'max:100',
            ],

            'clinic_ids.*' => [
                'required',
                'integer',
                'distinct',
                Rule::exists('clinics', 'id')
                    ->where('is_active', true),
            ],
        ];
    }

    public function messages(): array
    {
        return [
            'clinic_ids.present' =>
                'The clinic assignment list is required.',

            'clinic_ids.array' =>
                'Clinic assignments must be provided as an array.',

            'clinic_ids.max' =>
                'A maximum of 100 clinics can be assigned.',

            'clinic_ids.*.distinct' =>
                'Duplicate clinic assignments are not allowed.',

            'clinic_ids.*.exists' =>
                'Each selected clinic must exist and be active.',
        ];
    }
}

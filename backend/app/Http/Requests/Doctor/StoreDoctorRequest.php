<?php

namespace App\Http\Requests\Doctor;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreDoctorRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()?->isAdmin() ?? false;
    }

    protected function prepareForValidation(): void
    {
        $fields = [
            'reg_no',
            'name',
            'specialisation',
            'department',
            'qualification',
            'bio',
        ];

        $normalized = [];

        foreach ($fields as $field) {
            $value = $this->input($field);

            if (is_string($value)) {
                $normalized[$field] = trim($value);
            }
        }

        if (isset($normalized['reg_no'])) {
            $normalized['reg_no'] = strtoupper(
                $normalized['reg_no']
            );
        }

        $this->merge($normalized);
    }

    public function rules(): array
    {
        return [
            'reg_no' => [
                'required',
                'string',
                'max:20',
                'regex:/^[A-Z0-9\/-]+$/',
                Rule::unique('doctors', 'reg_no'),
            ],

            'name' => [
                'required',
                'string',
                'max:150',
            ],

            'specialisation' => [
                'required',
                'string',
                'max:100',
            ],

            'department' => [
                'required',
                'string',
                'max:100',
            ],

            'qualification' => [
                'nullable',
                'string',
                'max:255',
            ],

            'experience_years' => [
                'sometimes',
                'integer',
                'min:0',
                'max:70',
            ],

            'consultation_fee' => [
                'required',
                'numeric',
                'min:0',
                'max:999999.99',
                'decimal:0,2',
            ],

            'bio' => [
                'nullable',
                'string',
                'max:2000',
            ],

            'is_active' => [
                'sometimes',
                'boolean',
            ],

            'user_id' => ['missing'],
            'role' => ['missing'],
            'availability_schedule' => ['missing'],
            'clinic_ids' => ['missing'],
        ];
    }

    public function messages(): array
    {
        return [
            'reg_no.required' =>
                'The medical registration number is required.',

            'reg_no.unique' =>
                'A doctor with this registration number already exists.',

            'reg_no.regex' =>
                'Registration numbers may contain letters, numbers, hyphens and slashes.',

            'consultation_fee.min' =>
                'The consultation fee cannot be negative.',

            'experience_years.max' =>
                'Experience cannot exceed 70 years.',

            'user_id.prohibited' =>
                'Use the dedicated account-linking endpoint.',

            'clinic_ids.prohibited' =>
                'Use the dedicated clinic assignment endpoint.',

            'availability_schedule.prohibited' =>
                'Use the dedicated scheduling module.',
        ];
    }
}

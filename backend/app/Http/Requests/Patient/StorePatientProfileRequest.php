<?php

namespace App\Http\Requests\Patient;

use App\Models\Patient;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StorePatientProfileRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()?->isPatient() === true;
    }

    protected function prepareForValidation(): void
    {
        $normalized = [];

        foreach (['full_name', 'phone', 'address'] as $field) {
            if (is_string($this->input($field))) {
                $normalized[$field] = trim($this->input($field));
            }
        }

        $this->merge($normalized);
    }

    public function rules(): array
    {
        return [
            'full_name' => [
                'required',
                'string',
                'max:150',
            ],

            'dob' => [
                'required',
                'date_format:Y-m-d',
                'before_or_equal:today',
            ],

            'gender' => [
                'required',
                Rule::in([
                    Patient::GENDER_MALE,
                    Patient::GENDER_FEMALE,
                    Patient::GENDER_OTHER,
                ]),
            ],

            'phone' => [
                'required',
                'string',
                'regex:/^[0-9]{10,15}$/',
                Rule::unique('patients', 'phone'),
            ],

            'blood_group' => [
                'nullable',
                Rule::in(Patient::BLOOD_GROUPS),
            ],

            'address' => [
                'nullable',
                'string',
                'max:1000',
            ],

            'id' => ['missing'],
            'user_id' => ['missing'],
            'uhid' => ['missing'],
            'is_active' => ['missing'],
            'registered_at' => ['missing'],
            'role' => ['missing'],
            'created_at' => ['missing'],
            'updated_at' => ['missing'],
        ];
    }

    public function messages(): array
    {
        return [
            'full_name.required' =>
                'Please enter your full name.',

            'dob.before_or_equal' =>
                'Date of birth cannot be in the future.',

            'phone.regex' =>
                'Phone number must contain 10 to 15 digits.',

            'phone.unique' =>
                'This phone number is already registered.',

            'gender.in' =>
                'Please select a valid gender.',

            'blood_group.in' =>
                'Please select a valid blood group.',
        ];
    }
}

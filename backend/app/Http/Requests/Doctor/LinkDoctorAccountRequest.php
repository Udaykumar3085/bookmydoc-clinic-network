<?php

namespace App\Http\Requests\Doctor;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class LinkDoctorAccountRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()?->isAdmin() ?? false;
    }

    public function rules(): array
    {
        $doctor = $this->route('doctor');

        return [
            'user_id' => [
                'present',
                'nullable',
                'integer',

                Rule::exists('users', 'id')
                    ->where('role', 'doctor'),

                Rule::unique('doctors', 'user_id')
                    ->ignore($doctor),
            ],
        ];
    }

    public function messages(): array
    {
        return [
            'user_id.present' =>
                'The user account field is required.',

            'user_id.integer' =>
                'The user account ID must be an integer.',

            'user_id.exists' =>
                'The selected account must exist and have the doctor role.',

            'user_id.unique' =>
                'This account is already linked to another doctor profile.',
        ];
    }
}

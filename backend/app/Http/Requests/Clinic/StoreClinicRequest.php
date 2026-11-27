<?php

namespace App\Http\Requests\Clinic;

use Illuminate\Foundation\Http\FormRequest;

class StoreClinicRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()?->isAdmin() ?? false;
    }

    protected function prepareForValidation(): void
    {
        if (is_string($this->input('code'))) {
            $this->merge([
                'code' => strtoupper(trim($this->input('code'))),
            ]);
        }

        if (is_string($this->input('email'))) {
            $this->merge([
                'email' => strtolower(trim($this->input('email'))),
            ]);
        }
    }

    public function rules(): array
    {
        return [
            'name' => ['required', 'string', 'max:150'],

            'code' => [
                'required',
                'string',
                'max:30',
                'regex:/^[A-Z0-9-]+$/',
                'unique:clinics,code',
            ],

            'email' => ['nullable', 'email', 'max:255'],

            'phone' => [
                'required',
                'string',
                'max:20',
                'regex:/^\+?[0-9]{10,15}$/',
            ],

            'address' => ['required', 'string', 'max:500'],
            'city' => ['required', 'string', 'max:100'],
            'state' => ['required', 'string', 'max:100'],

            'postal_code' => [
                'required',
                'string',
                'regex:/^[1-9][0-9]{5}$/',
            ],

            'is_active' => ['sometimes', 'boolean'],
        ];
    }

    public function messages(): array
    {
        return [
            'name.required' => 'Please enter the clinic name.',
            'code.required' => 'Please enter a clinic code.',
            'code.unique' => 'This clinic code already exists.',
            'code.regex' => 'Clinic code may contain only letters, numbers and hyphens.',
            'email.email' => 'Please enter a valid email address.',
            'phone.required' => 'Please enter a contact number.',
            'phone.regex' => 'Please enter a valid phone number containing 10 to 15 digits.',
            'address.required' => 'Please enter the clinic address.',
            'city.required' => 'Please enter the city.',
            'state.required' => 'Please enter the state.',
            'postal_code.required' => 'Please enter the PIN code.',
            'postal_code.regex' => 'Please enter a valid six-digit Indian PIN code.',
            'is_active.boolean' => 'Clinic status must be true or false.',
        ];
    }
}

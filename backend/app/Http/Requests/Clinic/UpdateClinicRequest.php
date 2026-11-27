<?php

namespace App\Http\Requests\Clinic;

use Illuminate\Validation\Rule;

class UpdateClinicRequest extends StoreClinicRequest
{
    public function rules(): array
    {
        $clinic = $this->route('clinic');

        return [
            'name' => ['sometimes', 'required', 'string', 'max:150'],

            'code' => [
                'sometimes',
                'required',
                'string',
                'max:30',
                'regex:/^[A-Z0-9-]+$/',
                Rule::unique('clinics', 'code')->ignore($clinic),
            ],

            'email' => ['sometimes', 'nullable', 'email', 'max:255'],

            'phone' => [
                'sometimes',
                'required',
                'string',
                'max:20',
                'regex:/^\+?[0-9]{10,15}$/',
            ],

            'address' => ['sometimes', 'required', 'string', 'max:500'],
            'city' => ['sometimes', 'required', 'string', 'max:100'],
            'state' => ['sometimes', 'required', 'string', 'max:100'],

            'postal_code' => [
                'sometimes',
                'required',
                'string',
                'regex:/^[1-9][0-9]{5}$/',
            ],

            'is_active' => ['sometimes', 'boolean'],
        ];
    }
}

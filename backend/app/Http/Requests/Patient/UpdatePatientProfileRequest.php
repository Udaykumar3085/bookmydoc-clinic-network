<?php

namespace App\Http\Requests\Patient;

use Illuminate\Validation\Rule;

class UpdatePatientProfileRequest extends StorePatientProfileRequest
{
    public function rules(): array
    {
        $rules = parent::rules();

        $patient = $this->user()?->patient;

        $phoneRule = Rule::unique('patients', 'phone');

        if ($patient !== null) {
            $phoneRule->ignore($patient->getKey());
        }

        $rules['phone'] = [
            'required',
            'string',
            'regex:/^[0-9]{10,15}$/',
            $phoneRule,
        ];

        $editableFields = [
            'full_name',
            'dob',
            'gender',
            'phone',
            'blood_group',
            'address',
        ];

        foreach ($editableFields as $field) {
            array_unshift($rules[$field], 'sometimes');
        }

        return $rules;
    }
}

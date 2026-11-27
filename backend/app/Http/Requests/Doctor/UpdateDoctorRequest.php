<?php

namespace App\Http\Requests\Doctor;

use Illuminate\Validation\Rule;

class UpdateDoctorRequest extends StoreDoctorRequest
{
    public function rules(): array
    {
        $rules = parent::rules();

        $doctor = $this->route('doctor');

        $rules['reg_no'] = [
            'sometimes',
            'required',
            'string',
            'max:20',
            'regex:/^[A-Z0-9\/-]+$/',
            Rule::unique('doctors', 'reg_no')->ignore($doctor),
        ];

        $rules['name'] = [
            'sometimes',
            'required',
            'string',
            'max:150',
        ];

        $rules['specialisation'] = [
            'sometimes',
            'required',
            'string',
            'max:100',
        ];

        $rules['department'] = [
            'sometimes',
            'required',
            'string',
            'max:100',
        ];

        $rules['consultation_fee'] = [
            'sometimes',
            'required',
            'numeric',
            'min:0',
            'max:999999.99',
            'decimal:0,2',
        ];

        return $rules;
    }
}

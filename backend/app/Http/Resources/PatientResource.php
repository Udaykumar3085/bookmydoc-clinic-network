<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class PatientResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'uhid' => $this->uhid,
            'full_name' => $this->full_name,
            'dob' => $this->dob?->format('Y-m-d'),
            'gender' => $this->gender,
            'phone' => $this->phone,
            'blood_group' => $this->blood_group,
            'address' => $this->address,
            'is_active' => (bool) $this->is_active,
            'registered_at' => $this->registered_at?->toIso8601String(),
        ];
    }
}

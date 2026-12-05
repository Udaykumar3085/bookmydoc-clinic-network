<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\Patient\StorePatientProfileRequest;
use App\Http\Requests\Patient\UpdatePatientProfileRequest;
use App\Http\Resources\PatientResource;
use App\Services\Patient\PatientProfileService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class PatientProfileController extends Controller
{
    public function __construct(
        private readonly PatientProfileService $profileService
    ) {
    }

    public function show(Request $request): JsonResponse
    {
        $patient = $this->profileService->find(
            $request->user()
        );

        if ($patient === null) {
            return response()->json([
                'message' => 'Patient profile has not been created.',
                'data' => null,
            ], 404)->header('Cache-Control', 'no-store');
        }

        return response()->json([
            'message' => 'Patient profile retrieved successfully.',
            'data' => new PatientResource($patient),
        ])->header('Cache-Control', 'no-store');
    }

    public function store(
        StorePatientProfileRequest $request
    ): JsonResponse {
        $patient = $this->profileService->create(
            $request->user(),
            $request->validated()
        );

        return response()->json([
            'message' => 'Patient profile created successfully.',
            'data' => new PatientResource($patient),
        ], 201)->header('Cache-Control', 'no-store');
    }

    public function update(
        UpdatePatientProfileRequest $request
    ): JsonResponse {
        $patient = $this->profileService->update(
            $request->user(),
            $request->validated()
        );

        return response()->json([
            'message' => 'Patient profile updated successfully.',
            'data' => new PatientResource($patient),
        ])->header('Cache-Control', 'no-store');
    }
}

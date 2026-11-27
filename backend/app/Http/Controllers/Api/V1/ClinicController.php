<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\Clinic\StoreClinicRequest;
use App\Http\Requests\Clinic\UpdateClinicRequest;
use App\Models\Clinic;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ClinicController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $filters = $request->validate([
            'city' => ['sometimes', 'required', 'string', 'max:100'],
            'per_page' => ['sometimes', 'integer', 'min:1', 'max:100'],
        ]);

        $query = Clinic::active();

        if (isset($filters['city'])) {
            $query->inCity($filters['city']);
        }

        return response()->json(
            $query->orderBy('name')
                ->orderBy('id')
                ->paginate($filters['per_page'] ?? 15)
        );
    }

    public function adminIndex(Request $request): JsonResponse
    {
        abort_unless($request->user()?->isAdmin(), 403);

        $filters = $request->validate([
            'city' => ['sometimes', 'required', 'string', 'max:100'],
            'is_active' => ['sometimes', 'boolean'],
            'per_page' => ['sometimes', 'integer', 'min:1', 'max:100'],
        ]);

        $query = Clinic::query();

        if (isset($filters['city'])) {
            $query->inCity($filters['city']);
        }

        if (isset($filters['is_active'])) {
            $query->where('is_active', $request->boolean('is_active'));
        }

        return response()->json(
            $query->orderBy('name')
                ->orderBy('id')
                ->paginate($filters['per_page'] ?? 15)
        );
    }

    public function store(StoreClinicRequest $request): JsonResponse
    {
        $clinic = Clinic::create($request->validated());

        return response()->json([
            'message' => 'Clinic created successfully.',
            'data' => $clinic->refresh(),
        ], 201);
    }

    public function show(Clinic $clinic): JsonResponse
    {
        abort_unless($clinic->is_active, 404);

        return response()->json([
            'data' => $clinic,
        ]);
    }

    public function adminShow(
        Request $request,
        Clinic $clinic
    ): JsonResponse {
        abort_unless($request->user()?->isAdmin(), 403);

        return response()->json([
            'data' => $clinic,
        ]);
    }

    public function update(
        UpdateClinicRequest $request,
        Clinic $clinic
    ): JsonResponse {
        $clinic->update($request->validated());

        return response()->json([
            'message' => 'Clinic updated successfully.',
            'data' => $clinic->refresh(),
        ]);
    }

    public function deactivate(
        Request $request,
        Clinic $clinic
    ): JsonResponse {
        abort_unless($request->user()?->isAdmin(), 403);

        $clinic->update([
            'is_active' => false,
        ]);

        return response()->json([
            'message' => 'Clinic deactivated successfully.',
            'data' => $clinic->refresh(),
        ]);
    }
}

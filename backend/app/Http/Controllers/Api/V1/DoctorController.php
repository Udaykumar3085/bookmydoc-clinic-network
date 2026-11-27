<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\Doctor\StoreDoctorRequest;
use App\Http\Requests\Doctor\UpdateDoctorRequest;
use App\Http\Requests\Doctor\AssignDoctorClinicsRequest;
use App\Http\Requests\Doctor\LinkDoctorAccountRequest;
use App\Models\Clinic;
use App\Models\Doctor;
use App\Models\User;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class DoctorController extends Controller
{
    private const PUBLIC_FIELDS = [
        'id',
        'name',
        'specialisation',
        'department',
        'qualification',
        'experience_years',
        'consultation_fee',
        'bio',
    ];

    public function index(Request $request): JsonResponse
    {
        $filters = $this->validateFilters($request);

        $query = Doctor::query()
            ->select(self::PUBLIC_FIELDS)
            ->active()
            ->whereHas('activeClinics')
            ->with([
                'activeClinics' => fn ($query) =>
                    $query->select([
                        'clinics.id',
                        'clinics.name',
                        'clinics.city',
                        'clinics.state',
                    ]),
            ]);

        $this->applyFilters($query, $filters);

        $doctors = $query
            ->orderBy('name')
            ->orderBy('id')
            ->paginate($filters['per_page'] ?? 15)
            ->withQueryString();

        $doctors->through(
            fn (Doctor $doctor) => $this->publicDoctor($doctor)
        );

        return response()->json($doctors);
    }

    public function show(Doctor $doctor): JsonResponse
    {
        abort_unless(
            $doctor->is_active &&
            $doctor->activeClinics()->exists(),
            404,
            'Doctor not found.'
        );

        $doctor->load([
            'activeClinics' => fn ($query) =>
                $query->select([
                    'clinics.id',
                    'clinics.name',
                    'clinics.city',
                    'clinics.state',
                ]),
        ]);

        return response()->json([
            'data' => $this->publicDoctor($doctor),
        ]);
    }

    public function adminIndex(Request $request): JsonResponse
    {
        abort_unless($request->user()?->isAdmin(), 403);

        $filters = $this->validateFilters($request, true);

        $query = Doctor::query()->with([
            'clinics',
            'user:id,name,email,role',
        ]);

        $this->applyFilters($query, $filters);

        if (array_key_exists('is_active', $filters)) {
            $query->where(
                'doctors.is_active',
                $request->boolean('is_active')
            );
        }

        return response()->json(
            $query
                ->orderBy('name')
                ->orderBy('id')
                ->paginate($filters['per_page'] ?? 15)
                ->withQueryString()
        );
    }

    public function adminShow(
        Request $request,
        Doctor $doctor
    ): JsonResponse {
        abort_unless($request->user()?->isAdmin(), 403);

        return response()->json([
            'data' => $this->loadAdminDetails($doctor),
        ]);
    }

    public function store(
        StoreDoctorRequest $request
    ): JsonResponse {
        try {
            $doctor = Doctor::create($request->validated());
        } catch (UniqueConstraintViolationException $exception) {
            throw ValidationException::withMessages([
                'reg_no' => [
                    'This registration number is already registered.',
                ],
            ]);
        }

        return response()->json([
            'message' => 'Doctor created successfully.',
            'data' => $this->loadAdminDetails($doctor),
        ], 201);
    }

    public function update(
        UpdateDoctorRequest $request,
        Doctor $doctor
    ): JsonResponse {
        try {
            $doctor->update($request->validated());
        } catch (UniqueConstraintViolationException $exception) {
            throw ValidationException::withMessages([
                'reg_no' => [
                    'This registration number is already registered.',
                ],
            ]);
        }

        return response()->json([
            'message' => 'Doctor updated successfully.',
            'data' => $this->loadAdminDetails($doctor->refresh()),
        ]);
    }

    public function deactivate(
        Request $request,
        Doctor $doctor
    ): JsonResponse {
        abort_unless($request->user()?->isAdmin(), 403);

        $doctor->update(['is_active' => false]);

        return response()->json([
            'message' => 'Doctor deactivated successfully.',
            'data' => $this->loadAdminDetails($doctor->refresh()),
        ]);
    }

    public function assignClinics(
        AssignDoctorClinicsRequest $request,
        Doctor $doctor
    ): JsonResponse {
        $clinicIds = array_map(
            'intval',
            $request->validated('clinic_ids')
        );

        DB::transaction(function () use ($doctor, $clinicIds) {
            $lockedDoctor = Doctor::query()
                ->lockForUpdate()
                ->findOrFail($doctor->id);

            $activeClinicIds = Clinic::query()
                ->whereIn('id', $clinicIds)
                ->where('is_active', true)
                ->orderBy('id')
                ->lockForUpdate()
                ->pluck('id')
                ->all();

            if (count($activeClinicIds) !== count($clinicIds)) {
                throw ValidationException::withMessages([
                    'clinic_ids' => [
                        'One or more selected clinics are unavailable.',
                    ],
                ]);
            }

            DB::table('clinic_doctor')
                ->where('doctor_id', $lockedDoctor->id)
                ->where('is_active', true)
                ->update([
                    'is_active' => false,
                    'updated_at' => now(),
                ]);

            foreach ($clinicIds as $clinicId) {
                $lockedDoctor->clinics()->syncWithoutDetaching([
                    $clinicId => ['is_active' => true],
                ]);
            }
        }, 3);

        return response()->json([
            'message' => 'Clinic assignments updated successfully.',
            'data' => $this->loadAdminDetails($doctor->refresh()),
        ]);
    }

    public function linkAccount(
        LinkDoctorAccountRequest $request,
        Doctor $doctor
    ): JsonResponse {
        $userId = $request->validated('user_id');

        try {
            DB::transaction(function () use ($doctor, $userId) {
                $lockedDoctor = Doctor::query()
                    ->lockForUpdate()
                    ->findOrFail($doctor->id);

                if ($userId === null) {
                    $lockedDoctor->user()->dissociate();
                    $lockedDoctor->save();

                    return;
                }

                $user = User::query()
                    ->whereKey($userId)
                    ->where('role', 'doctor')
                    ->lockForUpdate()
                    ->first();

                if (!$user) {
                    throw ValidationException::withMessages([
                        'user_id' => [
                            'The selected doctor account is unavailable.',
                        ],
                    ]);
                }

                $alreadyLinked = Doctor::query()
                    ->where('user_id', $user->id)
                    ->where('id', '!=', $lockedDoctor->id)
                    ->exists();

                if ($alreadyLinked) {
                    throw ValidationException::withMessages([
                        'user_id' => [
                            'This account is already linked.',
                        ],
                    ]);
                }

                $lockedDoctor->user()->associate($user);
                $lockedDoctor->save();
            }, 3);
        } catch (UniqueConstraintViolationException $exception) {
            throw ValidationException::withMessages([
                'user_id' => [
                    'This account is already linked.',
                ],
            ]);
        }

        return response()->json([
            'message' => $userId === null
                ? 'Doctor account unlinked successfully.'
                : 'Doctor account linked successfully.',

            'data' => $this->loadAdminDetails($doctor->refresh()),
        ]);
    }

    private function validateFilters(
        Request $request,
        bool $admin = false
    ): array {
        $rules = [
            'dept' => ['sometimes', 'string', 'max:100'],
            'specialisation' => [
                'sometimes', 'string', 'max:100',
            ],
            'clinic_id' => ['sometimes', 'integer', 'min:1'],
            'search' => ['sometimes', 'string', 'max:150'],
            'per_page' => ['sometimes', 'integer', 'min:1', 'max:100'],
            'page' => ['sometimes', 'integer', 'min:1'],
        ];

        if ($admin) {
            $rules['is_active'] = ['sometimes', 'boolean'];
        }

        return $request->validate($rules);
    }

    private function applyFilters(
        Builder $query,
        array $filters
    ): void {
        if (!empty($filters['dept'])) {
            $query->inDepartment($filters['dept']);
        }

        if (!empty($filters['specialisation'])) {
            $query->withSpecialisation(
                $filters['specialisation']
            );
        }

        if (!empty($filters['clinic_id'])) {
            $query->atClinic((int) $filters['clinic_id']);
        }

        if (!empty($filters['search'])) {
            $search = trim($filters['search']);

            $query->where(function (Builder $builder) use ($search) {
                $builder
                    ->where('name', 'like', '%' . $search . '%')
                    ->orWhere(
                        'specialisation',
                        'like',
                        '%' . $search . '%'
                    )
                    ->orWhere(
                        'department',
                        'like',
                        '%' . $search . '%'
                    );
            });
        }
    }

    private function publicDoctor(Doctor $doctor): array
    {
        return array_merge(
            $doctor->only(self::PUBLIC_FIELDS),
            [
                'clinics' => $doctor->activeClinics
                    ->map(fn (Clinic $clinic) => $clinic->only([
                        'id',
                        'name',
                        'city',
                        'state',
                    ]))
                    ->values()
                    ->all(),
            ]
        );
    }

    private function loadAdminDetails(Doctor $doctor): Doctor
    {
        return $doctor->load([
            'clinics',
            'user:id,name,email,role',
        ]);
    }
}

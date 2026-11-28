<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\DoctorSchedule;
use App\Services\Scheduling\DoctorSchedulingService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class DoctorScheduleController extends Controller
{
    public function __construct(
        private readonly DoctorSchedulingService $schedulingService
    ) {
    }

    public function index(Request $request): JsonResponse
    {
        abort_unless($request->user()?->isAdmin(), 403);

        $filters = $request->validate([
            'doctor_id' => ['sometimes', 'integer', 'min:1'],
            'clinic_id' => ['sometimes', 'integer', 'min:1'],
            'day_of_week' => ['sometimes', 'integer', 'between:1,7'],
            'is_active' => ['sometimes', 'boolean'],
            'date' => ['sometimes', 'date_format:Y-m-d'],
            'per_page' => ['sometimes', 'integer', 'between:1,100'],
            'page' => ['sometimes', 'integer', 'min:1'],
        ]);

        $query = DoctorSchedule::query()
            ->with([
                'doctor:id,name,department,specialisation,is_active',
                'clinic:id,name,city,is_active',
            ])
            ->withCount('appointmentSlots');

        if (isset($filters['doctor_id'])) {
            $query->forDoctor((int) $filters['doctor_id']);
        }

        if (isset($filters['clinic_id'])) {
            $query->atClinic((int) $filters['clinic_id']);
        }

        if (isset($filters['day_of_week'])) {
            $query->onWeekday((int) $filters['day_of_week']);
        }

        if (array_key_exists('is_active', $filters)) {
            $query->where(
                'doctor_schedules.is_active',
                (bool) $filters['is_active']
            );
        }

        if (isset($filters['date'])) {
            $query->effectiveOn($filters['date'])
                ->onWeekday(
                    \Carbon\CarbonImmutable::parse(
                        $filters['date'],
                        DoctorSchedulingService::CLINIC_TIMEZONE
                    )->dayOfWeekIso
                );
        }

        $schedules = $query
            ->orderBy('doctor_id')
            ->orderBy('day_of_week')
            ->orderBy('start_time')
            ->orderBy('id')
            ->paginate((int) ($filters['per_page'] ?? 15))
            ->withQueryString();

        return response()->json($schedules);
    }

    public function store(Request $request): JsonResponse
    {
        abort_unless($request->user()?->isAdmin(), 403);

        $schedule = $this->schedulingService->createSchedule(
            $request->only([
                'doctor_id',
                'clinic_id',
                'day_of_week',
                'start_time',
                'end_time',
                'slot_duration',
                'effective_from',
                'effective_until',
            ])
        );

        return response()->json([
            'message' => 'Doctor schedule created successfully.',
            'data' => $this->loadDetails($schedule),
        ], 201);
    }

    public function show(
        Request $request,
        DoctorSchedule $schedule
    ): JsonResponse {
        abort_unless($request->user()?->isAdmin(), 403);

        return response()->json([
            'data' => $this->loadDetails($schedule),
        ]);
    }

    public function deactivate(
        Request $request,
        DoctorSchedule $schedule
    ): JsonResponse {
        abort_unless($request->user()?->isAdmin(), 403);

        $result = $this->schedulingService
            ->deactivateSchedule($schedule->id);

        return response()->json([
            'message' => 'Doctor schedule deactivated successfully.',
            'data' => $result,
        ]);
    }

    public function generateSlots(
        Request $request,
        DoctorSchedule $schedule
    ): JsonResponse {
        abort_unless($request->user()?->isAdmin(), 403);

        $validated = $request->validate([
            'from_date' => ['required', 'date_format:Y-m-d'],
            'to_date' => [
                'required',
                'date_format:Y-m-d',
                'after_or_equal:from_date',
            ],
        ]);

        $result = $this->schedulingService->generateSlots(
            $schedule->id,
            $validated['from_date'],
            $validated['to_date']
        );

        return response()->json([
            'message' => 'Appointment slot generation completed.',
            'data' => $result,
        ]);
    }

    private function loadDetails(
        DoctorSchedule $schedule
    ): DoctorSchedule {
        return $schedule->load([
            'doctor:id,name,department,specialisation,is_active',
            'clinic:id,name,city,is_active',
        ])->loadCount('appointmentSlots');
    }
}
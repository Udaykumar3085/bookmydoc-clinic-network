<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\AppointmentSlot;
use App\Models\Doctor;
use App\Services\Scheduling\DoctorSchedulingService;
use Carbon\CarbonImmutable;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

class AppointmentSlotController extends Controller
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
            'schedule_id' => ['sometimes', 'integer', 'min:1'],
            'status' => [
                'sometimes',
                Rule::in([
                    AppointmentSlot::STATUS_AVAILABLE,
                    AppointmentSlot::STATUS_BOOKED,
                    AppointmentSlot::STATUS_BLOCKED,
                ]),
            ],
            'date' => ['sometimes', 'date_format:Y-m-d'],
            'upcoming' => ['sometimes', 'boolean'],
            'per_page' => ['sometimes', 'integer', 'between:1,100'],
            'page' => ['sometimes', 'integer', 'min:1'],
        ]);

        $query = AppointmentSlot::query()
            ->with([
                'doctor:id,name,department,is_active',
                'clinic:id,name,city,is_active',
                'doctorSchedule:id,day_of_week,slot_duration,is_active',
            ]);

        if (isset($filters['doctor_id'])) {
            $query->forDoctor((int) $filters['doctor_id']);
        }

        if (isset($filters['clinic_id'])) {
            $query->atClinic((int) $filters['clinic_id']);
        }

        if (isset($filters['schedule_id'])) {
            $query->where(
                'doctor_schedule_id',
                $filters['schedule_id']
            );
        }

        if (isset($filters['status'])) {
            $query->where('status', $filters['status']);
        }

        if (!empty($filters['upcoming'])) {
            $query->upcoming();
        }

        if (isset($filters['date'])) {
            [$start, $end] = $this->utcDateRange(
                $filters['date']
            );

            $query
                ->where('start_at', '>=', $start)
                ->where('start_at', '<', $end);
        }

        $slots = $query
            ->orderBy('start_at')
            ->orderBy('id')
            ->paginate((int) ($filters['per_page'] ?? 20))
            ->withQueryString();

        return response()->json($slots);
    }

    public function block(
        Request $request,
        AppointmentSlot $slot
    ): JsonResponse {
        abort_unless($request->user()?->isAdmin(), 403);

        $validated = $request->validate([
            'reason' => ['required', 'string', 'max:255'],
        ]);

        $updated = $this->schedulingService->blockSlot(
            $slot->id,
            $validated['reason']
        );

        return response()->json([
            'message' => 'Appointment slot blocked successfully.',
            'data' => $updated,
        ]);
    }

    public function unblock(
        Request $request,
        AppointmentSlot $slot
    ): JsonResponse {
        abort_unless($request->user()?->isAdmin(), 403);

        $updated = $this->schedulingService->unblockSlot(
            $slot->id
        );

        return response()->json([
            'message' => 'Appointment slot is now available.',
            'data' => $updated,
        ]);
    }

    public function publicIndex(
        Request $request,
        Doctor $doctor
    ): JsonResponse {
        abort_unless($doctor->is_active, 404);

        $validated = $request->validate([
            'clinic_id' => ['required', 'integer', 'min:1'],
            'date' => ['required', 'date_format:Y-m-d'],
        ]);

        $clinicId = (int) $validated['clinic_id'];

        $date = CarbonImmutable::parse(
            $validated['date'],
            DoctorSchedulingService::CLINIC_TIMEZONE
        )->startOfDay();

        $today = CarbonImmutable::today(
            DoctorSchedulingService::CLINIC_TIMEZONE
        );

        if (
            $date->lessThan($today) ||
            $date->greaterThan($today->addDays(90))
        ) {
            throw ValidationException::withMessages([
                'date' => [
                    'Select a date within the next 90 days.',
                ],
            ]);
        }

        $clinic = $doctor->activeClinics()
            ->where('clinics.id', $clinicId)
            ->first();

        abort_unless($clinic, 404);

        [$start, $end] = $this->utcDateRange(
            $validated['date']
        );

        $slots = AppointmentSlot::query()
            ->forDoctor($doctor->id)
            ->atClinic($clinicId)
            ->available()
            ->upcoming()
            ->where('start_at', '>=', $start)
            ->where('start_at', '<', $end)
            ->whereHas('doctor', function ($query) {
                $query->active();
            })
            ->whereHas('clinic', function ($query) {
                $query->active();
            })
            ->whereHas('doctor.activeClinics', function ($query) use ($clinicId) {
                $query->where('clinics.id', $clinicId);
            })
            ->whereHas('doctorSchedule', function ($query) use (
                $date,
                $doctor,
                $clinicId
            ) {
                $query
                    ->active()
                    ->forDoctor($doctor->id)
                    ->atClinic($clinicId)
                    ->onWeekday($date->dayOfWeekIso)
                    ->effectiveOn($date->toDateString());
            })
            ->orderBy('start_at')
            ->orderBy('id')
            ->get([
                'id',
                'doctor_id',
                'clinic_id',
                'start_at',
                'end_at',
            ]);

        $data = $slots->map(function (AppointmentSlot $slot) {
            return [
                'id' => $slot->id,
                'doctor_id' => $slot->doctor_id,
                'clinic_id' => $slot->clinic_id,
                'start_at' => $slot->start_at
                    ->utc()
                    ->toIso8601String(),
                'end_at' => $slot->end_at
                    ->utc()
                    ->toIso8601String(),
                'local_start_time' => $slot->start_at
                    ->setTimezone(
                        DoctorSchedulingService::CLINIC_TIMEZONE
                    )
                    ->format('H:i'),
                'local_end_time' => $slot->end_at
                    ->setTimezone(
                        DoctorSchedulingService::CLINIC_TIMEZONE
                    )
                    ->format('H:i'),
            ];
        });

        return response()->json([
            'doctor_id' => $doctor->id,
            'clinic_id' => $clinicId,
            'date' => $validated['date'],
            'timezone' => DoctorSchedulingService::CLINIC_TIMEZONE,
            'total' => $data->count(),
            'data' => $data,
        ])->header('Cache-Control', 'no-store');
    }

    private function utcDateRange(string $date): array
    {
        $localStart = CarbonImmutable::parse(
            $date,
            DoctorSchedulingService::CLINIC_TIMEZONE
        )->startOfDay();

        return [
            $localStart->utc()->format('Y-m-d H:i:s'),
            $localStart->addDay()->utc()->format('Y-m-d H:i:s'),
        ];
    }
}
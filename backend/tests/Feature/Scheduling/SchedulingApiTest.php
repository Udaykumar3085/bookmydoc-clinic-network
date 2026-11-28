<?php

namespace Tests\Feature\Scheduling;

use App\Models\AppointmentSlot;
use App\Models\Clinic;
use App\Models\Doctor;
use App\Models\User;
use Carbon\CarbonImmutable;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class SchedulingApiTest extends TestCase
{
    use RefreshDatabase;

    private User $admin;
    private Doctor $doctor;
    private Clinic $clinic;
    private string $date;
    private array $payload;

    protected function beforeRefreshingDatabase(): void
    {
        if (
            config('database.default') !== 'sqlite' ||
            config('database.connections.sqlite.database') !== ':memory:'
        ) {
            throw new \RuntimeException(
                'Scheduling tests require an isolated SQLite memory database.'
            );
        }
    }

    protected function setUp(): void
    {
        parent::setUp();

        $this->admin = User::factory()->create([
            'role' => 'admin',
        ]);

        $this->clinic = Clinic::create([
            'name' => 'Scheduling Test Clinic',
            'code' => 'TEST-SCH-001',
            'email' => 'scheduling@example.com',
            'phone' => '+919000000001',
            'address' => 'Test Clinic Address',
            'city' => 'Bengaluru',
            'state' => 'Karnataka',
            'postal_code' => '560001',
            'is_active' => true,
        ]);

        $this->doctor = Doctor::create([
            'name' => 'Dr. Scheduling Test',
            'reg_no' => 'TEST-SCH-001',
            'department' => 'Cardiology',
            'specialisation' => 'Cardiology',
            'qualification' => 'MBBS MD',
            'experience_years' => 10,
            'consultation_fee' => 500,
            'is_active' => true,
        ]);

        $this->doctor->clinics()->attach(
            $this->clinic->id,
            ['is_active' => true]
        );

        $date = CarbonImmutable::tomorrow('Asia/Kolkata');

        $this->date = $date->toDateString();

        $this->payload = [
            'doctor_id' => $this->doctor->id,
            'clinic_id' => $this->clinic->id,
            'day_of_week' => $date->dayOfWeekIso,
            'start_time' => '09:00',
            'end_time' => '12:00',
            'slot_duration' => 30,
            'effective_from' => $this->date,
            'effective_until' => $this->date,
        ];
    }

    private function authenticateAdmin(): void
    {
        Sanctum::actingAs($this->admin);
    }

    private function createSchedule(): int
    {
        return $this->postJson(
            '/api/v1/admin/schedules',
            $this->payload
        )->assertCreated()->json('data.id');
    }

    private function generateSlots(int $scheduleId): void
    {
        $this->postJson(
            "/api/v1/admin/schedules/{$scheduleId}/generate-slots",
            [
                'from_date' => $this->date,
                'to_date' => $this->date,
            ]
        )->assertOk()->assertJsonPath('data.created', 6);
    }

    private function publicUrl(): string
    {
        return "/api/v1/doctors/{$this->doctor->id}/slots?"
            . http_build_query([
                'clinic_id' => $this->clinic->id,
                'date' => $this->date,
            ]);
    }

    public function test_guest_cannot_access_admin_schedules(): void
    {
        $this->getJson('/api/v1/admin/schedules')
            ->assertUnauthorized();
    }

    public function test_patient_cannot_manage_schedules(): void
    {
        Sanctum::actingAs(
            User::factory()->create(['role' => 'patient'])
        );

        $this->getJson('/api/v1/admin/schedules')
            ->assertForbidden();

        $this->postJson(
            '/api/v1/admin/schedules',
            $this->payload
        )->assertForbidden();
    }

    public function test_doctor_cannot_manage_admin_schedules(): void
    {
        Sanctum::actingAs(
            User::factory()->create(['role' => 'doctor'])
        );

        $this->getJson('/api/v1/admin/schedules')
            ->assertForbidden();

        $this->getJson('/api/v1/admin/appointment-slots')
            ->assertForbidden();
    }

    public function test_admin_can_create_schedule(): void
    {
        $this->authenticateAdmin();

        $this->postJson(
            '/api/v1/admin/schedules',
            $this->payload
        )->assertCreated()
            ->assertJsonPath('data.doctor_id', $this->doctor->id)
            ->assertJsonPath('data.clinic_id', $this->clinic->id)
            ->assertJsonPath('data.is_active', true);

        $this->assertDatabaseCount('doctor_schedules', 1);
    }

    public function test_admin_can_list_and_view_schedules(): void
    {
        $this->authenticateAdmin();

        $id = $this->createSchedule();

        $this->getJson('/api/v1/admin/schedules')
            ->assertOk()
            ->assertJsonPath('total', 1);

        $this->getJson("/api/v1/admin/schedules/{$id}")
            ->assertOk()
            ->assertJsonPath('data.id', $id);
    }

    public function test_invalid_schedule_is_rejected(): void
    {
        $this->authenticateAdmin();

        $payload = array_merge($this->payload, [
            'slot_duration' => 0,
        ]);

        $this->postJson(
            '/api/v1/admin/schedules',
            $payload
        )->assertUnprocessable()
            ->assertJsonValidationErrors('slot_duration');
    }

    public function test_overlapping_schedule_is_rejected(): void
    {
        $this->authenticateAdmin();

        $this->createSchedule();

        $this->postJson(
            '/api/v1/admin/schedules',
            $this->payload
        )->assertUnprocessable()
            ->assertJsonValidationErrors('start_time');
    }

    public function test_admin_can_generate_and_list_slots(): void
    {
        $this->authenticateAdmin();

        $id = $this->createSchedule();

        $this->generateSlots($id);

        $this->getJson('/api/v1/admin/appointment-slots')
            ->assertOk()
            ->assertJsonPath('total', 6);

        $this->assertDatabaseCount('appointment_slots', 6);
    }

    public function test_duplicate_slot_generation_is_prevented(): void
    {
        $this->authenticateAdmin();

        $id = $this->createSchedule();

        $this->generateSlots($id);

        $this->postJson(
            "/api/v1/admin/schedules/{$id}/generate-slots",
            [
                'from_date' => $this->date,
                'to_date' => $this->date,
            ]
        )->assertOk()
            ->assertJsonPath('data.created', 0)
            ->assertJsonPath('data.existing', 6);

        $this->assertDatabaseCount('appointment_slots', 6);
    }

    public function test_public_availability_is_accessible(): void
    {
        $service = app(
            \App\Services\Scheduling\DoctorSchedulingService::class
        );

        $schedule = $service->createSchedule($this->payload);

        $service->generateSlots(
            $schedule->id,
            $this->date,
            $this->date
        );

        $this->getJson($this->publicUrl())
            ->assertOk()
            ->assertJsonPath('total', 6)
            ->assertJsonPath('timezone', 'Asia/Kolkata')
            ->assertJsonPath('data.0.local_start_time', '09:00')
            ->assertJsonMissingPath('data.0.blocked_reason');
    }

    public function test_admin_can_block_and_unblock_slot(): void
    {
        $this->authenticateAdmin();

        $id = $this->createSchedule();

        $this->generateSlots($id);

        $slot = AppointmentSlot::orderBy('start_at')->firstOrFail();

        $this->patchJson(
            "/api/v1/admin/appointment-slots/{$slot->id}/block",
            ['reason' => 'Doctor unavailable']
        )->assertOk()
            ->assertJsonPath('data.status', 'blocked');

        $this->getJson($this->publicUrl())
            ->assertOk()
            ->assertJsonPath('total', 5);

        $this->patchJson(
            "/api/v1/admin/appointment-slots/{$slot->id}/unblock"
        )->assertOk()
            ->assertJsonPath('data.status', 'available');

        $this->getJson($this->publicUrl())
            ->assertOk()
            ->assertJsonPath('total', 6);
    }

    public function test_booked_slot_cannot_be_blocked(): void
    {
        $this->authenticateAdmin();

        $id = $this->createSchedule();

        $this->generateSlots($id);

        $slot = AppointmentSlot::firstOrFail();

        $slot->status = 'booked';
        $slot->save();

        $this->patchJson(
            "/api/v1/admin/appointment-slots/{$slot->id}/block",
            ['reason' => 'Doctor unavailable']
        )->assertUnprocessable()
            ->assertJsonValidationErrors('slot');

        $this->assertDatabaseHas('appointment_slots', [
            'id' => $slot->id,
            'status' => 'booked',
        ]);
    }

    public function test_deactivation_removes_public_availability(): void
    {
        $this->authenticateAdmin();

        $id = $this->createSchedule();

        $this->generateSlots($id);

        $this->patchJson(
            "/api/v1/admin/schedules/{$id}/deactivate"
        )->assertOk()
            ->assertJsonPath('data.is_active', false)
            ->assertJsonPath('data.blocked_slots', 6);

        $this->getJson($this->publicUrl())
            ->assertOk()
            ->assertJsonPath('total', 0);
    }

    public function test_public_availability_requires_clinic_and_date(): void
    {
        $this->getJson(
            "/api/v1/doctors/{$this->doctor->id}/slots"
        )->assertUnprocessable()
            ->assertJsonValidationErrors(['clinic_id', 'date']);
    }

    public function test_inactive_doctor_availability_is_hidden(): void
    {
        $this->doctor->is_active = false;
        $this->doctor->save();

        $this->getJson($this->publicUrl())
            ->assertNotFound();
    }

    public function test_inactive_clinic_availability_is_hidden(): void
    {
        $this->clinic->is_active = false;
        $this->clinic->save();

        $this->getJson($this->publicUrl())
            ->assertNotFound();
    }


    public function test_partial_overlap_at_end_is_rejected(): void
    {
        $this->authenticateAdmin();
        $this->createSchedule();

        $payload = array_merge($this->payload, [
            'start_time' => '10:00',
            'end_time' => '13:00',
        ]);

        $this->postJson(
            '/api/v1/admin/schedules',
            $payload
        )->assertUnprocessable()
            ->assertJsonValidationErrors('start_time');

        $this->assertDatabaseCount('doctor_schedules', 1);
    }

    public function test_partial_overlap_at_beginning_is_rejected(): void
    {
        $this->authenticateAdmin();
        $this->createSchedule();

        $payload = array_merge($this->payload, [
            'start_time' => '08:00',
            'end_time' => '10:00',
        ]);

        $this->postJson(
            '/api/v1/admin/schedules',
            $payload
        )->assertUnprocessable()
            ->assertJsonValidationErrors('start_time');

        $this->assertDatabaseCount('doctor_schedules', 1);
    }

    public function test_contained_schedule_is_rejected(): void
    {
        $this->authenticateAdmin();
        $this->createSchedule();

        $payload = array_merge($this->payload, [
            'start_time' => '10:00',
            'end_time' => '11:00',
        ]);

        $this->postJson(
            '/api/v1/admin/schedules',
            $payload
        )->assertUnprocessable()
            ->assertJsonValidationErrors('start_time');

        $this->assertDatabaseCount('doctor_schedules', 1);
    }

    public function test_surrounding_schedule_is_rejected(): void
    {
        $this->authenticateAdmin();
        $this->createSchedule();

        $payload = array_merge($this->payload, [
            'start_time' => '08:00',
            'end_time' => '13:00',
        ]);

        $this->postJson(
            '/api/v1/admin/schedules',
            $payload
        )->assertUnprocessable()
            ->assertJsonValidationErrors('start_time');

        $this->assertDatabaseCount('doctor_schedules', 1);
    }

    public function test_consecutive_schedules_are_allowed(): void
    {
        $this->authenticateAdmin();
        $this->createSchedule();

        $payload = array_merge($this->payload, [
            'start_time' => '12:00',
            'end_time' => '14:00',
        ]);

        $this->postJson(
            '/api/v1/admin/schedules',
            $payload
        )->assertCreated();

        $this->assertDatabaseCount('doctor_schedules', 2);
    }

    public function test_cross_clinic_overlap_is_rejected(): void
    {
        $this->authenticateAdmin();
        $this->createSchedule();

        $secondClinic = Clinic::create([
            'name' => 'Scheduling Test South Clinic',
            'code' => 'TEST-SCH-002',
            'email' => 'scheduling.south@example.com',
            'phone' => '+919000000002',
            'address' => 'Test South Clinic Address',
            'city' => 'Bengaluru',
            'state' => 'Karnataka',
            'postal_code' => '560041',
            'is_active' => true,
        ]);

        $this->doctor->clinics()->attach(
            $secondClinic->id,
            ['is_active' => true]
        );

        $payload = array_merge($this->payload, [
            'clinic_id' => $secondClinic->id,
            'start_time' => '10:00',
            'end_time' => '11:00',
        ]);

        $this->postJson(
            '/api/v1/admin/schedules',
            $payload
        )->assertUnprocessable()
            ->assertJsonValidationErrors('start_time');

        $this->assertDatabaseCount('doctor_schedules', 1);
    }

    public function test_separate_validity_dates_are_allowed(): void
    {
        $this->authenticateAdmin();
        $this->createSchedule();

        $nextWeek = CarbonImmutable::parse(
            $this->date,
            'Asia/Kolkata'
        )->addWeek()->toDateString();

        $payload = array_merge($this->payload, [
            'effective_from' => $nextWeek,
            'effective_until' => $nextWeek,
        ]);

        $this->postJson(
            '/api/v1/admin/schedules',
            $payload
        )->assertCreated();

        $this->assertDatabaseCount('doctor_schedules', 2);
    }

    public function test_deactivation_preserves_booked_slots(): void
    {
        $this->authenticateAdmin();

        $id = $this->createSchedule();

        $this->generateSlots($id);

        $slot = AppointmentSlot::orderBy('start_at')
            ->firstOrFail();

        $slot->status = 'booked';
        $slot->save();

        $this->patchJson(
            "/api/v1/admin/schedules/{$id}/deactivate"
        )->assertOk()
            ->assertJsonPath('data.is_active', false)
            ->assertJsonPath('data.blocked_slots', 5)
            ->assertJsonPath('data.preserved_bookings', 1);

        $this->assertDatabaseHas('appointment_slots', [
            'id' => $slot->id,
            'status' => 'booked',
        ]);

        $this->assertDatabaseCount('appointment_slots', 6);

        $this->assertSame(
            5,
            AppointmentSlot::where('status', 'blocked')->count()
        );

        $this->getJson($this->publicUrl())
            ->assertOk()
            ->assertJsonPath('total', 0);
    }

}

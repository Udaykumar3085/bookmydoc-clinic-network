<?php

namespace Tests\Feature\Doctor;

use App\Models\Clinic;
use App\Models\Doctor;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class DoctorManagementTest extends TestCase
{
    use RefreshDatabase;

    protected function beforeRefreshingDatabase()
    {
        if (
            config('database.default') !== 'sqlite' ||
            config('database.connections.sqlite.database') !== ':memory:'
        ) {
            throw new \RuntimeException(
                'Doctor tests require an isolated SQLite memory database.'
            );
        }
    }

    private function authenticate(string $role = 'admin'): User
    {
        $user = User::factory()->create([
            'role' => $role,
        ]);

        Sanctum::actingAs($user);

        return $user;
    }

    private function createClinic(array $attributes = []): Clinic
    {
        return Clinic::create(array_merge([
            'name' => 'BookMyDoc Test Clinic',
            'code' => 'BMD-' . strtoupper(fake()->unique()->bothify('??####')),
            'email' => 'clinic@example.com',
            'phone' => '+919000000001',
            'address' => 'Test Clinic Road',
            'city' => 'Bengaluru',
            'state' => 'Karnataka',
            'postal_code' => '560001',
            'is_active' => true,
        ], $attributes));
    }

    private function doctorPayload(array $attributes = []): array
    {
        return array_merge([
            'reg_no' => strtoupper(fake()->unique()->bothify('TEST-######')),
            'name' => 'Dr. Demo Sharma',
            'specialisation' => 'Cardiology',
            'department' => 'Cardiology',
            'qualification' => 'MBBS, MD',
            'experience_years' => 12,
            'consultation_fee' => 750,
            'bio' => 'Synthetic doctor profile for testing.',
            'is_active' => true,
        ], $attributes);
    }

    private function createDoctor(array $attributes = []): Doctor
    {
        return Doctor::create($this->doctorPayload($attributes));
    }

    public function test_admin_can_create_doctor(): void
    {
        $this->authenticate();

        $payload = $this->doctorPayload();

        $this->postJson('/api/v1/admin/doctors', $payload)
            ->assertCreated()
            ->assertJsonPath('data.name', $payload['name']);

        $this->assertDatabaseHas('doctors', [
            'reg_no' => $payload['reg_no'],
        ]);
    }

    public function test_admin_can_list_doctors(): void
    {
        $this->authenticate();

        $doctor = $this->createDoctor();

        $this->getJson('/api/v1/admin/doctors')
            ->assertOk()
            ->assertJsonFragment(['id' => $doctor->id]);
    }

    public function test_admin_can_view_doctor(): void
    {
        $this->authenticate();

        $doctor = $this->createDoctor();

        $this->getJson("/api/v1/admin/doctors/{$doctor->id}")
            ->assertOk()
            ->assertJsonPath('data.id', $doctor->id);
    }

    public function test_duplicate_registration_number_is_rejected(): void
    {
        $this->authenticate();

        $doctor = $this->createDoctor();

        $this->postJson('/api/v1/admin/doctors', $this->doctorPayload([
            'reg_no' => $doctor->reg_no,
        ]))
            ->assertUnprocessable()
            ->assertJsonValidationErrors('reg_no');
    }

    public function test_admin_can_partially_update_doctor(): void
    {
        $this->authenticate();

        $doctor = $this->createDoctor();

        $this->patchJson("/api/v1/admin/doctors/{$doctor->id}", [
            'consultation_fee' => 900,
            'experience_years' => 13,
        ])
            ->assertOk()
            ->assertJsonPath('data.experience_years', 13)
            ->assertJsonPath('data.name', $doctor->name);

        $this->assertEquals(900, $doctor->fresh()->consultation_fee);
    }

    public function test_invalid_doctor_data_is_rejected(): void
    {
        $this->authenticate();

        $doctor = $this->createDoctor();

        $this->patchJson("/api/v1/admin/doctors/{$doctor->id}", [
            'name' => '',
            'consultation_fee' => -100,
            'experience_years' => 100,
            'reg_no' => 'INVALID@123',
        ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors([
                'name',
                'consultation_fee',
                'experience_years',
                'reg_no',
            ]);
    }

    public function test_protected_fields_cannot_be_modified(): void
    {
        $this->authenticate();

        $doctor = $this->createDoctor();

        $this->patchJson("/api/v1/admin/doctors/{$doctor->id}", [
            'user_id' => 1,
            'role' => 'admin',
            'clinic_ids' => [1],
            'availability_schedule' => ['monday' => '09:00'],
        ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors([
                'user_id',
                'role',
                'clinic_ids',
                'availability_schedule',
            ]);
    }

    public function test_null_protected_fields_are_rejected(): void
    {
        $this->authenticate();

        $doctor = $this->createDoctor();

        $this->patchJson("/api/v1/admin/doctors/{$doctor->id}", [
            'user_id' => null,
            'availability_schedule' => null,
            'clinic_ids' => [],
            'role' => null,
        ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors([
                'user_id',
                'availability_schedule',
                'clinic_ids',
                'role',
            ]);
    }

    public function test_admin_can_assign_multiple_clinics(): void
    {
        $this->authenticate();

        $doctor = $this->createDoctor();
        $first = $this->createClinic();
        $second = $this->createClinic();

        $this->putJson("/api/v1/admin/doctors/{$doctor->id}/clinics", [
            'clinic_ids' => [$first->id, $second->id],
        ])
            ->assertOk()
            ->assertJsonCount(2, 'data.clinics');

        $this->assertEquals(2, $doctor->activeClinics()->count());
    }

    public function test_inactive_clinic_cannot_be_assigned(): void
    {
        $this->authenticate();

        $doctor = $this->createDoctor();
        $clinic = $this->createClinic(['is_active' => false]);

        $this->putJson("/api/v1/admin/doctors/{$doctor->id}/clinics", [
            'clinic_ids' => [$clinic->id],
        ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('clinic_ids.0');
    }

    public function test_replacing_clinics_preserves_relationship_records(): void
    {
        $this->authenticate();

        $doctor = $this->createDoctor();
        $first = $this->createClinic();
        $second = $this->createClinic();

        $doctor->clinics()->attach([$first->id, $second->id]);

        $this->putJson("/api/v1/admin/doctors/{$doctor->id}/clinics", [
            'clinic_ids' => [$first->id],
        ])->assertOk();

        $this->assertEquals(2, $doctor->clinics()->count());
        $this->assertEquals(1, $doctor->activeClinics()->count());

        $this->assertDatabaseHas('clinic_doctor', [
            'doctor_id' => $doctor->id,
            'clinic_id' => $second->id,
            'is_active' => false,
        ]);
    }

    public function test_admin_can_remove_all_active_clinic_assignments(): void
    {
        $this->authenticate();

        $doctor = $this->createDoctor();
        $clinic = $this->createClinic();

        $doctor->clinics()->attach($clinic->id);

        $this->putJson("/api/v1/admin/doctors/{$doctor->id}/clinics", [
            'clinic_ids' => [],
        ])->assertOk();

        $this->assertEquals(0, $doctor->activeClinics()->count());
        $this->assertEquals(1, $doctor->clinics()->count());
    }

    public function test_admin_can_link_doctor_account(): void
    {
        $this->authenticate();

        $doctor = $this->createDoctor();
        $user = User::factory()->create(['role' => 'doctor']);

        $this->patchJson("/api/v1/admin/doctors/{$doctor->id}/account", [
            'user_id' => $user->id,
        ])
            ->assertOk()
            ->assertJsonPath('data.user_id', $user->id);

        $this->assertEquals($user->id, $doctor->fresh()->user_id);
    }

    public function test_non_doctor_account_cannot_be_linked(): void
    {
        $this->authenticate();

        $doctor = $this->createDoctor();

        foreach (['patient', 'admin'] as $role) {
            $user = User::factory()->create(['role' => $role]);

            $this->patchJson("/api/v1/admin/doctors/{$doctor->id}/account", [
                'user_id' => $user->id,
            ])
                ->assertUnprocessable()
                ->assertJsonValidationErrors('user_id');
        }
    }

    public function test_account_cannot_be_linked_to_multiple_doctors(): void
    {
        $this->authenticate();

        $first = $this->createDoctor();
        $second = $this->createDoctor();
        $user = User::factory()->create(['role' => 'doctor']);

        $first->user()->associate($user);
        $first->save();

        $this->patchJson("/api/v1/admin/doctors/{$second->id}/account", [
            'user_id' => $user->id,
        ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('user_id');
    }

    public function test_admin_can_unlink_doctor_account(): void
    {
        $this->authenticate();

        $doctor = $this->createDoctor();
        $user = User::factory()->create(['role' => 'doctor']);

        $doctor->user()->associate($user);
        $doctor->save();

        $this->patchJson("/api/v1/admin/doctors/{$doctor->id}/account", [
            'user_id' => null,
        ])
            ->assertOk()
            ->assertJsonPath('data.user_id', null);

        $this->assertNull($doctor->fresh()->user_id);
    }

    public function test_public_directory_only_shows_eligible_doctors(): void
    {
        $clinic = $this->createClinic();

        $visible = $this->createDoctor();
        $visible->clinics()->attach($clinic->id);

        $inactive = $this->createDoctor(['is_active' => false]);
        $inactive->clinics()->attach($clinic->id);

        $unassigned = $this->createDoctor();

        $this->getJson('/api/v1/doctors')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $visible->id);
    }

    public function test_public_doctor_details_hide_private_fields(): void
    {
        $doctor = $this->createDoctor();
        $clinic = $this->createClinic();

        $doctor->clinics()->attach($clinic->id);

        $response = $this->getJson("/api/v1/doctors/{$doctor->id}")
            ->assertOk();

        $data = $response->json('data');

        foreach ([
            'user_id',
            'user',
            'reg_no',
            'availability_schedule',
        ] as $field) {
            $this->assertArrayNotHasKey($field, $data);
        }

        $this->assertArrayNotHasKey('pivot', $data['clinics'][0]);
    }

    public function test_public_directory_supports_filters(): void
    {
        $clinic = $this->createClinic();

        $doctor = $this->createDoctor();
        $doctor->clinics()->attach($clinic->id);

        $other = $this->createDoctor([
            'name' => 'Dr. Other Test',
            'department' => 'Dermatology',
            'specialisation' => 'Dermatology',
        ]);

        $other->clinics()->attach($clinic->id);

        $this->getJson('/api/v1/doctors?dept=Cardiology')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $doctor->id);

        $this->getJson('/api/v1/doctors?search=Sharma')
            ->assertOk()
            ->assertJsonCount(1, 'data');

        $this->getJson("/api/v1/doctors?clinic_id={$clinic->id}")
            ->assertOk()
            ->assertJsonCount(2, 'data');
    }

    public function test_doctor_deactivation_and_reactivation(): void
    {
        $this->authenticate();

        $doctor = $this->createDoctor();
        $clinic = $this->createClinic();

        $doctor->clinics()->attach($clinic->id);

        $this->patchJson("/api/v1/admin/doctors/{$doctor->id}/deactivate")
            ->assertOk();

        $this->assertFalse($doctor->fresh()->is_active);

        $this->getJson("/api/v1/doctors/{$doctor->id}")
            ->assertNotFound();

        $this->patchJson("/api/v1/admin/doctors/{$doctor->id}", [
            'is_active' => true,
        ])->assertOk();

        $this->getJson("/api/v1/doctors/{$doctor->id}")
            ->assertOk();
    }

    private function adminEndpoints(int $doctorId): array
    {
        return [
            ['GET', '/api/v1/admin/doctors'],
            ['GET', "/api/v1/admin/doctors/{$doctorId}"],
            ['POST', '/api/v1/admin/doctors'],
            ['PATCH', "/api/v1/admin/doctors/{$doctorId}"],
            ['PATCH', "/api/v1/admin/doctors/{$doctorId}/deactivate"],
            ['PUT', "/api/v1/admin/doctors/{$doctorId}/clinics"],
            ['PATCH', "/api/v1/admin/doctors/{$doctorId}/account"],
        ];
    }

    public function test_guest_cannot_access_admin_doctor_endpoints(): void
    {
        $doctor = $this->createDoctor();

        foreach ($this->adminEndpoints($doctor->id) as [$method, $url]) {
            $this->json($method, $url)->assertUnauthorized();
        }
    }

    public function test_patient_cannot_access_admin_doctor_endpoints(): void
    {
        $this->authenticate('patient');

        $doctor = $this->createDoctor();

        foreach ($this->adminEndpoints($doctor->id) as [$method, $url]) {
            $this->json($method, $url)->assertForbidden();
        }
    }

    public function test_doctor_cannot_access_admin_doctor_endpoints(): void
    {
        $this->authenticate('doctor');

        $doctor = $this->createDoctor();

        foreach ($this->adminEndpoints($doctor->id) as [$method, $url]) {
            $this->json($method, $url)->assertForbidden();
        }
    }
}
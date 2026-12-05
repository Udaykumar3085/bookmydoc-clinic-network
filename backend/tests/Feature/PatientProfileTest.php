<?php

namespace Tests\Feature;

use App\Models\Patient;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class PatientProfileTest extends TestCase
{
    use RefreshDatabase;

    private const ENDPOINT = '/api/v1/patient/profile';

    private function patientUser(): User
    {
        return User::factory()->create([
            'role' => User::ROLE_PATIENT,
        ]);
    }

    private function payload(array $overrides = []): array
    {
        return array_merge([
            'full_name' => 'Demo Patient',
            'dob' => '2000-05-15',
            'gender' => 'M',
            'phone' => '9000000001',
            'blood_group' => 'O+',
            'address' => 'Bengaluru, Karnataka',
        ], $overrides);
    }

    private function createProfile(
        User $user,
        array $overrides = []
    ): Patient {
        Sanctum::actingAs($user);

        $this->postJson(
            self::ENDPOINT,
            $this->payload($overrides)
        )->assertCreated();

        return $user->patient()->firstOrFail();
    }

    public function test_guest_cannot_view_profile(): void
    {
        $this->getJson(self::ENDPOINT)
            ->assertUnauthorized();
    }

    public function test_guest_cannot_create_profile(): void
    {
        $this->postJson(self::ENDPOINT, $this->payload())
            ->assertUnauthorized();
    }

    public function test_guest_cannot_update_profile(): void
    {
        $this->patchJson(self::ENDPOINT, [
            'full_name' => 'Updated Name',
        ])->assertUnauthorized();
    }

    public function test_admin_cannot_access_patient_profile_api(): void
    {
        Sanctum::actingAs(User::factory()->create([
            'role' => User::ROLE_ADMIN,
        ]));

        $this->getJson(self::ENDPOINT)->assertForbidden();

        $this->postJson(self::ENDPOINT, $this->payload())
            ->assertForbidden();

        $this->patchJson(self::ENDPOINT, [
            'full_name' => 'Updated Name',
        ])->assertForbidden();
    }

    public function test_doctor_cannot_access_patient_profile_api(): void
    {
        Sanctum::actingAs(User::factory()->create([
            'role' => User::ROLE_DOCTOR,
        ]));

        $this->getJson(self::ENDPOINT)->assertForbidden();

        $this->postJson(self::ENDPOINT, $this->payload())
            ->assertForbidden();

        $this->patchJson(self::ENDPOINT, [
            'full_name' => 'Updated Name',
        ])->assertForbidden();
    }

    public function test_missing_profile_returns_not_found(): void
    {
        Sanctum::actingAs($this->patientUser());

        $this->getJson(self::ENDPOINT)
            ->assertNotFound()
            ->assertJsonPath('data', null);
    }

    public function test_patient_can_create_profile(): void
    {
        $user = $this->patientUser();

        Sanctum::actingAs($user);

        $this->postJson(self::ENDPOINT, $this->payload())
            ->assertCreated()
            ->assertJsonPath('data.full_name', 'Demo Patient')
            ->assertJsonPath('data.dob', '2000-05-15')
            ->assertJsonPath('data.is_active', true)
            ->assertJsonStructure([
                'message',
                'data' => [
                    'uhid',
                    'full_name',
                    'dob',
                    'gender',
                    'phone',
                    'blood_group',
                    'address',
                    'is_active',
                    'registered_at',
                ],
            ]);

        $this->assertDatabaseHas('patients', [
            'user_id' => $user->id,
            'phone' => '9000000001',
        ]);
    }

    public function test_uhid_has_expected_format(): void
    {
        $patient = $this->createProfile($this->patientUser());

        $this->assertMatchesRegularExpression(
            '/^BMD[0-9]{9}$/',
            $patient->uhid
        );

        $this->assertSame(12, strlen($patient->uhid));
    }

    public function test_different_patients_receive_unique_uhids(): void
    {
        $first = $this->createProfile($this->patientUser());

        $second = $this->createProfile(
            $this->patientUser(),
            ['phone' => '9000000002']
        );

        $this->assertNotSame($first->uhid, $second->uhid);
    }

    public function test_account_cannot_create_second_profile(): void
    {
        $user = $this->patientUser();

        $this->createProfile($user);

        $this->postJson(self::ENDPOINT, $this->payload([
            'phone' => '9000000002',
        ]))->assertUnprocessable()
          ->assertJsonValidationErrors('profile');

        $this->assertDatabaseCount('patients', 1);
    }

    public function test_duplicate_phone_is_rejected(): void
    {
        $this->createProfile($this->patientUser());

        Sanctum::actingAs($this->patientUser());

        $this->postJson(self::ENDPOINT, $this->payload())
            ->assertUnprocessable()
            ->assertJsonValidationErrors('phone');

        $this->assertDatabaseCount('patients', 1);
    }

    public function test_required_fields_are_validated(): void
    {
        Sanctum::actingAs($this->patientUser());

        $this->postJson(self::ENDPOINT, [])
            ->assertUnprocessable()
            ->assertJsonValidationErrors([
                'full_name',
                'dob',
                'gender',
                'phone',
            ]);
    }

    public function test_future_date_of_birth_is_rejected(): void
    {
        Sanctum::actingAs($this->patientUser());

        $this->postJson(self::ENDPOINT, $this->payload([
            'dob' => now()->addYear()->format('Y-m-d'),
        ]))->assertUnprocessable()
          ->assertJsonValidationErrors('dob');
    }

    public function test_invalid_date_format_is_rejected(): void
    {
        Sanctum::actingAs($this->patientUser());

        $this->postJson(self::ENDPOINT, $this->payload([
            'dob' => '15/05/2000',
        ]))->assertUnprocessable()
          ->assertJsonValidationErrors('dob');
    }

    public function test_invalid_gender_is_rejected(): void
    {
        Sanctum::actingAs($this->patientUser());

        $this->postJson(self::ENDPOINT, $this->payload([
            'gender' => 'Invalid',
        ]))->assertUnprocessable()
          ->assertJsonValidationErrors('gender');
    }

    public function test_invalid_phone_is_rejected(): void
    {
        Sanctum::actingAs($this->patientUser());

        $this->postJson(self::ENDPOINT, $this->payload([
            'phone' => '123ABC',
        ]))->assertUnprocessable()
          ->assertJsonValidationErrors('phone');
    }

    public function test_invalid_blood_group_is_rejected(): void
    {
        Sanctum::actingAs($this->patientUser());

        $this->postJson(self::ENDPOINT, $this->payload([
            'blood_group' => 'X+',
        ]))->assertUnprocessable()
          ->assertJsonValidationErrors('blood_group');
    }

    public function test_optional_fields_can_be_null(): void
    {
        $patient = $this->createProfile(
            $this->patientUser(),
            [
                'blood_group' => null,
                'address' => null,
            ]
        );

        $this->assertNull($patient->blood_group);
        $this->assertNull($patient->address);
    }

    public function test_protected_fields_cannot_be_submitted(): void
    {
        Sanctum::actingAs($this->patientUser());

        $this->postJson(self::ENDPOINT, $this->payload([
            'id' => 100,
            'user_id' => 100,
            'uhid' => 'BMD123456789',
            'is_active' => false,
            'registered_at' => '2000-01-01',
            'role' => 'admin',
            'created_at' => '2000-01-01',
            'updated_at' => '2000-01-01',
        ]))->assertUnprocessable()
          ->assertJsonValidationErrors([
              'id',
              'user_id',
              'uhid',
              'is_active',
              'registered_at',
              'role',
              'created_at',
              'updated_at',
          ]);

        $this->assertDatabaseCount('patients', 0);
    }

    public function test_patient_can_view_own_profile(): void
    {
        $firstUser = $this->patientUser();

        $first = $this->createProfile($firstUser);

        $this->createProfile($this->patientUser(), [
            'full_name' => 'Second Demo Patient',
            'phone' => '9000000002',
        ]);

        Sanctum::actingAs($firstUser);

        $response = $this->getJson(self::ENDPOINT)
            ->assertOk()
            ->assertJsonPath('data.uhid', $first->uhid)
            ->assertJsonPath('data.full_name', 'Demo Patient')
            ->assertJsonMissingPath('data.id')
            ->assertJsonMissingPath('data.user_id')
            ->assertJsonMissingPath('data.password');

        $this->assertStringContainsString(
            'no-store',
            $response->headers->get('Cache-Control')
        );
    }

    public function test_patient_can_partially_update_profile(): void
    {
        $patient = $this->createProfile($this->patientUser());

        $this->patchJson(self::ENDPOINT, [
            'full_name' => 'Updated Demo Patient',
            'address' => 'South Bengaluru',
        ])->assertOk()
          ->assertJsonPath('data.full_name', 'Updated Demo Patient')
          ->assertJsonPath('data.address', 'South Bengaluru')
          ->assertJsonPath('data.uhid', $patient->uhid)
          ->assertJsonPath('data.phone', '9000000001');

        $this->assertDatabaseHas('patients', [
            'id' => $patient->id,
            'full_name' => 'Updated Demo Patient',
            'address' => 'South Bengaluru',
        ]);
    }

    public function test_patient_can_retain_existing_phone(): void
    {
        $this->createProfile($this->patientUser());

        $this->patchJson(self::ENDPOINT, [
            'phone' => '9000000001',
        ])->assertOk()
          ->assertJsonPath('data.phone', '9000000001');
    }

    public function test_patient_cannot_use_another_patients_phone(): void
    {
        $this->createProfile($this->patientUser());

        $second = $this->createProfile(
            $this->patientUser(),
            ['phone' => '9000000002']
        );

        $this->patchJson(self::ENDPOINT, [
            'phone' => '9000000001',
        ])->assertUnprocessable()
          ->assertJsonValidationErrors('phone');

        $this->assertSame(
            '9000000002',
            $second->fresh()->phone
        );
    }

    public function test_protected_fields_cannot_be_updated(): void
    {
        $patient = $this->createProfile($this->patientUser());

        $this->patchJson(self::ENDPOINT, [
            'uhid' => 'BMD123456789',
            'user_id' => 999,
            'is_active' => false,
        ])->assertUnprocessable()
          ->assertJsonValidationErrors([
              'uhid',
              'user_id',
              'is_active',
          ]);

        $updated = $patient->fresh();

        $this->assertSame($patient->uhid, $updated->uhid);
        $this->assertSame($patient->user_id, $updated->user_id);
        $this->assertTrue($updated->isActive());
    }

    public function test_inactive_profile_cannot_be_viewed_or_updated(): void
    {
        $patient = $this->createProfile($this->patientUser());

        $patient->is_active = false;
        $patient->save();

        $this->getJson(self::ENDPOINT)
            ->assertForbidden();

        $this->patchJson(self::ENDPOINT, [
            'full_name' => 'Unauthorized Update',
        ])->assertForbidden();

        $this->assertSame(
            'Demo Patient',
            $patient->fresh()->full_name
        );
    }
}

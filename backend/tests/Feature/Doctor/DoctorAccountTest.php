<?php

namespace Tests\Feature\Doctor;

use App\Models\Doctor;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class DoctorAccountTest extends TestCase
{
    use RefreshDatabase;

    private const ENDPOINT = '/api/v1/admin/doctor-accounts';

    protected function beforeRefreshingDatabase(): void
    {
        if (
            config('database.default') !== 'sqlite' ||
            config('database.connections.sqlite.database') !== ':memory:'
        ) {
            throw new \RuntimeException(
                'Doctor account tests require an in-memory SQLite database.'
            );
        }
    }

    private function createUser(string $role): User
    {
        return User::factory()->create([
            'role' => $role,
        ]);
    }

    private function payload(array $overrides = []): array
    {
        return array_merge([
            'name' => 'Dr. Test Doctor',
            'email' => 'doctor.account@example.com',
            'password' => 'SecureDoctor@2026',
            'password_confirmation' => 'SecureDoctor@2026',
        ], $overrides);
    }

    public function test_admin_can_create_doctor_account(): void
    {
        Sanctum::actingAs($this->createUser('admin'));

        $response = $this->postJson(
            self::ENDPOINT,
            $this->payload()
        );

        $response->assertCreated()
            ->assertJsonPath('data.role', 'doctor')
            ->assertJsonPath('data.email', 'doctor.account@example.com')
            ->assertJsonMissingPath('data.password')
            ->assertJsonMissingPath('data.remember_token');

        $user = User::where(
            'email',
            'doctor.account@example.com'
        )->firstOrFail();

        $this->assertSame('doctor', $user->role);

        $this->assertNotSame(
            'SecureDoctor@2026',
            $user->password
        );

        $this->assertTrue(
            Hash::check('SecureDoctor@2026', $user->password)
        );
    }

    public function test_guest_cannot_access_accounts(): void
    {
        $this->getJson(self::ENDPOINT)
            ->assertUnauthorized();

        $this->postJson(self::ENDPOINT, $this->payload())
            ->assertUnauthorized();
    }

    public function test_patient_cannot_access_accounts(): void
    {
        Sanctum::actingAs($this->createUser('patient'));

        $this->getJson(self::ENDPOINT)
            ->assertForbidden();

        $this->postJson(self::ENDPOINT, $this->payload())
            ->assertForbidden();
    }

    public function test_doctor_cannot_access_accounts(): void
    {
        Sanctum::actingAs($this->createUser('doctor'));

        $this->getJson(self::ENDPOINT)
            ->assertForbidden();

        $this->postJson(self::ENDPOINT, $this->payload())
            ->assertForbidden();
    }

    public function test_duplicate_email_is_rejected(): void
    {
        Sanctum::actingAs($this->createUser('admin'));

        User::factory()->create([
            'email' => 'doctor.account@example.com',
        ]);

        $this->postJson(self::ENDPOINT, $this->payload())
            ->assertUnprocessable()
            ->assertJsonValidationErrors('email');
    }

    public function test_invalid_email_is_rejected(): void
    {
        Sanctum::actingAs($this->createUser('admin'));

        $this->postJson(self::ENDPOINT, $this->payload([
            'email' => 'invalid-email',
        ]))->assertUnprocessable()
          ->assertJsonValidationErrors('email');
    }

    public function test_short_password_is_rejected(): void
    {
        Sanctum::actingAs($this->createUser('admin'));

        $this->postJson(self::ENDPOINT, $this->payload([
            'password' => '123',
            'password_confirmation' => '123',
        ]))->assertUnprocessable()
          ->assertJsonValidationErrors('password');
    }

    public function test_password_confirmation_is_required(): void
    {
        Sanctum::actingAs($this->createUser('admin'));

        $this->postJson(self::ENDPOINT, $this->payload([
            'password_confirmation' => 'DifferentPassword2026',
        ]))->assertUnprocessable()
          ->assertJsonValidationErrors('password');
    }

    public function test_name_is_required(): void
    {
        Sanctum::actingAs($this->createUser('admin'));

        $this->postJson(self::ENDPOINT, $this->payload([
            'name' => '',
        ]))->assertUnprocessable()
          ->assertJsonValidationErrors('name');
    }

    public function test_role_injection_is_rejected(): void
    {
        Sanctum::actingAs($this->createUser('admin'));

        $this->postJson(self::ENDPOINT, $this->payload([
            'role' => 'admin',
        ]))->assertUnprocessable()
          ->assertJsonValidationErrors('role');
    }

    public function test_protected_identifiers_are_rejected(): void
    {
        Sanctum::actingAs($this->createUser('admin'));

        $this->postJson(self::ENDPOINT, $this->payload([
            'user_id' => 1,
            'doctor_id' => 1,
        ]))->assertUnprocessable()
          ->assertJsonValidationErrors([
              'user_id',
              'doctor_id',
          ]);
    }

    public function test_email_and_name_are_normalized(): void
    {
        Sanctum::actingAs($this->createUser('admin'));

        $this->postJson(self::ENDPOINT, $this->payload([
            'name' => '  Dr. Test Doctor  ',
            'email' => '  DOCTOR.ACCOUNT@EXAMPLE.COM  ',
        ]))->assertCreated()
          ->assertJsonPath('data.name', 'Dr. Test Doctor')
          ->assertJsonPath(
              'data.email',
              'doctor.account@example.com'
          );
    }

    public function test_only_unlinked_doctor_accounts_are_listed(): void
    {
        Sanctum::actingAs($this->createUser('admin'));

        $eligible = $this->createUser('doctor');
        $linked = $this->createUser('doctor');

        $this->createUser('patient');
        $this->createUser('admin');

        $doctor = Doctor::create([
            'reg_no' => 'TEST-001',
            'name' => 'Dr. Linked Doctor',
            'department' => 'Cardiology',
            'specialisation' => 'Cardiology',
            'consultation_fee' => 500,
            'is_active' => true,
        ]);

        $doctor->user()->associate($linked);
        $doctor->save();

        $this->getJson(self::ENDPOINT)
            ->assertOk()
            ->assertJsonPath('total', 1)
            ->assertJsonPath('data.0.id', $eligible->id)
            ->assertJsonMissingPath('data.0.password');
    }

    public function test_admin_can_search_eligible_accounts(): void
    {
        Sanctum::actingAs($this->createUser('admin'));

        $matching = User::factory()->create([
            'name' => 'Dr. Searchable Doctor',
            'role' => 'doctor',
        ]);

        User::factory()->create([
            'name' => 'Dr. Other Doctor',
            'role' => 'doctor',
        ]);

        $this->getJson(self::ENDPOINT . '?search=Searchable')
            ->assertOk()
            ->assertJsonPath('total', 1)
            ->assertJsonPath('data.0.id', $matching->id);
    }

    public function test_account_list_supports_pagination(): void
    {
        Sanctum::actingAs($this->createUser('admin'));

        User::factory()->count(3)->create([
            'role' => 'doctor',
        ]);

        $this->getJson(self::ENDPOINT . '?per_page=2')
            ->assertOk()
            ->assertJsonCount(2, 'data')
            ->assertJsonPath('total', 3)
            ->assertJsonPath('last_page', 2);
    }
}
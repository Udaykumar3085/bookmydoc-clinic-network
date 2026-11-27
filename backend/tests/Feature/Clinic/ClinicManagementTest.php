<?php

namespace Tests\Feature\Clinic;

use App\Models\Clinic;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use PHPUnit\Framework\Attributes\DataProvider;
use Tests\TestCase;

class ClinicManagementTest extends TestCase
{
    use RefreshDatabase;

    public function createApplication()
    {
        $app = parent::createApplication();

        if (
            !$app->environment('testing') ||
            config('database.default') !== 'sqlite' ||
            config('database.connections.sqlite.database') !== ':memory:' ||
            !empty(config('database.connections.sqlite.url'))
        ) {
            throw new \RuntimeException(
                'Tests must use an isolated SQLite in-memory database.'
            );
        }

        return $app;
    }

    private function clinicData(array $overrides = []): array
    {
        return array_replace([
            'name' => 'BookMyDoc Test Clinic',
            'code' => 'BMD-TEST-001',
            'email' => 'clinic@example.com',
            'phone' => '+919000000001',
            'address' => 'Demo Clinic Address',
            'city' => 'Bengaluru',
            'state' => 'Karnataka',
            'postal_code' => '560001',
            'is_active' => true,
        ], $overrides);
    }

    private function createClinic(array $overrides = []): Clinic
    {
        return Clinic::create($this->clinicData($overrides));
    }

    private function authenticateAs(string $role): void
    {
        $user = User::factory()->create([
            'role' => $role,
        ]);

        Sanctum::actingAs($user);
    }

    public function test_admin_can_create_clinic(): void
    {
        $this->authenticateAs('admin');

        $this->postJson('/api/v1/admin/clinics', $this->clinicData())
            ->assertCreated()
            ->assertJsonPath('data.code', 'BMD-TEST-001')
            ->assertJsonPath('data.is_active', true);

        $this->assertDatabaseHas('clinics', [
            'code' => 'BMD-TEST-001',
        ]);
    }

    public function test_clinic_code_and_email_are_normalized(): void
    {
        $this->authenticateAs('admin');

        $this->postJson('/api/v1/admin/clinics', $this->clinicData([
            'code' => 'bmd-test-002',
            'email' => 'CLINIC@EXAMPLE.COM',
        ]))
            ->assertCreated()
            ->assertJsonPath('data.code', 'BMD-TEST-002')
            ->assertJsonPath('data.email', 'clinic@example.com');
    }

    public function test_duplicate_clinic_code_is_rejected(): void
    {
        $this->authenticateAs('admin');
        $this->createClinic();

        $this->postJson('/api/v1/admin/clinics', $this->clinicData())
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['code']);

        $this->assertDatabaseCount('clinics', 1);
    }

    public function test_invalid_clinic_information_is_rejected(): void
    {
        $this->authenticateAs('admin');

        $this->postJson('/api/v1/admin/clinics', $this->clinicData([
            'phone' => '123',
            'postal_code' => '123',
            'email' => 'invalid-email',
        ]))
            ->assertUnprocessable()
            ->assertJsonValidationErrors([
                'phone', 'postal_code', 'email',
            ]);

        $this->assertDatabaseCount('clinics', 0);
    }

    public function test_required_fields_are_validated(): void
    {
        $this->authenticateAs('admin');

        $this->postJson('/api/v1/admin/clinics', [])
            ->assertUnprocessable()
            ->assertJsonValidationErrors([
                'name', 'code', 'phone', 'address',
                'city', 'state', 'postal_code',
            ]);
    }

    public function test_admin_can_update_clinic(): void
    {
        $this->authenticateAs('admin');
        $clinic = $this->createClinic();

        $this->patchJson("/api/v1/admin/clinics/{$clinic->id}", [
            'phone' => '+919000000002',
            'code' => $clinic->code,
        ])
            ->assertOk()
            ->assertJsonPath('data.phone', '+919000000002')
            ->assertJsonPath('data.code', $clinic->code);

        $this->assertDatabaseHas('clinics', [
            'id' => $clinic->id,
            'phone' => '+919000000002',
        ]);
    }

    public function test_update_cannot_use_another_clinics_code(): void
    {
        $this->authenticateAs('admin');

        $first = $this->createClinic();

        $second = $this->createClinic([
            'code' => 'BMD-TEST-002',
        ]);

        $this->patchJson("/api/v1/admin/clinics/{$second->id}", [
            'code' => $first->code,
        ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['code']);

        $this->assertDatabaseHas('clinics', [
            'id' => $second->id,
            'code' => 'BMD-TEST-002',
        ]);
    }

    public function test_public_listing_only_returns_active_clinics(): void
    {
        $active = $this->createClinic();

        $this->createClinic([
            'code' => 'BMD-TEST-002',
            'is_active' => false,
        ]);

        $this->getJson('/api/v1/clinics')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $active->id);
    }

    public function test_public_listing_can_filter_by_city(): void
    {
        $clinic = $this->createClinic();

        $this->createClinic([
            'code' => 'BMD-TEST-002',
            'city' => 'Mysuru',
        ]);

        $this->getJson('/api/v1/clinics?city=Bengaluru')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $clinic->id);
    }

    public function test_admin_listing_includes_inactive_clinics(): void
    {
        $this->authenticateAs('admin');

        $this->createClinic();

        $this->createClinic([
            'code' => 'BMD-TEST-002',
            'is_active' => false,
        ]);

        $this->getJson('/api/v1/admin/clinics')
            ->assertOk()
            ->assertJsonCount(2, 'data');
    }

    public function test_admin_can_deactivate_and_reactivate_clinic(): void
    {
        $this->authenticateAs('admin');
        $clinic = $this->createClinic();

        $this->patchJson(
            "/api/v1/admin/clinics/{$clinic->id}/deactivate"
        )
            ->assertOk()
            ->assertJsonPath('data.is_active', false);

        $this->getJson("/api/v1/clinics/{$clinic->id}")
            ->assertNotFound();

        $this->getJson("/api/v1/admin/clinics/{$clinic->id}")
            ->assertOk()
            ->assertJsonPath('data.is_active', false);

        $this->assertDatabaseCount('clinics', 1);

        $this->patchJson("/api/v1/admin/clinics/{$clinic->id}", [
            'is_active' => true,
        ])
            ->assertOk()
            ->assertJsonPath('data.is_active', true);

        $this->getJson("/api/v1/clinics/{$clinic->id}")
            ->assertOk();
    }

    public function test_missing_clinic_returns_not_found(): void
    {
        $this->getJson('/api/v1/clinics/999999')
            ->assertNotFound();
    }

    public static function unauthorizedAccessCases(): array
    {
        $cases = [];

        $operations = [
            'list' => ['GET', '/api/v1/admin/clinics'],
            'view' => ['GET', '/api/v1/admin/clinics/{id}'],
            'create' => ['POST', '/api/v1/admin/clinics'],
            'update' => ['PATCH', '/api/v1/admin/clinics/{id}'],
            'deactivate' => [
                'PATCH',
                '/api/v1/admin/clinics/{id}/deactivate',
            ],
        ];

        foreach (['guest', 'patient', 'doctor'] as $role) {
            foreach ($operations as $name => [$method, $path]) {
                $cases["{$role}-{$name}"] = [
                    $role,
                    $method,
                    $path,
                    $role === 'guest' ? 401 : 403,
                ];
            }
        }

        return $cases;
    }

    #[DataProvider('unauthorizedAccessCases')]
    public function test_unauthorized_clinic_access_is_rejected(
        string $role,
        string $method,
        string $path,
        int $expectedStatus
    ): void {
        $clinic = $this->createClinic();

        if ($role !== 'guest') {
            $this->authenticateAs($role);
        }

        $path = str_replace('{id}', (string) $clinic->id, $path);

        $this->json($method, $path)
            ->assertStatus($expectedStatus);

        $this->assertDatabaseCount('clinics', 1);

        $this->assertDatabaseHas('clinics', [
            'id' => $clinic->id,
            'is_active' => true,
        ]);
    }
}

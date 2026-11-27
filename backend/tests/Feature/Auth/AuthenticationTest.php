<?php

namespace Tests\Feature\Auth;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use PHPUnit\Framework\Attributes\DataProvider;
use Tests\TestCase;

class AuthenticationTest extends TestCase
{
    use RefreshDatabase;

    public function createApplication()
    {
        $app = parent::createApplication();

        if (
            !$app->environment('testing') ||
            $app['config']->get('database.default') !== 'sqlite' ||
            $app['config']->get('database.connections.sqlite.database') !== ':memory:' ||
            !empty($app['config']->get('database.connections.sqlite.url'))
        ) {
            throw new \RuntimeException(
                'Tests require an isolated SQLite in-memory database.'
            );
        }

        return $app;
    }

    private function registrationData(): array
    {
        return [
            'name' => 'Test Patient',
            'email' => 'patient@example.com',
            'password' => 'SecureTest@2026',
            'password_confirmation' => 'SecureTest@2026',
        ];
    }

    public function test_patient_can_register(): void
    {
        $this->postJson('/api/v1/auth/register', $this->registrationData())
            ->assertCreated()
            ->assertJsonPath('user.role', 'patient');

        $user = User::where('email', 'patient@example.com')->firstOrFail();

        $this->assertTrue(
            Hash::check('SecureTest@2026', $user->password)
        );

        $this->assertNotSame('SecureTest@2026', $user->password);
    }

    public function test_duplicate_email_is_rejected(): void
    {
        User::factory()->create([
            'email' => 'patient@example.com',
        ]);

        $this->postJson('/api/v1/auth/register', $this->registrationData())
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['email']);
    }

    public function test_weak_password_is_rejected(): void
    {
        $data = $this->registrationData();

        $data['password'] = '123';
        $data['password_confirmation'] = '123';

        $this->postJson('/api/v1/auth/register', $data)
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['password']);
    }

    public function test_password_confirmation_is_required(): void
    {
        $data = $this->registrationData();

        $data['password_confirmation'] = 'DifferentPassword';

        $this->postJson('/api/v1/auth/register', $data)
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['password']);
    }

    public function test_public_registration_cannot_assign_admin_role(): void
    {
        $data = $this->registrationData();
        $data['role'] = 'admin';

        $this->postJson('/api/v1/auth/register', $data)
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['role']);

        $this->assertDatabaseMissing('users', [
            'email' => $data['email'],
        ]);
    }

    public function test_user_can_login(): void
    {
        $user = User::factory()->create([
            'password' => 'SecureTest@2026',
        ]);

        $this->postJson('/api/v1/auth/login', [
            'email' => $user->email,
            'password' => 'SecureTest@2026',
        ])
            ->assertOk()
            ->assertJsonStructure([
                'token',
                'token_type',
                'expires_at',
                'user' => ['id', 'name', 'email', 'role'],
            ])
            ->assertJsonPath('token_type', 'Bearer')
            ->assertJsonPath('user.id', $user->id);

        $this->assertDatabaseCount('personal_access_tokens', 1);
    }

    public function test_invalid_credentials_are_rejected(): void
    {
        $user = User::factory()->create();

        $this->postJson('/api/v1/auth/login', [
            'email' => $user->email,
            'password' => 'IncorrectPassword',
        ])->assertUnauthorized();

        $this->assertDatabaseCount('personal_access_tokens', 0);
    }

    public function test_unauthenticated_user_cannot_access_protected_api(): void
    {
        $this->getJson('/api/user')
            ->assertUnauthorized();
    }

    public function test_authenticated_user_can_access_protected_api(): void
    {
        $user = User::factory()->create();

        $token = $user->createToken('test-token')->plainTextToken;

        $this->withToken($token)
            ->getJson('/api/user')
            ->assertOk()
            ->assertJsonPath('id', $user->id)
            ->assertJsonMissingPath('password');
    }

    public function test_logout_revokes_current_token(): void
    {
        $user = User::factory()->create();

        $token = $user->createToken('test-token')->plainTextToken;

        $this->withToken($token)
            ->postJson('/api/v1/auth/logout')
            ->assertOk();

        $this->assertDatabaseCount('personal_access_tokens', 0);

        $this->app['auth']->forgetGuards();

        $this->withToken($token)
            ->getJson('/api/user')
            ->assertUnauthorized();
    }

    #[DataProvider('rolePermissions')]
    public function test_role_based_dashboard_access(
        string $userRole,
        string $dashboardRole,
        int $expectedStatus
    ): void {
        $user = User::factory()->create();

        $user->role = $userRole;
        $user->save();

        $token = $user->createToken('test-token')->plainTextToken;

        $this->withToken($token)
            ->getJson("/api/v1/{$dashboardRole}/dashboard")
            ->assertStatus($expectedStatus);
    }

    public static function rolePermissions(): array
    {
        return [
            'patient to patient' => ['patient', 'patient', 200],
            'patient to doctor' => ['patient', 'doctor', 403],
            'patient to admin' => ['patient', 'admin', 403],
            'doctor to patient' => ['doctor', 'patient', 403],
            'doctor to doctor' => ['doctor', 'doctor', 200],
            'doctor to admin' => ['doctor', 'admin', 403],
            'admin to patient' => ['admin', 'patient', 403],
            'admin to doctor' => ['admin', 'doctor', 403],
            'admin to admin' => ['admin', 'admin', 200],
        ];
    }
}

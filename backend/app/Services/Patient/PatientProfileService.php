<?php

namespace App\Services\Patient;

use App\Models\Patient;
use App\Models\User;
use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;
use RuntimeException;

final class PatientProfileService
{
    private const MAX_UHID_RETRIES = 5;

    public function __construct(
        private readonly UhidGenerator $uhidGenerator
    ) {
    }

    public function find(User $user): ?Patient
    {
        abort_unless($user->isPatient(), 403);

        $patient = $user->patient()->first();

        if ($patient !== null) {
            abort_unless(
                $patient->isActive(),
                403,
                'Your patient profile is inactive.'
            );
        }

        return $patient;
    }

    public function create(User $user, array $data): Patient
    {
        abort_unless($user->isPatient(), 403);

        for ($attempt = 0; $attempt < self::MAX_UHID_RETRIES; $attempt++) {
            $uhid = null;

            try {
                return DB::transaction(function () use (
                    $user,
                    $data,
                    &$uhid
                ) {
                    $account = User::query()
                        ->lockForUpdate()
                        ->findOrFail($user->getKey());

                    abort_unless($account->isPatient(), 403);

                    if ($account->patient()->exists()) {
                        throw ValidationException::withMessages([
                            'profile' => [
                                'A patient profile already exists for this account.',
                            ],
                        ]);
                    }

                    $uhid = $this->uhidGenerator->generate();

                    $patient = new Patient();

                    $patient->fill($data);
                    $patient->user_id = $account->getKey();
                    $patient->uhid = $uhid;
                    $patient->is_active = true;
                    $patient->registered_at = now();

                    $patient->save();

                    return $patient->refresh();
                }, 3);
            } catch (UniqueConstraintViolationException $exception) {
                if ($user->patient()->exists()) {
                    throw ValidationException::withMessages([
                        'profile' => [
                            'A patient profile already exists for this account.',
                        ],
                    ]);
                }

                if (Patient::query()
                    ->where('phone', $data['phone'])
                    ->exists()) {
                    throw ValidationException::withMessages([
                        'phone' => [
                            'This phone number is already registered.',
                        ],
                    ]);
                }

                if ($uhid !== null && Patient::query()
                    ->where('uhid', $uhid)
                    ->exists()) {
                    continue;
                }

                throw $exception;
            }
        }

        throw new RuntimeException(
            'Unable to allocate a unique patient identifier.'
        );
    }

    public function update(User $user, array $data): Patient
    {
        abort_unless($user->isPatient(), 403);

        try {
            return DB::transaction(function () use ($user, $data) {
                $account = User::query()
                    ->lockForUpdate()
                    ->findOrFail($user->getKey());

                abort_unless($account->isPatient(), 403);

                $patient = $account->patient()
                    ->lockForUpdate()
                    ->firstOrFail();

                abort_unless(
                    $patient->isActive(),
                    403,
                    'Your patient profile is inactive.'
                );

                $patient->fill($data);
                $patient->save();

                return $patient->refresh();
            }, 3);
        } catch (UniqueConstraintViolationException $exception) {
            if (isset($data['phone']) && Patient::query()
                ->where('phone', $data['phone'])
                ->where('user_id', '!=', $user->getKey())
                ->exists()) {
                throw ValidationException::withMessages([
                    'phone' => [
                        'This phone number is already registered.',
                    ],
                ]);
            }

            throw $exception;
        }
    }
}

<?php

namespace App\Services\Patient;

use App\Models\Patient;
use RuntimeException;

final class UhidGenerator
{
    private const PREFIX = 'BMD';

    private const MAX_ATTEMPTS = 20;

    public function generate(): string
    {
        for ($attempt = 0; $attempt < self::MAX_ATTEMPTS; $attempt++) {
            $uhid = self::PREFIX . random_int(100000000, 999999999);

            if (! Patient::query()->where('uhid', $uhid)->exists()) {
                return $uhid;
            }
        }

        throw new RuntimeException(
            'Unable to generate a unique patient identifier.'
        );
    }
}

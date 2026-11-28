<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('doctor_schedules', function (Blueprint $table) {
            $table->id();

            $table->foreignId('doctor_id')
                ->constrained('doctors')
                ->restrictOnDelete();

            $table->foreignId('clinic_id')
                ->constrained('clinics')
                ->restrictOnDelete();

            // ISO weekday: Monday = 1, Sunday = 7.
            $table->unsignedTinyInteger('day_of_week');

            // Working hours in the clinic's local timezone.
            $table->time('start_time');
            $table->time('end_time');

            // Consultation duration in minutes.
            $table->unsignedSmallInteger('slot_duration')
                ->default(30);

            // Schedule validity period.
            $table->date('effective_from');
            $table->date('effective_until')->nullable();

            $table->boolean('is_active')->default(true);

            $table->timestamps();

            // Doctor availability and conflict lookup.
            $table->index(
                ['doctor_id', 'day_of_week', 'is_active'],
                'doctor_schedule_availability_idx'
            );

            // Clinic-specific schedule lookup.
            $table->index(
                ['clinic_id', 'day_of_week', 'is_active'],
                'clinic_schedule_availability_idx'
            );

            // Schedule validity lookup.
            $table->index(
                ['doctor_id', 'effective_from', 'effective_until'],
                'doctor_schedule_validity_idx'
            );

            // Prevent identical schedule definitions.
            $table->unique(
                [
                    'doctor_id',
                    'clinic_id',
                    'day_of_week',
                    'start_time',
                    'end_time',
                    'effective_from',
                ],
                'doctor_schedule_definition_unique'
            );
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('doctor_schedules');
    }
};
<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('appointment_slots', function (Blueprint $table) {
            $table->id();

            $table->foreignId('doctor_schedule_id')
                ->constrained('doctor_schedules')
                ->restrictOnDelete();

            $table->foreignId('doctor_id')
                ->constrained('doctors')
                ->restrictOnDelete();

            $table->foreignId('clinic_id')
                ->constrained('clinics')
                ->restrictOnDelete();

            // Appointment timestamps stored in UTC.
            $table->dateTime('start_at');
            $table->dateTime('end_at');

            // Slot lifecycle.
            $table->enum('status', [
                'available',
                'booked',
                'blocked',
            ])->default('available');

            $table->string('blocked_reason', 255)
                ->nullable();

            $table->timestamps();

            // Prevent duplicate doctor slots across all clinics.
            $table->unique(
                ['doctor_id', 'start_at'],
                'doctor_slot_start_unique'
            );

            // Public availability lookup.
            $table->index(
                ['doctor_id', 'clinic_id', 'status', 'start_at'],
                'doctor_slot_availability_idx'
            );

            // Clinic scheduling lookup.
            $table->index(
                ['clinic_id', 'status', 'start_at'],
                'clinic_slot_availability_idx'
            );

            // Schedule-generated slot lookup.
            $table->index(
                ['doctor_schedule_id', 'start_at'],
                'schedule_slot_lookup_idx'
            );

            // Doctor time-overlap lookup.
            $table->index(
                ['doctor_id', 'start_at', 'end_at'],
                'doctor_slot_overlap_idx'
            );
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('appointment_slots');
    }
};
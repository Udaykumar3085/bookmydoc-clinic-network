<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::create('patients', function (Blueprint $table) {
            $table->id();

            // Each patient belongs to one registered account.
            $table->foreignId('user_id')
                ->unique()
                ->constrained('users')
                ->restrictOnDelete();

            // Unique patient identification number.
            $table->string('uhid', 12)->unique();

            // Personal information.
            $table->string('full_name', 150);
            $table->date('dob');

            $table->enum('gender', [
                'M',
                'F',
                'Other',
            ]);

            // Contact information.
            $table->string('phone', 15)->unique();
            $table->text('address')->nullable();

            // Optional basic health information.
            $table->string('blood_group', 5)->nullable();

            // Profile lifecycle.
            $table->boolean('is_active')->default(true);
            $table->timestamp('registered_at')->useCurrent();

            $table->timestamps();

            // Search and administrative indexes.
            $table->index(
                ['is_active', 'full_name'],
                'patients_active_name_idx'
            );

            $table->index(
                'registered_at',
                'patients_registration_idx'
            );
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('patients');
    }
};
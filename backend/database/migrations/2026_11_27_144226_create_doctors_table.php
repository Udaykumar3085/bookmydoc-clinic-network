<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('doctors', function (Blueprint $table) {
            $table->id();

            $table->foreignId('user_id')
                ->nullable()
                ->unique()
                ->constrained('users')
                ->nullOnDelete();

            $table->string('reg_no', 20)->unique();
            $table->string('name', 150);
            $table->string('specialisation', 100);
            $table->string('department', 100);
            $table->string('qualification', 255)->nullable();
            $table->unsignedSmallInteger('experience_years')->default(0);
            $table->decimal('consultation_fee', 8, 2);
            $table->json('availability_schedule')->nullable();
            $table->text('bio')->nullable();
            $table->boolean('is_active')->default(true);

            $table->timestamps();

            $table->index(['is_active', 'department']);
            $table->index(['is_active', 'specialisation']);
            $table->index('name');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('doctors');
    }
};

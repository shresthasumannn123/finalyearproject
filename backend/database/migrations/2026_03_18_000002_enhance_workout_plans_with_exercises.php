<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // Redesign workout_plans to be a template with multiple days
        Schema::table('workout_plans', function (Blueprint $table) {
            // Add fields for recurring plans
            $table->enum('frequency', ['once', 'weekly', 'daily'])->default('weekly')->after('status');
            $table->json('active_days')->nullable()->after('frequency'); // ["Monday", "Wednesday", "Friday"]
            $table->date('plan_start_date')->nullable()->after('active_days');
            $table->date('plan_end_date')->nullable()->after('plan_start_date');
            $table->boolean('is_active')->default(true)->after('plan_end_date');
        });

        // Create workout_plan_days table for day-by-day exercises
        Schema::create('workout_plan_days', function (Blueprint $table) {
            $table->id();
            $table->foreignId('workout_plan_id')->constrained('workout_plans')->cascadeOnDelete();
            $table->string('day_name'); // Monday, Tuesday, etc.
            $table->integer('day_order')->default(1);
            $table->text('notes')->nullable();
            $table->timestamps();
        });

        // Create exercises table
        Schema::create('exercises', function (Blueprint $table) {
            $table->id();
            $table->foreignId('workout_plan_day_id')->constrained('workout_plan_days')->cascadeOnDelete();
            $table->string('exercise_name');
            $table->integer('sets')->default(3);
            $table->integer('reps')->default(10);
            $table->decimal('weight_kg', 8, 2)->nullable();
            $table->text('notes')->nullable();
            $table->integer('order')->default(1);
            $table->timestamps();
        });

        // Create member_workout_completion table to track what member did
        Schema::create('member_workout_completions', function (Blueprint $table) {
            $table->id();
            $table->foreignId('member_id')->constrained('users')->cascadeOnDelete();
            $table->foreignId('exercise_id')->constrained('exercises')->cascadeOnDelete();
            $table->date('completion_date');
            $table->integer('sets_completed')->default(0);
            $table->integer('reps_completed')->default(0);
            $table->decimal('weight_used_kg', 8, 2)->nullable();
            $table->text('notes')->nullable();
            $table->enum('status', ['skipped', 'partial', 'completed'])->default('partial');
            $table->timestamps();

            $table->unique(['member_id', 'exercise_id', 'completion_date'], 'mwc_unique');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('member_workout_completions');
        Schema::dropIfExists('exercises');
        Schema::dropIfExists('workout_plan_days');

        Schema::table('workout_plans', function (Blueprint $table) {
            $table->dropColumn(['frequency', 'active_days', 'plan_start_date', 'plan_end_date', 'is_active']);
        });
    }
};

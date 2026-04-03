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
        // Add max_clients and experience to users table for trainers
        Schema::table('users', function (Blueprint $table) {
            if (!Schema::hasColumn('users', 'max_clients')) {
                $table->integer('max_clients')->default(20)->after('specialization');
            }
            if (!Schema::hasColumn('users', 'experience')) {
                $table->string('experience')->nullable()->after('specialization');
            }
        });

        // Add sessions to membership_plans table
        Schema::table('membership_plans', function (Blueprint $table) {
            if (!Schema::hasColumn('membership_plans', 'sessions')) {
                $table->integer('sessions')->default(8)->after('duration_days');
            }
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('users', function (Blueprint $table) {
            if (Schema::hasColumn('users', 'max_clients')) {
                $table->dropColumn('max_clients');
            }
            if (Schema::hasColumn('users', 'experience')) {
                $table->dropColumn('experience');
            }
        });

        Schema::table('membership_plans', function (Blueprint $table) {
            if (Schema::hasColumn('membership_plans', 'sessions')) {
                $table->dropColumn('sessions');
            }
        });
    }
};

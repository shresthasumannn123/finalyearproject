<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('user_memberships', function (Blueprint $table) {
            $table->integer('total_sessions')->default(12)->after('status'); // 12 sessions per month typical
            $table->integer('sessions_used')->default(0)->after('total_sessions');
            $table->timestamp('last_checkin_date')->nullable()->after('sessions_used');
        });

        Schema::table('membership_plans', function (Blueprint $table) {
            $table->integer('default_sessions')->default(12)->after('duration_days');
        });

        Schema::table('users', function (Blueprint $table) {
            if (!Schema::hasColumn('users', 'max_clients')) {
                $table->integer('max_clients')->default(20)->after('specialization'); // For trainers
            }
        });
    }

    public function down(): void
    {
        Schema::table('user_memberships', function (Blueprint $table) {
            $table->dropColumn(['total_sessions', 'sessions_used', 'last_checkin_date']);
        });

        Schema::table('membership_plans', function (Blueprint $table) {
            $table->dropColumn('default_sessions');
        });

        Schema::table('users', function (Blueprint $table) {
            if (Schema::hasColumn('users', 'max_clients')) {
                $table->dropColumn('max_clients');
            }
        });
    }
};

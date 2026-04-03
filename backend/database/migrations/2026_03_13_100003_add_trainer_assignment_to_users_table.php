<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // Add trainer_id to users table so admin can assign a trainer to a member
        Schema::table('users', function (Blueprint $table) {
            $table->foreignId('trainer_id')->nullable()->after('role')->constrained('users')->nullOnDelete();
            $table->string('address')->nullable()->after('phone');
            $table->string('experience')->nullable()->after('specialization');
            $table->date('join_date')->nullable()->after('address');
        });
    }

    public function down(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->dropForeign(['trainer_id']);
            $table->dropColumn(['trainer_id', 'address', 'experience', 'join_date']);
        });
    }
};

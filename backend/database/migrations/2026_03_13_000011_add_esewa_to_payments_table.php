<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    public function up(): void
    {
        DB::statement("ALTER TABLE payments MODIFY COLUMN payment_method ENUM('cash', 'card', 'bank_transfer', 'upi', 'esewa') DEFAULT 'cash'");

        Schema::table('payments', function (Blueprint $table) {
            $table->string('esewa_ref_id')->nullable()->after('transaction_id');
        });
    }

    public function down(): void
    {
        DB::statement("ALTER TABLE payments MODIFY COLUMN payment_method ENUM('cash', 'card', 'bank_transfer', 'upi') DEFAULT 'cash'");

        Schema::table('payments', function (Blueprint $table) {
            $table->dropColumn('esewa_ref_id');
        });
    }
};

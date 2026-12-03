<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::create('krs', function (Blueprint $table) {
            $table->id('id_krs');
            $table->foreignId('id_mahasiswa')
                ->constrained('mahasiswa', 'id_mahasiswa')
                ->restrictOnDelete();
            $table->foreignId('id_periode')
                ->constrained('periode', 'id_periode')
                ->restrictOnDelete();
            $table->smallInteger('total_sks')->default(0);
            $table->timestamps();

            $table->unique(['id_mahasiswa', 'id_periode'], 'uk_krs_mahasiswa_periode');
            $table->index('id_periode');
        });

        if (DB::getDriverName() === 'pgsql') {
            DB::statement('ALTER TABLE krs ADD CONSTRAINT chk_krs_total_sks CHECK (total_sks >= 0)');
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('krs');
    }
};

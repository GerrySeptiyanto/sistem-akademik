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
        Schema::create('periode', function (Blueprint $table) {
            $table->id('id_periode');
            $table->string('tahun_ajaran', 20);
            $table->string('semester', 20);
            $table->boolean('status_aktif')->default(false);
            $table->smallInteger('max_sks');
            $table->timestamp('krs_buka');
            $table->timestamp('krs_tutup');
            $table->timestamps();

            $table->unique(['tahun_ajaran', 'semester'], 'uk_periode_tahun_semester');
        });

        DB::statement('CREATE UNIQUE INDEX uk_periode_satu_aktif ON periode (status_aktif) WHERE status_aktif = true');

        if (DB::getDriverName() === 'pgsql') {
            DB::statement("ALTER TABLE periode ADD CONSTRAINT chk_periode_semester CHECK (semester IN ('ganjil', 'genap', 'antara'))");
            DB::statement('ALTER TABLE periode ADD CONSTRAINT chk_periode_max_sks CHECK (max_sks > 0)');
            DB::statement('ALTER TABLE periode ADD CONSTRAINT chk_periode_jadwal_krs CHECK (krs_tutup > krs_buka)');
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('periode');
    }
};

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
        Schema::create('absensi', function (Blueprint $table) {
            $table->id('id_absensi');
            $table->foreignId('id_krs_detail')
                ->constrained('krs_detail', 'id_krs_detail')
                ->restrictOnDelete();
            $table->foreignId('id_pertemuan')
                ->constrained('pertemuan', 'id_pertemuan')
                ->restrictOnDelete();
            $table->string('status', 20);
            $table->timestamps();

            $table->unique(['id_krs_detail', 'id_pertemuan'], 'uk_absensi_peserta_pertemuan');
            $table->index('id_pertemuan');
        });

        if (DB::getDriverName() === 'pgsql') {
            DB::statement("ALTER TABLE absensi ADD CONSTRAINT chk_absensi_status CHECK (status IN ('hadir', 'izin', 'sakit', 'alpha'))");
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('absensi');
    }
};

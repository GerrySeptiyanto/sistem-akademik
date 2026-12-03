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
        Schema::create('krs_detail', function (Blueprint $table) {
            $table->id('id_krs_detail');
            $table->foreignId('id_krs')
                ->constrained('krs', 'id_krs')
                ->restrictOnDelete();
            $table->foreignId('id_kelas')
                ->constrained('kelas', 'id_kelas')
                ->restrictOnDelete();
            $table->foreignId('id_matakuliah')
                ->constrained('matakuliah', 'id_matakuliah')
                ->restrictOnDelete();
            $table->timestamp('tanggal_ambil')->useCurrent();
            $table->string('status', 20)->default('aktif');
            $table->timestamp('tanggal_batal')->nullable();
            $table->timestamps();

            // Menjamin id_matakuliah pada KRS_DETAIL selalu cocok dengan matakuliah milik kelas.
            $table->foreign(['id_kelas', 'id_matakuliah'], 'fk_krs_detail_kelas_matakuliah')
                ->references(['id_kelas', 'id_matakuliah'])
                ->on('kelas')
                ->restrictOnDelete();

            $table->index(['id_krs', 'status']);
            $table->index(['id_kelas', 'status']);
            $table->index('id_matakuliah');
        });

        // Satu mata kuliah hanya boleh diambil aktif satu kali dalam satu KRS (BR-05),
        // namun tetap mendukung riwayat pembatalan / drop (UC-M02, BR-06).
        DB::statement("CREATE UNIQUE INDEX uk_krs_detail_krs_matakuliah_aktif ON krs_detail (id_krs, id_matakuliah) WHERE status <> 'batal'");

        if (DB::getDriverName() === 'pgsql') {
            DB::statement("ALTER TABLE krs_detail ADD CONSTRAINT chk_krs_detail_status CHECK (status IN ('aktif', 'batal'))");
            DB::statement("ALTER TABLE krs_detail ADD CONSTRAINT chk_krs_detail_tanggal_batal CHECK (status = 'batal' OR tanggal_batal IS NULL)");
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('krs_detail');
    }
};

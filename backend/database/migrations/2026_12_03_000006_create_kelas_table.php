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
        Schema::create('kelas', function (Blueprint $table) {
            $table->id('id_kelas');
            $table->foreignId('id_matakuliah')
                ->constrained('matakuliah', 'id_matakuliah')
                ->restrictOnDelete();
            $table->foreignId('id_dosen')
                ->constrained('dosen', 'id_dosen')
                ->restrictOnDelete();
            $table->foreignId('id_periode')
                ->constrained('periode', 'id_periode')
                ->restrictOnDelete();
            $table->string('nama_kelas', 20);
            $table->string('hari', 20);
            $table->time('jam_mulai');
            $table->time('jam_selesai');
            $table->string('ruangan', 50);
            $table->integer('kuota');
            $table->integer('jumlah_terisi')->default(0);
            $table->timestamps();

            $table->unique(['id_matakuliah', 'id_periode', 'nama_kelas'], 'uk_kelas_mk_periode_nama');
            $table->unique(['id_kelas', 'id_matakuliah'], 'uk_kelas_id_matakuliah');
            $table->index(['id_periode', 'hari']);
            $table->index('id_dosen');
        });

        if (DB::getDriverName() === 'pgsql') {
            DB::statement('ALTER TABLE kelas ADD CONSTRAINT chk_kelas_jam CHECK (jam_selesai > jam_mulai)');
            DB::statement('ALTER TABLE kelas ADD CONSTRAINT chk_kelas_kuota CHECK (kuota > 0)');
            DB::statement('ALTER TABLE kelas ADD CONSTRAINT chk_kelas_jumlah_terisi CHECK (jumlah_terisi >= 0 AND jumlah_terisi <= kuota)');
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('kelas');
    }
};

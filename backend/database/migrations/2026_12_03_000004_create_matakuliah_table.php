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
        Schema::create('matakuliah', function (Blueprint $table) {
            $table->id('id_matakuliah');
            $table->foreignId('id_prodi')
                ->constrained('prodi', 'id_prodi')
                ->restrictOnDelete();
            $table->string('kode_matakuliah', 20)->unique();
            $table->string('nama_matakuliah', 150);
            $table->smallInteger('sks');
            $table->smallInteger('semester_standar');
            $table->timestamps();

            $table->index('id_prodi');
        });

        if (DB::getDriverName() === 'pgsql') {
            DB::statement('ALTER TABLE matakuliah ADD CONSTRAINT chk_matakuliah_sks CHECK (sks > 0)');
            DB::statement('ALTER TABLE matakuliah ADD CONSTRAINT chk_matakuliah_semester_standar CHECK (semester_standar > 0)');
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('matakuliah');
    }
};

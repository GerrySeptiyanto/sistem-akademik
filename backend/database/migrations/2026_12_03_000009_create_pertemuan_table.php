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
        Schema::create('pertemuan', function (Blueprint $table) {
            $table->id('id_pertemuan');
            $table->foreignId('id_kelas')
                ->constrained('kelas', 'id_kelas')
                ->restrictOnDelete();
            $table->smallInteger('pertemuan_ke');
            $table->date('tanggal');
            $table->timestamps();

            $table->unique(['id_kelas', 'pertemuan_ke'], 'uk_pertemuan_kelas_ke');
        });

        if (DB::getDriverName() === 'pgsql') {
            DB::statement('ALTER TABLE pertemuan ADD CONSTRAINT chk_pertemuan_ke CHECK (pertemuan_ke > 0)');
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('pertemuan');
    }
};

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
        Schema::create('nilai', function (Blueprint $table) {
            $table->id('id_nilai');
            $table->foreignId('id_krs_detail')
                ->unique()
                ->constrained('krs_detail', 'id_krs_detail')
                ->restrictOnDelete();
            $table->decimal('nilai_tugas', 5, 2);
            $table->decimal('nilai_uts', 5, 2);
            $table->decimal('nilai_uas', 5, 2);
            $table->decimal('nilai_akhir', 5, 2);
            $table->string('nilai_huruf', 5);
            $table->decimal('bobot_mutu', 3, 2);
            $table->timestamps();
        });

        if (DB::getDriverName() === 'pgsql') {
            DB::statement('ALTER TABLE nilai ADD CONSTRAINT chk_nilai_tugas CHECK (nilai_tugas >= 0 AND nilai_tugas <= 100)');
            DB::statement('ALTER TABLE nilai ADD CONSTRAINT chk_nilai_uts CHECK (nilai_uts >= 0 AND nilai_uts <= 100)');
            DB::statement('ALTER TABLE nilai ADD CONSTRAINT chk_nilai_uas CHECK (nilai_uas >= 0 AND nilai_uas <= 100)');
            DB::statement('ALTER TABLE nilai ADD CONSTRAINT chk_nilai_akhir CHECK (nilai_akhir >= 0 AND nilai_akhir <= 100)');
            DB::statement('ALTER TABLE nilai ADD CONSTRAINT chk_nilai_bobot_mutu CHECK (bobot_mutu >= 0)');
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('nilai');
    }
};

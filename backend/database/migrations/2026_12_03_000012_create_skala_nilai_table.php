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
        Schema::create('skala_nilai', function (Blueprint $table) {
            $table->id('id_skala');
            $table->decimal('nilai_min', 5, 2);
            $table->decimal('nilai_max', 5, 2);
            $table->string('nilai_huruf', 5)->unique();
            $table->decimal('bobot_mutu', 3, 2);
            $table->timestamps();

            $table->index(['nilai_min', 'nilai_max']);
        });

        if (DB::getDriverName() === 'pgsql') {
            DB::statement('ALTER TABLE skala_nilai ADD CONSTRAINT chk_skala_nilai_min CHECK (nilai_min >= 0 AND nilai_min <= 100)');
            DB::statement('ALTER TABLE skala_nilai ADD CONSTRAINT chk_skala_nilai_max CHECK (nilai_max >= nilai_min AND nilai_max <= 100)');
            DB::statement('ALTER TABLE skala_nilai ADD CONSTRAINT chk_skala_bobot_mutu CHECK (bobot_mutu >= 0)');
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('skala_nilai');
    }
};

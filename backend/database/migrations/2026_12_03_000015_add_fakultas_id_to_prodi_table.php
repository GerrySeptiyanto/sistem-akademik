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
        Schema::table('prodi', function (Blueprint $table) {
            $table->foreignId('fakultas_id')
                ->nullable()
                ->constrained('fakultas', 'id')
                ->restrictOnDelete();

            $table->index('fakultas_id', 'idx_prodi_fakultas_id');
        });

        // Kaitkan data prodi yang sudah ada ke fakultas default sebelum kolom dijadikan NOT NULL.
        if (DB::table('prodi')->whereNull('fakultas_id')->exists()) {
            $fakultasId = DB::table('fakultas')
                ->where('kode_fakultas', 'FTI')
                ->value('id');

            if ($fakultasId === null) {
                $now = now();
                $fakultasId = DB::table('fakultas')->insertGetId([
                    'kode_fakultas' => 'FTI',
                    'nama_fakultas' => 'Fakultas Teknologi Informasi',
                    'created_at' => $now,
                    'updated_at' => $now,
                ]);
            }

            DB::table('prodi')
                ->whereNull('fakultas_id')
                ->update(['fakultas_id' => $fakultasId]);
        }

        Schema::table('prodi', function (Blueprint $table) {
            $table->foreignId('fakultas_id')->nullable(false)->change();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('prodi', function (Blueprint $table) {
            $table->dropForeign(['fakultas_id']);
            $table->dropIndex('idx_prodi_fakultas_id');
            $table->dropColumn('fakultas_id');
        });
    }
};

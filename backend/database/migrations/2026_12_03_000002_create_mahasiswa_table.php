<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::create('mahasiswa', function (Blueprint $table) {
            $table->id('id_mahasiswa');
            $table->foreignId('id_user')
                ->unique()
                ->constrained('users', 'id_user')
                ->restrictOnDelete();
            $table->foreignId('id_prodi')
                ->constrained('prodi', 'id_prodi')
                ->restrictOnDelete();
            $table->string('nim', 20)->unique();
            $table->string('nama', 100);
            $table->timestamps();

            $table->index('id_prodi');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('mahasiswa');
    }
};

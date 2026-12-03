<?php

namespace Database\Seeders;

use App\Models\Fakultas;
use Illuminate\Database\Seeder;

class FakultasSeeder extends Seeder
{
    /**
     * Seed data fakultas awal.
     */
    public function run(): void
    {
        $fakultasList = [
            ['kode_fakultas' => 'FTI', 'nama_fakultas' => 'Fakultas Teknologi Informasi'],
            ['kode_fakultas' => 'FEB', 'nama_fakultas' => 'Fakultas Ekonomika dan Bisnis'],
        ];

        foreach ($fakultasList as $fakultas) {
            Fakultas::updateOrCreate(
                ['kode_fakultas' => $fakultas['kode_fakultas']],
                ['nama_fakultas' => $fakultas['nama_fakultas']]
            );
        }
    }
}

<?php

namespace Database\Seeders;

use App\Models\Fakultas;
use App\Models\Prodi;
use Illuminate\Database\Seeder;

class ProdiSeeder extends Seeder
{
    /**
     * Seed data program studi awal.
     */
    public function run(): void
    {
        $fakultasTi = Fakultas::where('kode_fakultas', 'FTI')->firstOrFail();

        $prodiList = [
            ['kode_prodi' => 'TI', 'nama_prodi' => 'Teknik Informatika', 'fakultas_id' => $fakultasTi->id],
            ['kode_prodi' => 'SI', 'nama_prodi' => 'Sistem Informasi', 'fakultas_id' => $fakultasTi->id],
        ];

        foreach ($prodiList as $prodi) {
            Prodi::updateOrCreate(
                ['kode_prodi' => $prodi['kode_prodi']],
                [
                    'nama_prodi' => $prodi['nama_prodi'],
                    'fakultas_id' => $prodi['fakultas_id'],
                ]
            );
        }
    }
}

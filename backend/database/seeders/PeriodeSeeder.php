<?php

namespace Database\Seeders;

use App\Models\Periode;
use Illuminate\Database\Seeder;

class PeriodeSeeder extends Seeder
{
    /**
     * Seed data periode akademik dan jadwal KRS.
     */
    public function run(): void
    {
        Periode::updateOrCreate(
            [
                'tahun_ajaran' => '2025/2026',
                'semester' => Periode::SEMESTER_GENAP,
            ],
            [
                'status_aktif' => false,
                'max_sks' => 24,
                'krs_buka' => '2026-01-10 08:00:00',
                'krs_tutup' => '2026-01-24 23:59:59',
            ]
        );

        Periode::updateOrCreate(
            [
                'tahun_ajaran' => '2026/2027',
                'semester' => Periode::SEMESTER_GANJIL,
            ],
            [
                'status_aktif' => true,
                'max_sks' => 24,
                'krs_buka' => now()->subDays(7)->startOfDay(),
                'krs_tutup' => now()->addDays(14)->endOfDay(),
            ]
        );
    }
}

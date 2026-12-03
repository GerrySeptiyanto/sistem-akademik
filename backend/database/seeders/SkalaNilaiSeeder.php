<?php

namespace Database\Seeders;

use App\Models\SkalaNilai;
use Illuminate\Database\Seeder;

class SkalaNilaiSeeder extends Seeder
{
    /**
     * Seed skala nilai standar (UC-A08, INC-02, BR-09).
     */
    public function run(): void
    {
        $skalaList = [
            ['nilai_huruf' => 'A',  'nilai_min' => 85.00, 'nilai_max' => 100.00, 'bobot_mutu' => 4.00],
            ['nilai_huruf' => 'AB', 'nilai_min' => 80.00, 'nilai_max' => 84.99,  'bobot_mutu' => 3.50],
            ['nilai_huruf' => 'B',  'nilai_min' => 70.00, 'nilai_max' => 79.99,  'bobot_mutu' => 3.00],
            ['nilai_huruf' => 'BC', 'nilai_min' => 65.00, 'nilai_max' => 69.99,  'bobot_mutu' => 2.50],
            ['nilai_huruf' => 'C',  'nilai_min' => 55.00, 'nilai_max' => 64.99,  'bobot_mutu' => 2.00],
            ['nilai_huruf' => 'D',  'nilai_min' => 40.00, 'nilai_max' => 54.99,  'bobot_mutu' => 1.00],
            ['nilai_huruf' => 'E',  'nilai_min' => 0.00,  'nilai_max' => 39.99,  'bobot_mutu' => 0.00],
        ];

        foreach ($skalaList as $item) {
            SkalaNilai::updateOrCreate(
                ['nilai_huruf' => $item['nilai_huruf']],
                [
                    'nilai_min' => $item['nilai_min'],
                    'nilai_max' => $item['nilai_max'],
                    'bobot_mutu' => $item['bobot_mutu'],
                ]
            );
        }
    }
}

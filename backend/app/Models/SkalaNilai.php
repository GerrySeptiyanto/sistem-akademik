<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;

#[Fillable(['nilai_min', 'nilai_max', 'nilai_huruf', 'bobot_mutu'])]
class SkalaNilai extends Model
{
    protected $table = 'skala_nilai';

    protected $primaryKey = 'id_skala';

    protected function casts(): array
    {
        return [
            'nilai_min' => 'decimal:2',
            'nilai_max' => 'decimal:2',
            'bobot_mutu' => 'decimal:2',
        ];
    }

    /**
     * Cari skala nilai yang sesuai untuk nilai akhir tertentu (INC-02).
     */
    public static function konversi(float $nilaiAkhir): ?self
    {
        return static::query()
            ->where('nilai_min', '<=', $nilaiAkhir)
            ->where('nilai_max', '>=', $nilaiAkhir)
            ->first();
    }
}

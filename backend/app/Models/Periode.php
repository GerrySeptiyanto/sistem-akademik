<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

#[Fillable(['tahun_ajaran', 'semester', 'status_aktif', 'max_sks', 'krs_buka', 'krs_tutup'])]
class Periode extends Model
{
    public const SEMESTER_GANJIL = 'ganjil';
    public const SEMESTER_GENAP = 'genap';
    public const SEMESTER_ANTARA = 'antara';

    protected $table = 'periode';

    protected $primaryKey = 'id_periode';

    protected function casts(): array
    {
        return [
            'status_aktif' => 'boolean',
            'max_sks' => 'integer',
            'krs_buka' => 'datetime',
            'krs_tutup' => 'datetime',
        ];
    }

    public function kelas(): HasMany
    {
        return $this->hasMany(Kelas::class, 'id_periode', 'id_periode');
    }

    public function krs(): HasMany
    {
        return $this->hasMany(Krs::class, 'id_periode', 'id_periode');
    }
}

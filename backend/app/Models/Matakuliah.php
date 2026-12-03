<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

#[Fillable(['id_prodi', 'kode_matakuliah', 'nama_matakuliah', 'sks', 'semester_standar'])]
class Matakuliah extends Model
{
    protected $table = 'matakuliah';

    protected $primaryKey = 'id_matakuliah';

    protected function casts(): array
    {
        return [
            'sks' => 'integer',
            'semester_standar' => 'integer',
        ];
    }

    public function prodi(): BelongsTo
    {
        return $this->belongsTo(Prodi::class, 'id_prodi', 'id_prodi');
    }

    public function kelas(): HasMany
    {
        return $this->hasMany(Kelas::class, 'id_matakuliah', 'id_matakuliah');
    }

    public function krsDetails(): HasMany
    {
        return $this->hasMany(KrsDetail::class, 'id_matakuliah', 'id_matakuliah');
    }
}

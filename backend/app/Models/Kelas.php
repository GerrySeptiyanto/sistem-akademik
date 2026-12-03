<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

#[Fillable([
    'id_matakuliah',
    'id_dosen',
    'id_periode',
    'nama_kelas',
    'hari',
    'jam_mulai',
    'jam_selesai',
    'ruangan',
    'kuota',
    'jumlah_terisi',
])]
class Kelas extends Model
{
    protected $table = 'kelas';

    protected $primaryKey = 'id_kelas';

    protected function casts(): array
    {
        return [
            'kuota' => 'integer',
            'jumlah_terisi' => 'integer',
        ];
    }

    public function matakuliah(): BelongsTo
    {
        return $this->belongsTo(Matakuliah::class, 'id_matakuliah', 'id_matakuliah');
    }

    public function dosen(): BelongsTo
    {
        return $this->belongsTo(Dosen::class, 'id_dosen', 'id_dosen');
    }

    public function periode(): BelongsTo
    {
        return $this->belongsTo(Periode::class, 'id_periode', 'id_periode');
    }

    public function krsDetails(): HasMany
    {
        return $this->hasMany(KrsDetail::class, 'id_kelas', 'id_kelas');
    }

    public function pertemuan(): HasMany
    {
        return $this->hasMany(Pertemuan::class, 'id_kelas', 'id_kelas');
    }
}

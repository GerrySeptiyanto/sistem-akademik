<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;

#[Fillable(['id_krs', 'id_kelas', 'id_matakuliah', 'tanggal_ambil', 'status', 'tanggal_batal'])]
class KrsDetail extends Model
{
    public const STATUS_AKTIF = 'aktif';
    public const STATUS_BATAL = 'batal';

    protected $table = 'krs_detail';

    protected $primaryKey = 'id_krs_detail';

    protected function casts(): array
    {
        return [
            'tanggal_ambil' => 'datetime',
            'tanggal_batal' => 'datetime',
        ];
    }

    public function krs(): BelongsTo
    {
        return $this->belongsTo(Krs::class, 'id_krs', 'id_krs');
    }

    public function kelas(): BelongsTo
    {
        return $this->belongsTo(Kelas::class, 'id_kelas', 'id_kelas');
    }

    public function matakuliah(): BelongsTo
    {
        return $this->belongsTo(Matakuliah::class, 'id_matakuliah', 'id_matakuliah');
    }

    public function absensi(): HasMany
    {
        return $this->hasMany(Absensi::class, 'id_krs_detail', 'id_krs_detail');
    }

    public function nilai(): HasOne
    {
        return $this->hasOne(Nilai::class, 'id_krs_detail', 'id_krs_detail');
    }
}

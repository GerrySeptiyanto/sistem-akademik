<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

#[Fillable(['id_mahasiswa', 'id_periode', 'total_sks'])]
class Krs extends Model
{
    protected $table = 'krs';

    protected $primaryKey = 'id_krs';

    protected function casts(): array
    {
        return [
            'total_sks' => 'integer',
        ];
    }

    public function mahasiswa(): BelongsTo
    {
        return $this->belongsTo(Mahasiswa::class, 'id_mahasiswa', 'id_mahasiswa');
    }

    public function periode(): BelongsTo
    {
        return $this->belongsTo(Periode::class, 'id_periode', 'id_periode');
    }

    public function krsDetails(): HasMany
    {
        return $this->hasMany(KrsDetail::class, 'id_krs', 'id_krs');
    }
}

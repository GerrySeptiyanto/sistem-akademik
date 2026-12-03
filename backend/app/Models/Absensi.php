<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

#[Fillable(['id_krs_detail', 'id_pertemuan', 'status'])]
class Absensi extends Model
{
    public const STATUS_HADIR = 'hadir';
    public const STATUS_IZIN = 'izin';
    public const STATUS_SAKIT = 'sakit';
    public const STATUS_ALPHA = 'alpha';

    protected $table = 'absensi';

    protected $primaryKey = 'id_absensi';

    public function krsDetail(): BelongsTo
    {
        return $this->belongsTo(KrsDetail::class, 'id_krs_detail', 'id_krs_detail');
    }

    public function pertemuan(): BelongsTo
    {
        return $this->belongsTo(Pertemuan::class, 'id_pertemuan', 'id_pertemuan');
    }
}

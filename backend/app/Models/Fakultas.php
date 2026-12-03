<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

#[Fillable(['kode_fakultas', 'nama_fakultas'])]
class Fakultas extends Model
{
    protected $table = 'fakultas';

    protected $primaryKey = 'id';

    public function prodi(): HasMany
    {
        return $this->hasMany(Prodi::class, 'fakultas_id', 'id');
    }
}

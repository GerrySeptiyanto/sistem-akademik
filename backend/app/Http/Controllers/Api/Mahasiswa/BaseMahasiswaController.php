<?php

namespace App\Http\Controllers\Api\Mahasiswa;

use App\Exceptions\ApiBusinessException;
use App\Http\Controllers\Controller;
use App\Models\Krs;
use App\Models\KrsDetail;
use App\Models\Mahasiswa;
use App\Models\User;
use Illuminate\Http\Request;

class BaseMahasiswaController extends Controller
{
    protected function resolveMahasiswa(Request $request): Mahasiswa
    {
        /** @var User $user */
        $user = $request->user();
        $mahasiswa = $user->mahasiswa()->with('prodi.fakultas')->first();

        if (! $mahasiswa) {
            throw new ApiBusinessException('Profil mahasiswa belum terhubung dengan akun ini.', 404);
        }

        return $mahasiswa;
    }

    /**
     * Format satu baris KrsDetail beserta informasi kelas & mata kuliah.
     *
     * @return array<string, mixed>
     */
    protected function formatKrsDetail(KrsDetail $detail, array $formattedKelas): array
    {
        return [
            ...$formattedKelas,
            'id_krs_detail' => $detail->id_krs_detail,
            'id_krs' => $detail->id_krs,
            'tanggal_ambil' => $detail->tanggal_ambil?->toISOString(),
            'status' => $detail->status,
            'tanggal_batal' => $detail->tanggal_batal?->toISOString(),
        ];
    }

    protected function getKrsForPeriode(Mahasiswa $mahasiswa, ?int $idPeriode): ?Krs
    {
        if (! $idPeriode) {
            return null;
        }

        return Krs::where('id_mahasiswa', $mahasiswa->id_mahasiswa)
            ->where('id_periode', $idPeriode)
            ->first();
    }
}

<?php

namespace App\Http\Controllers\Api\Dosen;

use App\Exceptions\ApiBusinessException;
use App\Http\Controllers\Controller;
use App\Models\Dosen;
use App\Models\Kelas;
use App\Models\KrsDetail;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Collection;

class BaseDosenController extends Controller
{
    protected function resolveDosen(Request $request): Dosen
    {
        /** @var User $user */
        $user = $request->user();
        $dosen = $user->dosen()->first();

        if (! $dosen) {
            throw new ApiBusinessException('Profil dosen belum terhubung dengan akun ini.', 404);
        }

        return $dosen;
    }

    protected function authorizeKelas(Dosen $dosen, Kelas $kelas): void
    {
        if ((int) $kelas->id_dosen !== (int) $dosen->id_dosen) {
            throw new ApiBusinessException('Anda tidak mengampu kelas ini.', 403);
        }
    }

    /**
     * Ambil daftar peserta aktif pada suatu kelas (BR-08).
     *
     * @return Collection<int, array<string, mixed>>
     */
    protected function getActivePeserta(Kelas $kelas): Collection
    {
        return KrsDetail::with(['krs.mahasiswa.prodi'])
            ->where('id_kelas', $kelas->id_kelas)
            ->where('status', KrsDetail::STATUS_AKTIF)
            ->orderBy('id_krs_detail')
            ->get()
            ->map(function (KrsDetail $detail) {
                $mhs = $detail->krs?->mahasiswa;

                return [
                    'id_krs_detail' => $detail->id_krs_detail,
                    'id_mahasiswa' => $mhs?->id_mahasiswa,
                    'nim' => $mhs?->nim ?? '-',
                    'nama' => $mhs?->nama ?? '-',
                    'nama_prodi' => $mhs?->prodi?->nama_prodi ?? '-',
                    'tanggal_ambil' => $detail->tanggal_ambil?->toISOString(),
                ];
            })
            ->sortBy('nim')
            ->values();
    }
}

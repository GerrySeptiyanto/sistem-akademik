<?php

namespace App\Services;

use App\Exceptions\ApiBusinessException;
use App\Models\Absensi;
use App\Models\Dosen;
use App\Models\Kelas;
use App\Models\KrsDetail;
use App\Models\Pertemuan;
use Illuminate\Support\Facades\DB;

class AbsensiService
{
    /**
     * Simpan atau perbarui absensi peserta aktif pada suatu pertemuan (UC-D04, BR-07, BR-08).
     *
     * @param  list<array{id_krs_detail: int, status: string}>  $records
     * @return list<array<string, mixed>>
     */
    public function simpanAbsensiPertemuan(Dosen $dosen, int $idKelas, int $idPertemuan, array $records): array
    {
        return DB::transaction(function () use ($dosen, $idKelas, $idPertemuan, $records) {
            $kelas = Kelas::find($idKelas);

            if (! $kelas) {
                throw new ApiBusinessException('Kelas tidak ditemukan.', 404);
            }

            if ((int) $kelas->id_dosen !== (int) $dosen->id_dosen) {
                throw new ApiBusinessException('Anda tidak berhak mengisi absensi kelas ini.', 403);
            }

            $pertemuan = Pertemuan::where('id_pertemuan', $idPertemuan)
                ->where('id_kelas', $kelas->id_kelas)
                ->first();

            if (! $pertemuan) {
                throw new ApiBusinessException('Pertemuan tidak ditemukan pada kelas ini.', 404);
            }

            $activeDetailIds = KrsDetail::where('id_kelas', $kelas->id_kelas)
                ->where('status', KrsDetail::STATUS_AKTIF)
                ->pluck('id_krs_detail')
                ->map(fn ($id) => (int) $id)
                ->all();

            $submittedIds = collect($records)->pluck('id_krs_detail')->map(fn ($id) => (int) $id)->unique()->all();

            // Pastikan seluruh peserta aktif memiliki status kehadiran (UC-D04)
            $missingIds = array_diff($activeDetailIds, $submittedIds);
            if ($missingIds !== []) {
                throw new ApiBusinessException(
                    'Setiap peserta terdaftar aktif wajib memiliki status kehadiran.',
                    422
                );
            }

            $saved = [];

            foreach ($records as $record) {
                $detailId = (int) $record['id_krs_detail'];

                if (! in_array($detailId, $activeDetailIds, true)) {
                    throw new ApiBusinessException(
                        'Absensi hanya dapat dicatat untuk peserta aktif pada kelas ini.',
                        422
                    );
                }

                $absensi = Absensi::updateOrCreate(
                    [
                        'id_krs_detail' => $detailId,
                        'id_pertemuan' => $pertemuan->id_pertemuan,
                    ],
                    [
                        'status' => $record['status'],
                    ]
                );

                $saved[] = [
                    'id_absensi' => $absensi->id_absensi,
                    'id_krs_detail' => $absensi->id_krs_detail,
                    'id_pertemuan' => $absensi->id_pertemuan,
                    'status' => $absensi->status,
                ];
            }

            return $saved;
        });
    }
}

<?php

namespace App\Services;

use App\Exceptions\ApiBusinessException;
use App\Models\Kelas;
use App\Models\Krs;
use App\Models\KrsDetail;
use App\Models\Mahasiswa;
use App\Models\Periode;
use App\Support\AcademicFormatter;
use Illuminate\Support\Facades\DB;

class KrsService
{
    public function getActivePeriode(): ?Periode
    {
        return Periode::where('status_aktif', true)->first()
            ?? Periode::orderByDesc('id_periode')->first();
    }

    /**
     * Ambil kelas ke dalam KRS mahasiswa dalam transaksi database (UC-M01, INC-01, BR-01..BR-06).
     *
     * @return array<string, mixed>
     */
    public function ambilKelas(Mahasiswa $mahasiswa, int $idKelas): array
    {
        return DB::transaction(function () use ($mahasiswa, $idKelas) {
            $periode = Periode::where('status_aktif', true)->lockForUpdate()->first();
            $window = AcademicFormatter::getKrsWindowStatus($periode);

            if (! $window['open']) {
                throw new ApiBusinessException($window['reason'], 422);
            }

            /** @var Kelas|null $kelas */
            $kelas = Kelas::with('matakuliah')
                ->where('id_kelas', $idKelas)
                ->lockForUpdate()
                ->first();

            if (! $kelas || (int) $kelas->id_periode !== (int) $periode->id_periode) {
                throw new ApiBusinessException('Kelas tidak ditemukan pada periode aktif.', 404);
            }

            if ((int) $kelas->jumlah_terisi >= (int) $kelas->kuota) {
                throw new ApiBusinessException('Kuota kelas sudah penuh.', 422);
            }

            /** @var Krs $krs */
            $krs = Krs::where('id_mahasiswa', $mahasiswa->id_mahasiswa)
                ->where('id_periode', $periode->id_periode)
                ->lockForUpdate()
                ->first();

            if (! $krs) {
                $krs = Krs::create([
                    'id_mahasiswa' => $mahasiswa->id_mahasiswa,
                    'id_periode' => $periode->id_periode,
                    'total_sks' => 0,
                ]);
                $krs = Krs::where('id_krs', $krs->id_krs)->lockForUpdate()->firstOrFail();
            }

            $activeDetails = KrsDetail::with('kelas.matakuliah')
                ->where('id_krs', $krs->id_krs)
                ->where('status', KrsDetail::STATUS_AKTIF)
                ->lockForUpdate()
                ->get();

            $sameCourse = $activeDetails->first(
                fn (KrsDetail $detail) => (int) $detail->id_matakuliah === (int) $kelas->id_matakuliah
            );

            if ($sameCourse) {
                throw new ApiBusinessException(
                    'Mata kuliah ini sudah Anda ambil pada KRS periode ini.',
                    422
                );
            }

            $sksKelas = (int) ($kelas->matakuliah?->sks ?? 0);
            if (((int) $krs->total_sks + $sksKelas) > (int) $periode->max_sks) {
                throw new ApiBusinessException(
                    "Total SKS akan melebihi batas maksimal {$periode->max_sks} SKS.",
                    422
                );
            }

            foreach ($activeDetails as $detail) {
                if ($detail->kelas && AcademicFormatter::isScheduleConflict($detail->kelas, $kelas)) {
                    $jamMulai = substr((string) $detail->kelas->jam_mulai, 0, 5);
                    $jamSelesai = substr((string) $detail->kelas->jam_selesai, 0, 5);
                    $mkName = $detail->kelas->matakuliah?->nama_matakuliah ?? $detail->kelas->nama_kelas;

                    throw new ApiBusinessException(
                        "Jadwal bentrok dengan kelas {$mkName} ({$detail->kelas->nama_kelas}, {$detail->kelas->hari} {$jamMulai}-{$jamSelesai}).",
                        422
                    );
                }
            }

            $detail = KrsDetail::create([
                'id_krs' => $krs->id_krs,
                'id_kelas' => $kelas->id_kelas,
                'id_matakuliah' => $kelas->id_matakuliah,
                'tanggal_ambil' => now(),
                'status' => KrsDetail::STATUS_AKTIF,
                'tanggal_batal' => null,
            ]);

            $kelas->increment('jumlah_terisi');
            $krs->increment('total_sks', $sksKelas);

            return [
                'krs_detail' => $detail,
                'kelas' => AcademicFormatter::formatKelas($kelas->fresh()),
                'total_sks' => (int) $krs->fresh()->total_sks,
            ];
        });
    }

    /**
     * Batalkan (drop) kelas dari KRS mahasiswa dalam transaksi database (UC-M02, BR-01, BR-06, BR-07).
     *
     * @return array<string, mixed>
     */
    public function batalkanKelas(Mahasiswa $mahasiswa, int $idKrsDetail): array
    {
        return DB::transaction(function () use ($mahasiswa, $idKrsDetail) {
            /** @var KrsDetail|null $detail */
            $detail = KrsDetail::where('id_krs_detail', $idKrsDetail)->lockForUpdate()->first();

            if (! $detail) {
                throw new ApiBusinessException('Data KRS kelas tidak ditemukan.', 404);
            }

            /** @var Krs $krs */
            $krs = Krs::where('id_krs', $detail->id_krs)->lockForUpdate()->firstOrFail();

            if ((int) $krs->id_mahasiswa !== (int) $mahasiswa->id_mahasiswa) {
                throw new ApiBusinessException('Anda tidak berhak membatalkan kelas milik mahasiswa lain.', 403);
            }

            $periode = Periode::where('id_periode', $krs->id_periode)->lockForUpdate()->first();
            $window = AcademicFormatter::getKrsWindowStatus($periode);

            if (! $window['open']) {
                throw new ApiBusinessException($window['reason'], 422);
            }

            if ($detail->status === KrsDetail::STATUS_BATAL) {
                throw new ApiBusinessException('Kelas ini sudah berstatus batal.', 422);
            }

            /** @var Kelas $kelas */
            $kelas = Kelas::with('matakuliah')
                ->where('id_kelas', $detail->id_kelas)
                ->lockForUpdate()
                ->firstOrFail();

            $sks = (int) ($kelas->matakuliah?->sks ?? 0);

            $detail->update([
                'status' => KrsDetail::STATUS_BATAL,
                'tanggal_batal' => now(),
            ]);

            if ((int) $kelas->jumlah_terisi > 0) {
                $kelas->decrement('jumlah_terisi');
            }

            $newTotalSks = max(0, (int) $krs->total_sks - $sks);
            $krs->update(['total_sks' => $newTotalSks]);

            return [
                'krs_detail' => $detail->fresh(),
                'nama_kelas' => $kelas->nama_kelas,
                'total_sks' => $newTotalSks,
            ];
        });
    }
}

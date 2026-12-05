<?php

namespace App\Services;

use App\Exceptions\ApiBusinessException;
use App\Models\Dosen;
use App\Models\Kelas;
use App\Models\KrsDetail;
use App\Models\Nilai;
use App\Models\SkalaNilai;
use Illuminate\Support\Facades\DB;

class PenilaianService
{
    /**
     * Hitung nilai akhir dengan bobot standar institusi: Tugas 30%, UTS 30%, UAS 40%.
     */
    public function hitungNilaiAkhir(float $tugas, float $uts, float $uas): float
    {
        return round(($tugas * 0.30) + ($uts * 0.30) + ($uas * 0.40), 2);
    }

    /**
     * Konversi nilai akhir menjadi nilai huruf & bobot mutu berdasarkan skala nilai (INC-02, BR-09).
     *
     * @return array{nilai_huruf: string, bobot_mutu: float}
     */
    public function konversiNilai(float $nilaiAkhir): array
    {
        $skala = SkalaNilai::konversi($nilaiAkhir);

        if (! $skala) {
            throw new ApiBusinessException(
                "Skala nilai untuk nilai akhir {$nilaiAkhir} tidak ditemukan. Hubungi admin untuk melengkapi rentang skala nilai.",
                422
            );
        }

        return [
            'nilai_huruf' => $skala->nilai_huruf,
            'bobot_mutu' => (float) $skala->bobot_mutu,
        ];
    }

    /**
     * Simpan atau perbarui nilai peserta aktif pada kelas yang diampu dosen (UC-D05, BR-07, BR-08, BR-09).
     *
     * @param  list<array{id_krs_detail: int, nilai_tugas: numeric, nilai_uts: numeric, nilai_uas: numeric}>  $entries
     * @return list<array<string, mixed>>
     */
    public function simpanNilaiKelas(Dosen $dosen, int $idKelas, array $entries): array
    {
        return DB::transaction(function () use ($dosen, $idKelas, $entries) {
            $kelas = Kelas::find($idKelas);

            if (! $kelas) {
                throw new ApiBusinessException('Kelas tidak ditemukan.', 404);
            }

            if ((int) $kelas->id_dosen !== (int) $dosen->id_dosen) {
                throw new ApiBusinessException('Anda tidak berhak menginput nilai kelas ini.', 403);
            }

            $detailIds = collect($entries)->pluck('id_krs_detail')->map(fn ($id) => (int) $id)->unique()->all();
            $details = KrsDetail::whereIn('id_krs_detail', $detailIds)->get()->keyBy('id_krs_detail');

            $saved = [];

            foreach ($entries as $entry) {
                $detailId = (int) $entry['id_krs_detail'];
                /** @var KrsDetail|null $krsDetail */
                $krsDetail = $details->get($detailId);

                if (
                    ! $krsDetail
                    || (int) $krsDetail->id_kelas !== (int) $kelas->id_kelas
                    || $krsDetail->status !== KrsDetail::STATUS_AKTIF
                ) {
                    throw new ApiBusinessException(
                        'Nilai hanya dapat diinput untuk mahasiswa yang terdaftar aktif pada kelas ini.',
                        422
                    );
                }

                $tugas = round((float) $entry['nilai_tugas'], 2);
                $uts = round((float) $entry['nilai_uts'], 2);
                $uas = round((float) $entry['nilai_uas'], 2);
                $nilaiAkhir = $this->hitungNilaiAkhir($tugas, $uts, $uas);
                $converted = $this->konversiNilai($nilaiAkhir);

                $nilai = Nilai::updateOrCreate(
                    ['id_krs_detail' => $krsDetail->id_krs_detail],
                    [
                        'nilai_tugas' => $tugas,
                        'nilai_uts' => $uts,
                        'nilai_uas' => $uas,
                        'nilai_akhir' => $nilaiAkhir,
                        'nilai_huruf' => $converted['nilai_huruf'],
                        'bobot_mutu' => $converted['bobot_mutu'],
                    ]
                );

                $saved[] = [
                    'id_nilai' => $nilai->id_nilai,
                    'id_krs_detail' => $nilai->id_krs_detail,
                    'nilai_tugas' => (float) $nilai->nilai_tugas,
                    'nilai_uts' => (float) $nilai->nilai_uts,
                    'nilai_uas' => (float) $nilai->nilai_uas,
                    'nilai_akhir' => (float) $nilai->nilai_akhir,
                    'nilai_huruf' => $nilai->nilai_huruf,
                    'bobot_mutu' => (float) $nilai->bobot_mutu,
                ];
            }

            return $saved;
        });
    }
}

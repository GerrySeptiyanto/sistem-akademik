<?php

namespace App\Support;

use App\Models\Kelas;
use App\Models\Periode;
use Carbon\CarbonInterface;
use Illuminate\Support\Collection;

class AcademicFormatter
{
    public const DAY_ORDER = [
        'Senin' => 1,
        'Selasa' => 2,
        'Rabu' => 3,
        'Kamis' => 4,
        'Jumat' => 5,
        'Sabtu' => 6,
        'Minggu' => 7,
    ];

    /**
     * Format data kelas beserta relasi mata kuliah, prodi, dosen, dan periode.
     *
     * @return array<string, mixed>
     */
    public static function formatKelas(Kelas $kelas): array
    {
        $kelas->loadMissing(['matakuliah.prodi', 'dosen', 'periode']);

        $mk = $kelas->matakuliah;
        $prodi = $mk?->prodi;
        $dosen = $kelas->dosen;
        $periode = $kelas->periode;

        return [
            'id_kelas' => $kelas->id_kelas,
            'id_matakuliah' => $kelas->id_matakuliah,
            'id_dosen' => $kelas->id_dosen,
            'id_periode' => $kelas->id_periode,
            'nama_kelas' => $kelas->nama_kelas,
            'hari' => $kelas->hari,
            'jam_mulai' => substr((string) $kelas->jam_mulai, 0, 8),
            'jam_selesai' => substr((string) $kelas->jam_selesai, 0, 8),
            'ruangan' => $kelas->ruangan,
            'kuota' => (int) $kelas->kuota,
            'jumlah_terisi' => (int) $kelas->jumlah_terisi,
            'kode_matakuliah' => $mk?->kode_matakuliah ?? '-',
            'nama_matakuliah' => $mk?->nama_matakuliah ?? '-',
            'sks' => (int) ($mk?->sks ?? 0),
            'semester_standar' => $mk?->semester_standar ?? null,
            'id_prodi' => $mk?->id_prodi,
            'nama_prodi' => $prodi?->nama_prodi ?? '-',
            'nama_dosen' => $dosen?->nama ?? '-',
            'nidn' => $dosen?->nidn ?? '-',
            'tahun_ajaran' => $periode?->tahun_ajaran ?? '-',
            'semester' => $periode?->semester ?? '-',
            'periode_aktif' => (bool) ($periode?->status_aktif ?? false),
        ];
    }

    /**
     * Urutkan koleksi item jadwal berdasarkan hari (Senin..Minggu) dan jam_mulai.
     *
     * @template TKey of array-key
     * @template TValue
     *
     * @param  Collection<TKey, TValue>  $items
     * @return Collection<int, TValue>
     */
    public static function sortBySchedule(Collection $items): Collection
    {
        return $items->sort(function ($a, $b) {
            $hariA = is_array($a) ? ($a['hari'] ?? '') : ($a->hari ?? '');
            $hariB = is_array($b) ? ($b['hari'] ?? '') : ($b->hari ?? '');
            $jamA = is_array($a) ? ($a['jam_mulai'] ?? '') : ($a->jam_mulai ?? '');
            $jamB = is_array($b) ? ($b['jam_mulai'] ?? '') : ($b->jam_mulai ?? '');

            $orderA = self::DAY_ORDER[$hariA] ?? 99;
            $orderB = self::DAY_ORDER[$hariB] ?? 99;

            if ($orderA !== $orderB) {
                return $orderA <=> $orderB;
            }

            return strcmp((string) $jamA, (string) $jamB);
        })->values();
    }

    /**
     * Periksa apakah dua kelas memiliki jadwal hari & jam yang bertabrakan (BR-04).
     */
    public static function isScheduleConflict(Kelas $kelasA, Kelas $kelasB): bool
    {
        if (mb_strtolower(trim($kelasA->hari)) !== mb_strtolower(trim($kelasB->hari))) {
            return false;
        }

        $startA = self::timeToMinutes((string) $kelasA->jam_mulai);
        $endA = self::timeToMinutes((string) $kelasA->jam_selesai);
        $startB = self::timeToMinutes((string) $kelasB->jam_mulai);
        $endB = self::timeToMinutes((string) $kelasB->jam_selesai);

        return $startA < $endB && $startB < $endA;
    }

    /**
     * Status jendela waktu KRS pada periode aktif (BR-01).
     *
     * @return array{open: bool, reason: string}
     */
    public static function getKrsWindowStatus(?Periode $periode, ?CarbonInterface $now = null): array
    {
        if (! $periode || ! $periode->status_aktif) {
            return [
                'open' => false,
                'reason' => 'Tidak ada periode akademik yang aktif.',
            ];
        }

        if (! $periode->krs_buka || ! $periode->krs_tutup) {
            return [
                'open' => false,
                'reason' => 'Jadwal buka/tutup KRS belum diatur.',
            ];
        }

        $current = $now ?? now();

        if ($current->lt($periode->krs_buka)) {
            return [
                'open' => false,
                'reason' => 'Masa KRS belum dibuka (dibuka '.$periode->krs_buka->format('d M Y H:i').').',
            ];
        }

        if ($current->gt($periode->krs_tutup)) {
            return [
                'open' => false,
                'reason' => 'Masa KRS sudah ditutup pada '.$periode->krs_tutup->format('d M Y H:i').'.',
            ];
        }

        return [
            'open' => true,
            'reason' => 'Masa KRS aktif hingga '.$periode->krs_tutup->format('d M Y H:i').'.',
        ];
    }

    private static function timeToMinutes(string $time): int
    {
        $parts = explode(':', substr(trim($time), 0, 5));

        return ((int) ($parts[0] ?? 0)) * 60 + (int) ($parts[1] ?? 0);
    }
}

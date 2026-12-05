<?php

namespace App\Http\Controllers\Api\Mahasiswa;

use App\Models\Absensi;
use App\Models\Kelas;
use App\Models\Krs;
use App\Models\KrsDetail;
use App\Services\KrsService;
use App\Support\AcademicFormatter;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class PortalController extends BaseMahasiswaController
{
    public function __construct(private readonly KrsService $krsService) {}

    /**
     * Profil mahasiswa yang sedang login (BR-07).
     */
    public function profil(Request $request): JsonResponse
    {
        $mahasiswa = $this->resolveMahasiswa($request);

        return response()->json([
            'data' => [
                'id_mahasiswa' => $mahasiswa->id_mahasiswa,
                'id_user' => $mahasiswa->id_user,
                'id_prodi' => $mahasiswa->id_prodi,
                'nim' => $mahasiswa->nim,
                'nama' => $mahasiswa->nama,
                'username' => $request->user()?->username,
                'kode_prodi' => $mahasiswa->prodi?->kode_prodi ?? '-',
                'nama_prodi' => $mahasiswa->prodi?->nama_prodi ?? '-',
                'prodi' => $mahasiswa->prodi,
            ],
        ]);
    }

    /**
     * Ringkasan dashboard mahasiswa.
     */
    public function dashboard(Request $request): JsonResponse
    {
        $mahasiswa = $this->resolveMahasiswa($request);
        $periode = $this->krsService->getActivePeriode();
        $krsWindow = AcademicFormatter::getKrsWindowStatus($periode);
        $krs = $this->getKrsForPeriode($mahasiswa, $periode?->id_periode);

        $activeClasses = $krs
            ? AcademicFormatter::sortBySchedule(
                KrsDetail::with(['kelas.matakuliah.prodi', 'kelas.dosen', 'kelas.periode'])
                    ->where('id_krs', $krs->id_krs)
                    ->where('status', KrsDetail::STATUS_AKTIF)
                    ->get()
                    ->filter(fn (KrsDetail $d) => $d->kelas !== null)
                    ->map(fn (KrsDetail $d) => AcademicFormatter::formatKelas($d->kelas))
            )
            : collect();

        return response()->json([
            'data' => [
                'mahasiswa' => $this->profil($request)->getData(true)['data'],
                'activePeriode' => $periode,
                'krsWindow' => $krsWindow,
                'totalSks' => (int) ($krs?->total_sks ?? 0),
                'maxSks' => (int) ($periode?->max_sks ?? 0),
                'jumlahKelasAktif' => $activeClasses->count(),
                'jadwalTerdekat' => $activeClasses,
            ],
        ]);
    }

    /**
     * Daftar kelas tersedia pada periode aktif beserta status bentrok, kuota, dan pengambilan.
     */
    public function kelasTersedia(Request $request): JsonResponse
    {
        $mahasiswa = $this->resolveMahasiswa($request);
        $periode = $this->krsService->getActivePeriode();
        $krsWindow = AcademicFormatter::getKrsWindowStatus($periode);
        $krs = $this->getKrsForPeriode($mahasiswa, $periode?->id_periode);

        $activeDetails = $krs
            ? KrsDetail::with('kelas')->where('id_krs', $krs->id_krs)->where('status', KrsDetail::STATUS_AKTIF)->get()
            : collect();

        $search = trim((string) $request->query('search', ''));
        $idProdi = $request->query('id_prodi');

        $items = $periode
            ? Kelas::with(['matakuliah.prodi', 'dosen', 'periode'])
                ->where('id_periode', $periode->id_periode)
                ->when($idProdi !== null && $idProdi !== '', fn ($q) => $q->whereHas('matakuliah', fn ($mk) => $mk->where('id_prodi', (int) $idProdi)))
                ->when($search !== '', function ($q) use ($search) {
                    $keyword = '%'.mb_strtolower($search).'%';
                    $q->where(function ($sub) use ($keyword) {
                        $sub->whereRaw('LOWER(nama_kelas) LIKE ?', [$keyword])
                            ->orWhereHas('matakuliah', fn ($mk) => $mk->whereRaw('LOWER(nama_matakuliah) LIKE ? OR LOWER(kode_matakuliah) LIKE ?', [$keyword, $keyword]));
                    });
                })
                ->orderBy('id_kelas')
                ->get()
                ->map(function (Kelas $kelas) use ($activeDetails) {
                    $formatted = AcademicFormatter::formatKelas($kelas);
                    $takenClass = $activeDetails->contains(fn (KrsDetail $d) => (int) $d->id_kelas === (int) $kelas->id_kelas);
                    $takenMk = $activeDetails->contains(fn (KrsDetail $d) => (int) $d->id_matakuliah === (int) $kelas->id_matakuliah);
                    $conflict = $activeDetails->first(
                        fn (KrsDetail $d) => $d->kelas
                            && (int) $d->id_kelas !== (int) $kelas->id_kelas
                            && AcademicFormatter::isScheduleConflict($d->kelas, $kelas)
                    );

                    return [
                        ...$formatted,
                        'sudah_diambil' => $takenClass,
                        'matakuliah_sudah_diambil' => $takenMk,
                        'bentrok_dengan' => $conflict?->kelas?->nama_kelas,
                        'penuh' => (int) $kelas->jumlah_terisi >= (int) $kelas->kuota,
                    ];
                })
                ->values()
            : collect();

        return response()->json([
            'data' => [
                'activePeriode' => $periode,
                'krsWindow' => $krsWindow,
                'totalSks' => (int) ($krs?->total_sks ?? 0),
                'maxSks' => (int) ($periode?->max_sks ?? 0),
                'items' => $items,
            ],
        ]);
    }

    /**
     * Lihat jadwal kuliah aktif milik mahasiswa (UC-M04).
     */
    public function jadwal(Request $request): JsonResponse
    {
        $mahasiswa = $this->resolveMahasiswa($request);
        $periode = $this->krsService->getActivePeriode();
        $krs = $this->getKrsForPeriode($mahasiswa, $periode?->id_periode);

        $items = $krs
            ? AcademicFormatter::sortBySchedule(
                KrsDetail::with(['kelas.matakuliah.prodi', 'kelas.dosen', 'kelas.periode'])
                    ->where('id_krs', $krs->id_krs)
                    ->where('status', KrsDetail::STATUS_AKTIF)
                    ->get()
                    ->filter(fn (KrsDetail $d) => $d->kelas !== null)
                    ->map(fn (KrsDetail $d) => $this->formatKrsDetail($d, AcademicFormatter::formatKelas($d->kelas)))
            )
            : collect();

        return response()->json([
            'data' => [
                'activePeriode' => $periode,
                'items' => $items,
            ],
        ]);
    }

    /**
     * Lihat nilai mahasiswa beserta IPK (UC-M05).
     */
    public function nilai(Request $request): JsonResponse
    {
        $mahasiswa = $this->resolveMahasiswa($request);
        $idPeriode = $request->query('id_periode');

        $krsIds = Krs::where('id_mahasiswa', $mahasiswa->id_mahasiswa)
            ->when($idPeriode !== null && $idPeriode !== '', fn ($q) => $q->where('id_periode', (int) $idPeriode))
            ->pluck('id_krs');

        $items = KrsDetail::with(['kelas.matakuliah.prodi', 'kelas.dosen', 'kelas.periode', 'nilai'])
            ->whereIn('id_krs', $krsIds)
            ->where('status', KrsDetail::STATUS_AKTIF)
            ->orderBy('id_krs_detail')
            ->get()
            ->map(function (KrsDetail $detail) {
                $formattedKelas = $detail->kelas ? AcademicFormatter::formatKelas($detail->kelas) : [];
                $nilai = $detail->nilai;

                return [
                    ...$formattedKelas,
                    'id_krs_detail' => $detail->id_krs_detail,
                    'nilai_tugas' => $nilai ? (float) $nilai->nilai_tugas : null,
                    'nilai_uts' => $nilai ? (float) $nilai->nilai_uts : null,
                    'nilai_uas' => $nilai ? (float) $nilai->nilai_uas : null,
                    'nilai_akhir' => $nilai ? (float) $nilai->nilai_akhir : null,
                    'nilai_huruf' => $nilai?->nilai_huruf,
                    'bobot_mutu' => $nilai ? (float) $nilai->bobot_mutu : null,
                    'tersedia' => $nilai !== null,
                ];
            })
            ->values();

        $graded = $items->where('tersedia', true);
        $totalSksDinilai = (int) $graded->sum('sks');
        $totalBobot = (float) $graded->sum(fn (array $item) => $item['sks'] * ($item['bobot_mutu'] ?? 0));
        $ipk = $totalSksDinilai > 0 ? round($totalBobot / $totalSksDinilai, 2) : 0.0;

        return response()->json([
            'data' => [
                'items' => $items,
                'ipk' => $ipk,
                'totalSksDinilai' => $totalSksDinilai,
            ],
        ]);
    }

    /**
     * Lihat rekap absensi mahasiswa per kelas yang diambil (UC-M06).
     */
    public function absensi(Request $request): JsonResponse
    {
        $mahasiswa = $this->resolveMahasiswa($request);
        $idPeriode = $request->query('id_periode');

        $krsIds = Krs::where('id_mahasiswa', $mahasiswa->id_mahasiswa)
            ->when($idPeriode !== null && $idPeriode !== '', fn ($q) => $q->where('id_periode', (int) $idPeriode))
            ->pluck('id_krs');

        $details = KrsDetail::with([
            'kelas.matakuliah.prodi',
            'kelas.dosen',
            'kelas.periode',
            'kelas.pertemuan' => fn ($q) => $q->orderBy('pertemuan_ke'),
            'absensi',
        ])
            ->whereIn('id_krs', $krsIds)
            ->where('status', KrsDetail::STATUS_AKTIF)
            ->orderBy('id_krs_detail')
            ->get();

        $rekap = $details->map(function (KrsDetail $detail) {
            $formattedKelas = $detail->kelas ? AcademicFormatter::formatKelas($detail->kelas) : [];
            $meetings = $detail->kelas?->pertemuan ?? collect();
            $absensiMap = $detail->absensi->keyBy('id_pertemuan');

            $records = $meetings->map(function ($pertemuan) use ($absensiMap) {
                $abs = $absensiMap->get($pertemuan->id_pertemuan);

                return [
                    'id_pertemuan' => $pertemuan->id_pertemuan,
                    'pertemuan_ke' => (int) $pertemuan->pertemuan_ke,
                    'tanggal' => $pertemuan->tanggal?->toDateString(),
                    'status' => $abs?->status ?? 'belum_dicatat',
                ];
            })->values();

            $hadir = $records->where('status', Absensi::STATUS_HADIR)->count();
            $izin = $records->where('status', Absensi::STATUS_IZIN)->count();
            $sakit = $records->where('status', Absensi::STATUS_SAKIT)->count();
            $alpha = $records->where('status', Absensi::STATUS_ALPHA)->count();
            $totalRecorded = $hadir + $izin + $sakit + $alpha;
            $persentase = $totalRecorded > 0 ? (int) round(($hadir / $totalRecorded) * 100) : 0;

            return [
                ...$formattedKelas,
                'id_krs_detail' => $detail->id_krs_detail,
                'total_pertemuan' => $meetings->count(),
                'hadir' => $hadir,
                'izin' => $izin,
                'sakit' => $sakit,
                'alpha' => $alpha,
                'persentase_hadir' => $persentase,
                'rincian' => $records,
            ];
        })->values();

        return response()->json([
            'data' => $rekap,
        ]);
    }
}

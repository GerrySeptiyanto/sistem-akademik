<?php

namespace App\Http\Controllers\Api\Dosen;

use App\Http\Requests\StoreNilaiRequest;
use App\Models\Kelas;
use App\Models\Nilai;
use App\Models\SkalaNilai;
use App\Services\PenilaianService;
use App\Support\AcademicFormatter;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class NilaiController extends BaseDosenController
{
    public function __construct(private readonly PenilaianService $penilaianService) {}

    /**
     * Tampilkan daftar peserta aktif kelas beserta nilai dan skala nilai acuan (UC-D05).
     */
    public function index(Request $request, Kelas $kelas): JsonResponse
    {
        $dosen = $this->resolveDosen($request);
        $this->authorizeKelas($dosen, $kelas);

        $peserta = $this->getActivePeserta($kelas);
        $nilaiMap = Nilai::whereIn('id_krs_detail', $peserta->pluck('id_krs_detail'))
            ->get()
            ->keyBy('id_krs_detail');

        $skalaNilai = SkalaNilai::orderByDesc('nilai_min')->get()->map(fn (SkalaNilai $s) => [
            'id_skala' => $s->id_skala,
            'nilai_min' => (float) $s->nilai_min,
            'nilai_max' => (float) $s->nilai_max,
            'nilai_huruf' => $s->nilai_huruf,
            'bobot_mutu' => (float) $s->bobot_mutu,
        ]);

        $items = $peserta->map(function (array $p) use ($nilaiMap) {
            /** @var Nilai|null $nilai */
            $nilai = $nilaiMap->get($p['id_krs_detail']);

            return [
                ...$p,
                'nilai_tugas' => $nilai ? (float) $nilai->nilai_tugas : null,
                'nilai_uts' => $nilai ? (float) $nilai->nilai_uts : null,
                'nilai_uas' => $nilai ? (float) $nilai->nilai_uas : null,
                'nilai_akhir' => $nilai ? (float) $nilai->nilai_akhir : null,
                'nilai_huruf' => $nilai?->nilai_huruf,
                'bobot_mutu' => $nilai ? (float) $nilai->bobot_mutu : null,
            ];
        })->values();

        return response()->json([
            'data' => [
                'kelas' => AcademicFormatter::formatKelas($kelas),
                'skalaNilai' => $skalaNilai,
                'items' => $items,
            ],
        ]);
    }

    /**
     * Input atau ubah nilai mahasiswa dengan konversi huruf & bobot mutu otomatis (UC-D05, INC-02, BR-08, BR-09).
     */
    public function store(StoreNilaiRequest $request, Kelas $kelas): JsonResponse
    {
        $dosen = $this->resolveDosen($request);

        $saved = $this->penilaianService->simpanNilaiKelas(
            $dosen,
            $kelas->id_kelas,
            $request->validated('nilai')
        );

        return response()->json([
            'message' => 'Nilai mahasiswa berhasil disimpan dan dikonversi.',
            'data' => $saved,
        ]);
    }
}

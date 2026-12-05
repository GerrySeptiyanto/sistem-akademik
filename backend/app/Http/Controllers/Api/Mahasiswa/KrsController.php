<?php

namespace App\Http\Controllers\Api\Mahasiswa;

use App\Http\Requests\AmbilKelasRequest;
use App\Models\KrsDetail;
use App\Models\Periode;
use App\Services\KrsService;
use App\Support\AcademicFormatter;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class KrsController extends BaseMahasiswaController
{
    public function __construct(private readonly KrsService $krsService) {}

    /**
     * Lihat KRS mahasiswa per periode beserta total SKS (UC-M03).
     */
    public function index(Request $request): JsonResponse
    {
        $mahasiswa = $this->resolveMahasiswa($request);
        $periodeId = $request->query('id_periode');
        $periode = $periodeId
            ? Periode::find((int) $periodeId)
            : $this->krsService->getActivePeriode();

        $krsWindow = AcademicFormatter::getKrsWindowStatus($periode);
        $krs = $this->getKrsForPeriode($mahasiswa, $periode?->id_periode);

        $items = $krs
            ? KrsDetail::with(['kelas.matakuliah.prodi', 'kelas.dosen', 'kelas.periode'])
                ->where('id_krs', $krs->id_krs)
                ->orderBy('id_krs_detail')
                ->get()
                ->map(fn (KrsDetail $d) => $this->formatKrsDetail(
                    $d,
                    $d->kelas ? AcademicFormatter::formatKelas($d->kelas) : []
                ))
                ->values()
            : collect();

        return response()->json([
            'data' => [
                'activePeriode' => $periode,
                'krsWindow' => $krsWindow,
                'krs' => $krs ?? [
                    'id_krs' => null,
                    'id_mahasiswa' => $mahasiswa->id_mahasiswa,
                    'id_periode' => $periode?->id_periode,
                    'total_sks' => 0,
                ],
                'items' => $items,
            ],
        ]);
    }

    /**
     * Ambil kelas ke dalam KRS (UC-M01, INC-01, BR-01..BR-06).
     */
    public function ambil(AmbilKelasRequest $request): JsonResponse
    {
        $mahasiswa = $this->resolveMahasiswa($request);
        $result = $this->krsService->ambilKelas($mahasiswa, (int) $request->validated('id_kelas'));

        return response()->json([
            'message' => "Berhasil mengambil kelas {$result['kelas']['nama_kelas']}.",
            'data' => $result,
        ], 201);
    }

    /**
     * Batalkan (drop) kelas dari KRS (UC-M02, BR-01, BR-06, BR-07).
     */
    public function batal(Request $request, int $idKrsDetail): JsonResponse
    {
        $mahasiswa = $this->resolveMahasiswa($request);
        $result = $this->krsService->batalkanKelas($mahasiswa, $idKrsDetail);

        return response()->json([
            'message' => "Kelas {$result['nama_kelas']} berhasil dibatalkan.",
            'data' => $result,
        ]);
    }
}

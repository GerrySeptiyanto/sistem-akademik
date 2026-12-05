<?php

namespace App\Http\Controllers\Api\Dosen;

use App\Models\Kelas;
use App\Models\Periode;
use App\Models\Pertemuan;
use App\Support\AcademicFormatter;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class KelasController extends BaseDosenController
{
    /**
     * Ringkasan dashboard dosen.
     */
    public function dashboard(Request $request): JsonResponse
    {
        $dosen = $this->resolveDosen($request);
        $periode = Periode::where('status_aktif', true)->first()
            ?? Periode::orderByDesc('id_periode')->first();

        $myClasses = Kelas::with(['matakuliah.prodi', 'dosen', 'periode'])
            ->where('id_dosen', $dosen->id_dosen)
            ->when($periode, fn ($q) => $q->where('id_periode', $periode->id_periode))
            ->get();

        $totalMahasiswa = (int) $myClasses->sum('jumlah_terisi');
        $totalPertemuan = Pertemuan::whereIn('id_kelas', $myClasses->pluck('id_kelas'))->count();

        $formatted = AcademicFormatter::sortBySchedule(
            $myClasses->map(fn (Kelas $k) => AcademicFormatter::formatKelas($k))
        );

        return response()->json([
            'data' => [
                'dosen' => $dosen,
                'activePeriode' => $periode,
                'stats' => [
                    'totalKelasDiampu' => $myClasses->count(),
                    'totalMahasiswa' => $totalMahasiswa,
                    'totalPertemuan' => $totalPertemuan,
                ],
                'kelas' => $formatted,
            ],
        ]);
    }

    /**
     * Daftar kelas yang diampu dosen (UC-D01).
     */
    public function index(Request $request): JsonResponse
    {
        $dosen = $this->resolveDosen($request);
        $idPeriode = $request->query('id_periode');

        $classes = Kelas::with(['matakuliah.prodi', 'dosen', 'periode'])
            ->where('id_dosen', $dosen->id_dosen)
            ->when($idPeriode !== null && $idPeriode !== '', fn ($q) => $q->where('id_periode', (int) $idPeriode))
            ->get()
            ->map(fn (Kelas $k) => AcademicFormatter::formatKelas($k));

        return response()->json([
            'data' => AcademicFormatter::sortBySchedule($classes),
        ]);
    }

    /**
     * Lihat daftar peserta aktif pada kelas yang diampu (UC-D02, BR-07, BR-08).
     */
    public function peserta(Request $request, Kelas $kelas): JsonResponse
    {
        $dosen = $this->resolveDosen($request);
        $this->authorizeKelas($dosen, $kelas);

        return response()->json([
            'data' => [
                'kelas' => AcademicFormatter::formatKelas($kelas),
                'peserta' => $this->getActivePeserta($kelas),
            ],
        ]);
    }
}

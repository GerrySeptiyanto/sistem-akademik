<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\Dosen;
use App\Models\Fakultas;
use App\Models\Kelas;
use App\Models\Mahasiswa;
use App\Models\Matakuliah;
use App\Models\Periode;
use App\Models\Prodi;
use App\Models\User;
use App\Support\AcademicFormatter;
use Illuminate\Http\JsonResponse;

class DashboardController extends Controller
{
    /**
     * Ringkasan data master, periode aktif, dan kelas terbaru untuk dashboard Admin.
     */
    public function index(): JsonResponse
    {
        $activePeriode = Periode::where('status_aktif', true)->first()
            ?? Periode::orderByDesc('id_periode')->first();

        $krsStatus = AcademicFormatter::getKrsWindowStatus($activePeriode);

        $recentKelas = Kelas::query()
            ->with(['matakuliah.prodi', 'dosen', 'periode'])
            ->when($activePeriode, fn ($q) => $q->where('id_periode', $activePeriode->id_periode))
            ->orderBy('id_kelas')
            ->limit(5)
            ->get()
            ->map(fn (Kelas $kelas) => AcademicFormatter::formatKelas($kelas))
            ->values();

        return response()->json([
            'data' => [
                'stats' => [
                    'totalUsers' => User::count(),
                    'totalFakultas' => Fakultas::count(),
                    'totalProdi' => Prodi::count(),
                    'totalMahasiswa' => Mahasiswa::count(),
                    'totalDosen' => Dosen::count(),
                    'totalMataKuliah' => Matakuliah::count(),
                    'totalKelasAktif' => $activePeriode
                        ? Kelas::where('id_periode', $activePeriode->id_periode)->count()
                        : 0,
                ],
                'activePeriode' => $activePeriode,
                'krsStatus' => $krsStatus,
                'recentKelas' => $recentKelas,
            ],
        ]);
    }
}

<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Api\Concerns\HandlesMasterDeletion;
use App\Http\Controllers\Controller;
use App\Http\Requests\StorePeriodeRequest;
use App\Http\Requests\UpdateJadwalKrsRequest;
use App\Http\Requests\UpdatePeriodeRequest;
use App\Models\Periode;
use App\Support\AcademicFormatter;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\DB;

class PeriodeController extends Controller
{
    use HandlesMasterDeletion;

    /**
     * @return array<string, mixed>
     */
    private function formatPeriode(Periode $periode): array
    {
        return [
            'id_periode' => $periode->id_periode,
            'tahun_ajaran' => $periode->tahun_ajaran,
            'semester' => $periode->semester,
            'status_aktif' => (bool) $periode->status_aktif,
            'max_sks' => (int) $periode->max_sks,
            'krs_buka' => $periode->krs_buka?->toISOString(),
            'krs_tutup' => $periode->krs_tutup?->toISOString(),
            'krs_window' => AcademicFormatter::getKrsWindowStatus($periode),
            'created_at' => $periode->created_at,
            'updated_at' => $periode->updated_at,
        ];
    }

    /**
     * Tampilkan daftar periode akademik beserta status jendela KRS (UC-A07).
     */
    public function index(): JsonResponse
    {
        $list = Periode::query()
            ->orderByDesc('status_aktif')
            ->orderByDesc('id_periode')
            ->get()
            ->map(fn (Periode $p) => $this->formatPeriode($p));

        return response()->json([
            'data' => $list,
        ]);
    }

    /**
     * Tambah periode akademik & jadwal KRS baru (UC-A07).
     */
    public function store(StorePeriodeRequest $request): JsonResponse
    {
        $validated = $request->validated();

        $periode = DB::transaction(function () use ($validated) {
            if (! empty($validated['status_aktif'])) {
                Periode::where('status_aktif', true)->update(['status_aktif' => false]);
            }

            return Periode::create($validated);
        });

        return response()->json([
            'message' => 'Periode akademik berhasil ditambahkan.',
            'data' => $this->formatPeriode($periode),
        ], 201);
    }

    /**
     * Tampilkan detail periode akademik.
     */
    public function show(Periode $periode): JsonResponse
    {
        return response()->json([
            'data' => $this->formatPeriode($periode),
        ]);
    }

    /**
     * Perbarui periode akademik & jadwal KRS (UC-A07).
     */
    public function update(UpdatePeriodeRequest $request, Periode $periode): JsonResponse
    {
        $validated = $request->validated();

        DB::transaction(function () use ($validated, $periode) {
            if (! empty($validated['status_aktif'])) {
                Periode::where('id_periode', '!=', $periode->id_periode)
                    ->where('status_aktif', true)
                    ->update(['status_aktif' => false]);
            }

            $periode->update($validated);
        });

        return response()->json([
            'message' => 'Periode akademik berhasil diperbarui.',
            'data' => $this->formatPeriode($periode->fresh()),
        ]);
    }

    /**
     * Perbarui khusus jadwal buka/tutup KRS pada periode tertentu (UC-A07).
     */
    public function updateJadwalKrs(UpdateJadwalKrsRequest $request, Periode $periode): JsonResponse
    {
        $validated = $request->validated();

        DB::transaction(function () use ($validated, $periode) {
            if (! empty($validated['status_aktif'])) {
                Periode::where('id_periode', '!=', $periode->id_periode)
                    ->where('status_aktif', true)
                    ->update(['status_aktif' => false]);
            }

            $periode->update($validated);
        });

        return response()->json([
            'message' => 'Jadwal KRS berhasil diperbarui.',
            'data' => $this->formatPeriode($periode->fresh()),
        ]);
    }

    /**
     * Hapus periode jika tidak dipakai oleh kelas atau KRS (BR-10).
     */
    public function destroy(Periode $periode): JsonResponse
    {
        if ($periode->kelas()->exists() || $periode->krs()->exists()) {
            return response()->json([
                'message' => 'Periode tidak dapat dihapus karena masih digunakan oleh data kelas atau KRS.',
            ], 409);
        }

        return $this->safeDelete(
            $periode,
            'Periode akademik berhasil dihapus.',
            'Periode tidak dapat dihapus karena masih digunakan oleh data lain.'
        );
    }
}

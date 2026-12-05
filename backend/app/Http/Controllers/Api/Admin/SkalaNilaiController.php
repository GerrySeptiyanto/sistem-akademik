<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Api\Concerns\HandlesMasterDeletion;
use App\Http\Controllers\Controller;
use App\Http\Requests\StoreSkalaNilaiRequest;
use App\Http\Requests\UpdateSkalaNilaiRequest;
use App\Models\SkalaNilai;
use Illuminate\Http\JsonResponse;

class SkalaNilaiController extends Controller
{
    use HandlesMasterDeletion;

    /**
     * @return array<string, mixed>
     */
    private function formatSkala(SkalaNilai $skala): array
    {
        return [
            'id_skala' => $skala->id_skala,
            'nilai_min' => (float) $skala->nilai_min,
            'nilai_max' => (float) $skala->nilai_max,
            'nilai_huruf' => $skala->nilai_huruf,
            'bobot_mutu' => (float) $skala->bobot_mutu,
            'created_at' => $skala->created_at,
            'updated_at' => $skala->updated_at,
        ];
    }

    /**
     * Tampilkan daftar skala nilai diurutkan dari nilai_min tertinggi (UC-A08).
     */
    public function index(): JsonResponse
    {
        $list = SkalaNilai::query()
            ->orderByDesc('nilai_min')
            ->get()
            ->map(fn (SkalaNilai $s) => $this->formatSkala($s));

        return response()->json([
            'data' => $list,
        ]);
    }

    /**
     * Tambah skala nilai baru (UC-A08).
     */
    public function store(StoreSkalaNilaiRequest $request): JsonResponse
    {
        $skala = SkalaNilai::create($request->validated());

        return response()->json([
            'message' => 'Skala nilai berhasil ditambahkan.',
            'data' => $this->formatSkala($skala),
        ], 201);
    }

    /**
     * Tampilkan detail skala nilai.
     */
    public function show(SkalaNilai $skalaNilai): JsonResponse
    {
        return response()->json([
            'data' => $this->formatSkala($skalaNilai),
        ]);
    }

    /**
     * Perbarui skala nilai (UC-A08).
     */
    public function update(UpdateSkalaNilaiRequest $request, SkalaNilai $skalaNilai): JsonResponse
    {
        $skalaNilai->update($request->validated());

        return response()->json([
            'message' => 'Skala nilai berhasil diperbarui.',
            'data' => $this->formatSkala($skalaNilai->fresh()),
        ]);
    }

    /**
     * Hapus skala nilai (UC-A08).
     */
    public function destroy(SkalaNilai $skalaNilai): JsonResponse
    {
        return $this->safeDelete(
            $skalaNilai,
            'Skala nilai berhasil dihapus.',
            'Skala nilai tidak dapat dihapus.'
        );
    }
}

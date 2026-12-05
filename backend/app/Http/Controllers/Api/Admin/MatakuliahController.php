<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Api\Concerns\HandlesMasterDeletion;
use App\Http\Controllers\Controller;
use App\Http\Requests\StoreMatakuliahRequest;
use App\Http\Requests\UpdateMatakuliahRequest;
use App\Models\Matakuliah;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class MatakuliahController extends Controller
{
    use HandlesMasterDeletion;

    /**
     * @return array<string, mixed>
     */
    private function formatMatakuliah(Matakuliah $mk): array
    {
        $mk->loadMissing('prodi:id_prodi,kode_prodi,nama_prodi');

        return [
            'id_matakuliah' => $mk->id_matakuliah,
            'id_prodi' => $mk->id_prodi,
            'kode_matakuliah' => $mk->kode_matakuliah,
            'nama_matakuliah' => $mk->nama_matakuliah,
            'sks' => (int) $mk->sks,
            'semester_standar' => (int) $mk->semester_standar,
            'kode_prodi' => $mk->prodi?->kode_prodi ?? '-',
            'nama_prodi' => $mk->prodi?->nama_prodi ?? '-',
            'created_at' => $mk->created_at,
            'updated_at' => $mk->updated_at,
        ];
    }

    /**
     * Tampilkan daftar mata kuliah (UC-A05).
     */
    public function index(Request $request): JsonResponse
    {
        $search = trim((string) $request->query('search', ''));
        $idProdi = $request->query('id_prodi');

        $list = Matakuliah::query()
            ->with('prodi:id_prodi,kode_prodi,nama_prodi')
            ->when($idProdi !== null && $idProdi !== '', fn ($q) => $q->where('id_prodi', (int) $idProdi))
            ->when($search !== '', function ($q) use ($search) {
                $keyword = '%'.mb_strtolower($search).'%';
                $q->where(function ($sub) use ($keyword) {
                    $sub->whereRaw('LOWER(kode_matakuliah) LIKE ?', [$keyword])
                        ->orWhereRaw('LOWER(nama_matakuliah) LIKE ?', [$keyword]);
                });
            })
            ->orderBy('kode_matakuliah')
            ->get()
            ->map(fn (Matakuliah $mk) => $this->formatMatakuliah($mk));

        return response()->json([
            'data' => $list,
        ]);
    }

    /**
     * Tambah data mata kuliah baru (UC-A05).
     */
    public function store(StoreMatakuliahRequest $request): JsonResponse
    {
        $mk = Matakuliah::create($request->validated());

        return response()->json([
            'message' => 'Mata kuliah berhasil ditambahkan.',
            'data' => $this->formatMatakuliah($mk),
        ], 201);
    }

    /**
     * Tampilkan detail mata kuliah.
     */
    public function show(Matakuliah $matakuliah): JsonResponse
    {
        return response()->json([
            'data' => $this->formatMatakuliah($matakuliah),
        ]);
    }

    /**
     * Perbarui data mata kuliah (UC-A05).
     */
    public function update(UpdateMatakuliahRequest $request, Matakuliah $matakuliah): JsonResponse
    {
        $matakuliah->update($request->validated());

        return response()->json([
            'message' => 'Mata kuliah berhasil diperbarui.',
            'data' => $this->formatMatakuliah($matakuliah->fresh()),
        ]);
    }

    /**
     * Hapus mata kuliah jika belum dibuka menjadi kelas (BR-10).
     */
    public function destroy(Matakuliah $matakuliah): JsonResponse
    {
        if ($matakuliah->kelas()->exists() || $matakuliah->krsDetails()->exists()) {
            return response()->json([
                'message' => 'Mata kuliah tidak dapat dihapus karena sudah dibuka menjadi kelas atau tercatat pada KRS.',
            ], 409);
        }

        return $this->safeDelete(
            $matakuliah,
            'Mata kuliah berhasil dihapus.',
            'Mata kuliah tidak dapat dihapus karena masih digunakan oleh data lain.'
        );
    }
}

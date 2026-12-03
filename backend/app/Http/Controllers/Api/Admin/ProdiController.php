<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\StoreProdiRequest;
use App\Http\Requests\UpdateProdiRequest;
use App\Models\Prodi;
use Illuminate\Database\QueryException;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ProdiController extends Controller
{
    private function formatProdi(Prodi $prodi): array
    {
        return [
            'id_prodi' => $prodi->id_prodi,
            'fakultas_id' => $prodi->fakultas_id,
            'kode_prodi' => $prodi->kode_prodi,
            'nama_prodi' => $prodi->nama_prodi,
            'kode_fakultas' => $prodi->fakultas?->kode_fakultas,
            'nama_fakultas' => $prodi->fakultas?->nama_fakultas,
            'fakultas' => $prodi->fakultas ? [
                'id' => $prodi->fakultas->id,
                'kode_fakultas' => $prodi->fakultas->kode_fakultas,
                'nama_fakultas' => $prodi->fakultas->nama_fakultas,
            ] : null,
            'jumlah_mahasiswa' => (int) ($prodi->jumlah_mahasiswa ?? 0),
            'jumlah_matakuliah' => (int) ($prodi->jumlah_matakuliah ?? 0),
            'created_at' => $prodi->created_at,
            'updated_at' => $prodi->updated_at,
        ];
    }

    /**
     * Tampilkan daftar program studi beserta fakultas induknya.
     */
    public function index(Request $request): JsonResponse
    {
        $search = trim((string) $request->query('search', ''));
        $fakultasId = $request->query('fakultas_id');

        $prodiList = Prodi::query()
            ->with('fakultas:id,kode_fakultas,nama_fakultas')
            ->withCount([
                'mahasiswa as jumlah_mahasiswa',
                'matakuliah as jumlah_matakuliah',
            ])
            ->when($fakultasId !== null && $fakultasId !== '', fn ($q) => $q->where('fakultas_id', (int) $fakultasId))
            ->when($search !== '', function ($query) use ($search) {
                $keyword = '%' . mb_strtolower($search) . '%';
                $query->where(function ($subQuery) use ($keyword) {
                    $subQuery->whereRaw('LOWER(kode_prodi) LIKE ?', [$keyword])
                        ->orWhereRaw('LOWER(nama_prodi) LIKE ?', [$keyword]);
                });
            })
            ->orderBy('kode_prodi')
            ->get()
            ->map(fn (Prodi $prodi) => $this->formatProdi($prodi));

        return response()->json([
            'data' => $prodiList,
        ]);
    }

    /**
     * Tambah data program studi baru.
     */
    public function store(StoreProdiRequest $request): JsonResponse
    {
        $prodi = Prodi::create($request->validated());
        $prodi->load('fakultas:id,kode_fakultas,nama_fakultas')
            ->loadCount([
                'mahasiswa as jumlah_mahasiswa',
                'matakuliah as jumlah_matakuliah',
            ]);

        return response()->json([
            'message' => 'Data program studi berhasil ditambahkan.',
            'data' => $this->formatProdi($prodi),
        ], 201);
    }

    /**
     * Tampilkan detail program studi.
     */
    public function show(Prodi $prodi): JsonResponse
    {
        $prodi->load('fakultas:id,kode_fakultas,nama_fakultas')
            ->loadCount([
                'mahasiswa as jumlah_mahasiswa',
                'matakuliah as jumlah_matakuliah',
            ]);

        return response()->json([
            'data' => $this->formatProdi($prodi),
        ]);
    }

    /**
     * Perbarui data program studi.
     */
    public function update(UpdateProdiRequest $request, Prodi $prodi): JsonResponse
    {
        $prodi->update($request->validated());
        $prodi->refresh()
            ->load('fakultas:id,kode_fakultas,nama_fakultas')
            ->loadCount([
                'mahasiswa as jumlah_mahasiswa',
                'matakuliah as jumlah_matakuliah',
            ]);

        return response()->json([
            'message' => 'Data program studi berhasil diperbarui.',
            'data' => $this->formatProdi($prodi),
        ]);
    }

    /**
     * Hapus program studi jika tidak memiliki mahasiswa atau mata kuliah terkait.
     */
    public function destroy(Prodi $prodi): JsonResponse
    {
        if ($prodi->mahasiswa()->exists() || $prodi->matakuliah()->exists()) {
            return response()->json([
                'message' => 'Program studi tidak dapat dihapus karena masih memiliki mahasiswa atau mata kuliah yang terhubung.',
            ], 409);
        }

        try {
            $prodi->delete();
        } catch (QueryException $e) {
            if (in_array($e->getCode(), ['23503', '23000'], true)) {
                return response()->json([
                    'message' => 'Program studi tidak dapat dihapus karena masih memiliki mahasiswa atau mata kuliah yang terhubung.',
                ], 409);
            }

            throw $e;
        }

        return response()->json([
            'message' => 'Data program studi berhasil dihapus.',
        ]);
    }
}

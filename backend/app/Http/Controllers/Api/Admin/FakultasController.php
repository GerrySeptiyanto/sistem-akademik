<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\StoreFakultasRequest;
use App\Http\Requests\UpdateFakultasRequest;
use App\Models\Fakultas;
use Illuminate\Database\QueryException;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class FakultasController extends Controller
{
    /**
     * Tampilkan daftar fakultas beserta jumlah program studi terkait.
     */
    public function index(Request $request): JsonResponse
    {
        $search = trim((string) $request->query('search', ''));

        $fakultas = Fakultas::query()
            ->withCount('prodi as jumlah_prodi')
            ->when($search !== '', function ($query) use ($search) {
                $keyword = '%' . mb_strtolower($search) . '%';
                $query->where(function ($subQuery) use ($keyword) {
                    $subQuery->whereRaw('LOWER(kode_fakultas) LIKE ?', [$keyword])
                        ->orWhereRaw('LOWER(nama_fakultas) LIKE ?', [$keyword]);
                });
            })
            ->orderBy('kode_fakultas')
            ->get();

        return response()->json([
            'data' => $fakultas,
        ]);
    }

    /**
     * Tambah data fakultas baru.
     */
    public function store(StoreFakultasRequest $request): JsonResponse
    {
        $fakultas = Fakultas::create($request->validated());

        return response()->json([
            'message' => 'Data fakultas berhasil ditambahkan.',
            'data' => $fakultas->loadCount('prodi as jumlah_prodi'),
        ], 201);
    }

    /**
     * Tampilkan detail satu fakultas beserta daftar program studi.
     */
    public function show(Fakultas $fakultas): JsonResponse
    {
        $fakultas->load([
            'prodi:id_prodi,fakultas_id,kode_prodi,nama_prodi',
        ])->loadCount('prodi as jumlah_prodi');

        return response()->json([
            'data' => $fakultas,
        ]);
    }

    /**
     * Perbarui data fakultas.
     */
    public function update(UpdateFakultasRequest $request, Fakultas $fakultas): JsonResponse
    {
        $fakultas->update($request->validated());

        return response()->json([
            'message' => 'Data fakultas berhasil diperbarui.',
            'data' => $fakultas->fresh()->loadCount('prodi as jumlah_prodi'),
        ]);
    }

    /**
     * Hapus fakultas jika tidak memiliki program studi yang terhubung.
     */
    public function destroy(Fakultas $fakultas): JsonResponse
    {
        if ($fakultas->prodi()->exists()) {
            return response()->json([
                'message' => 'Fakultas tidak dapat dihapus karena masih memiliki program studi yang terhubung.',
            ], 409);
        }

        try {
            $fakultas->delete();
        } catch (QueryException $e) {
            if (in_array($e->getCode(), ['23503', '23000'], true)) {
                return response()->json([
                    'message' => 'Fakultas tidak dapat dihapus karena masih memiliki program studi yang terhubung.',
                ], 409);
            }

            throw $e;
        }

        return response()->json([
            'message' => 'Data fakultas berhasil dihapus.',
        ]);
    }
}

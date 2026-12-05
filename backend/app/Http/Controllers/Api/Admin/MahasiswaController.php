<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Api\Concerns\HandlesMasterDeletion;
use App\Http\Controllers\Controller;
use App\Http\Requests\StoreMahasiswaRequest;
use App\Http\Requests\UpdateMahasiswaRequest;
use App\Models\Mahasiswa;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class MahasiswaController extends Controller
{
    use HandlesMasterDeletion;

    /**
     * @return array<string, mixed>
     */
    private function formatMahasiswa(Mahasiswa $mahasiswa): array
    {
        $mahasiswa->loadMissing(['user:id_user,username,role', 'prodi.fakultas']);

        return [
            'id_mahasiswa' => $mahasiswa->id_mahasiswa,
            'id_user' => $mahasiswa->id_user,
            'id_prodi' => $mahasiswa->id_prodi,
            'nim' => $mahasiswa->nim,
            'nama' => $mahasiswa->nama,
            'username' => $mahasiswa->user?->username ?? '-',
            'kode_prodi' => $mahasiswa->prodi?->kode_prodi ?? '-',
            'nama_prodi' => $mahasiswa->prodi?->nama_prodi ?? '-',
            'prodi' => $mahasiswa->prodi ? [
                'id_prodi' => $mahasiswa->prodi->id_prodi,
                'kode_prodi' => $mahasiswa->prodi->kode_prodi,
                'nama_prodi' => $mahasiswa->prodi->nama_prodi,
            ] : null,
            'created_at' => $mahasiswa->created_at,
            'updated_at' => $mahasiswa->updated_at,
        ];
    }

    /**
     * Tampilkan daftar mahasiswa (UC-A03).
     */
    public function index(Request $request): JsonResponse
    {
        $search = trim((string) $request->query('search', ''));
        $idProdi = $request->query('id_prodi');

        $list = Mahasiswa::query()
            ->with(['user:id_user,username,role', 'prodi.fakultas'])
            ->when($idProdi !== null && $idProdi !== '', fn ($q) => $q->where('id_prodi', (int) $idProdi))
            ->when($search !== '', function ($q) use ($search) {
                $keyword = '%'.mb_strtolower($search).'%';
                $q->where(function ($sub) use ($keyword) {
                    $sub->whereRaw('LOWER(nim) LIKE ?', [$keyword])
                        ->orWhereRaw('LOWER(nama) LIKE ?', [$keyword]);
                });
            })
            ->orderBy('nim')
            ->get()
            ->map(fn (Mahasiswa $m) => $this->formatMahasiswa($m));

        return response()->json([
            'data' => $list,
        ]);
    }

    /**
     * Tambah data mahasiswa baru (UC-A03).
     */
    public function store(StoreMahasiswaRequest $request): JsonResponse
    {
        $mahasiswa = Mahasiswa::create($request->validated());

        return response()->json([
            'message' => 'Data mahasiswa berhasil ditambahkan.',
            'data' => $this->formatMahasiswa($mahasiswa),
        ], 201);
    }

    /**
     * Tampilkan detail mahasiswa.
     */
    public function show(Mahasiswa $mahasiswa): JsonResponse
    {
        return response()->json([
            'data' => $this->formatMahasiswa($mahasiswa),
        ]);
    }

    /**
     * Perbarui data mahasiswa (UC-A03).
     */
    public function update(UpdateMahasiswaRequest $request, Mahasiswa $mahasiswa): JsonResponse
    {
        $mahasiswa->update($request->validated());

        return response()->json([
            'message' => 'Data mahasiswa berhasil diperbarui.',
            'data' => $this->formatMahasiswa($mahasiswa->fresh()),
        ]);
    }

    /**
     * Hapus mahasiswa jika belum memiliki KRS (BR-10).
     */
    public function destroy(Mahasiswa $mahasiswa): JsonResponse
    {
        if ($mahasiswa->krs()->exists()) {
            return response()->json([
                'message' => 'Mahasiswa tidak dapat dihapus karena sudah memiliki data KRS.',
            ], 409);
        }

        return $this->safeDelete(
            $mahasiswa,
            'Data mahasiswa berhasil dihapus.',
            'Mahasiswa tidak dapat dihapus karena masih digunakan oleh data lain.'
        );
    }
}

<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Api\Concerns\HandlesMasterDeletion;
use App\Http\Controllers\Controller;
use App\Http\Requests\StoreDosenRequest;
use App\Http\Requests\UpdateDosenRequest;
use App\Models\Dosen;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class DosenController extends Controller
{
    use HandlesMasterDeletion;

    /**
     * @return array<string, mixed>
     */
    private function formatDosen(Dosen $dosen): array
    {
        $dosen->loadMissing('user:id_user,username,role');
        if (! isset($dosen->jumlah_kelas)) {
            $dosen->loadCount('kelas as jumlah_kelas');
        }

        return [
            'id_dosen' => $dosen->id_dosen,
            'id_user' => $dosen->id_user,
            'nidn' => $dosen->nidn,
            'nama' => $dosen->nama,
            'username' => $dosen->user?->username ?? '-',
            'jumlah_kelas' => (int) ($dosen->jumlah_kelas ?? 0),
            'created_at' => $dosen->created_at,
            'updated_at' => $dosen->updated_at,
        ];
    }

    /**
     * Tampilkan daftar dosen (UC-A04).
     */
    public function index(Request $request): JsonResponse
    {
        $search = trim((string) $request->query('search', ''));

        $list = Dosen::query()
            ->with('user:id_user,username,role')
            ->withCount('kelas as jumlah_kelas')
            ->when($search !== '', function ($q) use ($search) {
                $keyword = '%'.mb_strtolower($search).'%';
                $q->where(function ($sub) use ($keyword) {
                    $sub->whereRaw('LOWER(nidn) LIKE ?', [$keyword])
                        ->orWhereRaw('LOWER(nama) LIKE ?', [$keyword]);
                });
            })
            ->orderBy('nama')
            ->get()
            ->map(fn (Dosen $d) => $this->formatDosen($d));

        return response()->json([
            'data' => $list,
        ]);
    }

    /**
     * Tambah data dosen baru (UC-A04).
     */
    public function store(StoreDosenRequest $request): JsonResponse
    {
        $dosen = Dosen::create($request->validated());

        return response()->json([
            'message' => 'Data dosen berhasil ditambahkan.',
            'data' => $this->formatDosen($dosen),
        ], 201);
    }

    /**
     * Tampilkan detail dosen.
     */
    public function show(Dosen $dosen): JsonResponse
    {
        return response()->json([
            'data' => $this->formatDosen($dosen),
        ]);
    }

    /**
     * Perbarui data dosen (UC-A04).
     */
    public function update(UpdateDosenRequest $request, Dosen $dosen): JsonResponse
    {
        $dosen->update($request->validated());

        return response()->json([
            'message' => 'Data dosen berhasil diperbarui.',
            'data' => $this->formatDosen($dosen->fresh()),
        ]);
    }

    /**
     * Hapus dosen jika tidak sedang mengampu kelas (BR-10).
     */
    public function destroy(Dosen $dosen): JsonResponse
    {
        if ($dosen->kelas()->exists()) {
            return response()->json([
                'message' => 'Dosen tidak dapat dihapus karena masih mengampu kelas.',
            ], 409);
        }

        return $this->safeDelete(
            $dosen,
            'Data dosen berhasil dihapus.',
            'Dosen tidak dapat dihapus karena masih mengampu kelas.'
        );
    }
}

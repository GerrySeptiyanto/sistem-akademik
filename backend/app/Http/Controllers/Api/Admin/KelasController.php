<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Api\Concerns\HandlesMasterDeletion;
use App\Http\Controllers\Controller;
use App\Http\Requests\StoreKelasRequest;
use App\Http\Requests\UpdateKelasRequest;
use App\Models\Kelas;
use App\Support\AcademicFormatter;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class KelasController extends Controller
{
    use HandlesMasterDeletion;

    /**
     * Tampilkan daftar kelas perkuliahan (UC-A06).
     */
    public function index(Request $request): JsonResponse
    {
        $search = trim((string) $request->query('search', ''));
        $idPeriode = $request->query('id_periode');
        $idMatakuliah = $request->query('id_matakuliah');
        $idDosen = $request->query('id_dosen');

        $list = Kelas::query()
            ->with(['matakuliah.prodi', 'dosen', 'periode'])
            ->when($idPeriode !== null && $idPeriode !== '', fn ($q) => $q->where('id_periode', (int) $idPeriode))
            ->when($idMatakuliah !== null && $idMatakuliah !== '', fn ($q) => $q->where('id_matakuliah', (int) $idMatakuliah))
            ->when($idDosen !== null && $idDosen !== '', fn ($q) => $q->where('id_dosen', (int) $idDosen))
            ->when($search !== '', function ($q) use ($search) {
                $keyword = '%'.mb_strtolower($search).'%';
                $q->where(function ($sub) use ($keyword) {
                    $sub->whereRaw('LOWER(nama_kelas) LIKE ?', [$keyword])
                        ->orWhereRaw('LOWER(ruangan) LIKE ?', [$keyword])
                        ->orWhereHas('matakuliah', fn ($mk) => $mk->whereRaw('LOWER(nama_matakuliah) LIKE ? OR LOWER(kode_matakuliah) LIKE ?', [$keyword, $keyword]))
                        ->orWhereHas('dosen', fn ($d) => $d->whereRaw('LOWER(nama) LIKE ?', [$keyword]));
                });
            })
            ->orderByDesc('id_periode')
            ->orderBy('id_kelas')
            ->get()
            ->map(fn (Kelas $k) => AcademicFormatter::formatKelas($k));

        return response()->json([
            'data' => $list,
        ]);
    }

    /**
     * Buka kelas baru (UC-A06).
     */
    public function store(StoreKelasRequest $request): JsonResponse
    {
        $kelas = Kelas::create([
            ...$request->validated(),
            'jumlah_terisi' => 0,
        ]);

        return response()->json([
            'message' => 'Kelas berhasil ditambahkan.',
            'data' => AcademicFormatter::formatKelas($kelas),
        ], 201);
    }

    /**
     * Tampilkan detail kelas.
     */
    public function show(Kelas $kelas): JsonResponse
    {
        return response()->json([
            'data' => AcademicFormatter::formatKelas($kelas),
        ]);
    }

    /**
     * Perbarui data kelas (UC-A06).
     */
    public function update(UpdateKelasRequest $request, Kelas $kelas): JsonResponse
    {
        $kelas->update($request->validated());

        return response()->json([
            'message' => 'Kelas berhasil diperbarui.',
            'data' => AcademicFormatter::formatKelas($kelas->fresh()),
        ]);
    }

    /**
     * Hapus kelas jika belum memiliki peserta KRS atau pertemuan (BR-10).
     */
    public function destroy(Kelas $kelas): JsonResponse
    {
        if ($kelas->krsDetails()->exists() || $kelas->pertemuan()->exists()) {
            return response()->json([
                'message' => 'Kelas tidak dapat dihapus karena sudah memiliki peserta KRS atau data pertemuan.',
            ], 409);
        }

        return $this->safeDelete(
            $kelas,
            'Kelas berhasil dihapus.',
            'Kelas tidak dapat dihapus karena masih digunakan oleh data lain.'
        );
    }
}

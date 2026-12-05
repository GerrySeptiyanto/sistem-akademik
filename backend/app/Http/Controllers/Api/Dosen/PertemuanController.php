<?php

namespace App\Http\Controllers\Api\Dosen;

use App\Exceptions\ApiBusinessException;
use App\Http\Controllers\Api\Concerns\HandlesMasterDeletion;
use App\Http\Requests\StoreAbsensiRequest;
use App\Http\Requests\StorePertemuanRequest;
use App\Models\Absensi;
use App\Models\Kelas;
use App\Models\Pertemuan;
use App\Services\AbsensiService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class PertemuanController extends BaseDosenController
{
    use HandlesMasterDeletion;

    public function __construct(private readonly AbsensiService $absensiService) {}

    /**
     * Daftar pertemuan pada kelas yang diampu (UC-D03).
     */
    public function index(Request $request, Kelas $kelas): JsonResponse
    {
        $dosen = $this->resolveDosen($request);
        $this->authorizeKelas($dosen, $kelas);

        $list = Pertemuan::where('id_kelas', $kelas->id_kelas)
            ->withCount('absensi as jumlah_tercatat')
            ->orderBy('pertemuan_ke')
            ->get()
            ->map(fn (Pertemuan $p) => [
                'id_pertemuan' => $p->id_pertemuan,
                'id_kelas' => $p->id_kelas,
                'pertemuan_ke' => (int) $p->pertemuan_ke,
                'tanggal' => $p->tanggal?->toDateString(),
                'jumlah_tercatat' => (int) $p->jumlah_tercatat,
                'created_at' => $p->created_at,
                'updated_at' => $p->updated_at,
            ]);

        return response()->json([
            'data' => $list,
        ]);
    }

    /**
     * Buat pertemuan baru pada kelas yang diampu (UC-D03).
     */
    public function store(StorePertemuanRequest $request, Kelas $kelas): JsonResponse
    {
        $dosen = $this->resolveDosen($request);
        $this->authorizeKelas($dosen, $kelas);

        $pertemuan = Pertemuan::create([
            'id_kelas' => $kelas->id_kelas,
            ...$request->validated(),
        ]);

        return response()->json([
            'message' => 'Pertemuan kelas berhasil dibuat.',
            'data' => [
                'id_pertemuan' => $pertemuan->id_pertemuan,
                'id_kelas' => $pertemuan->id_kelas,
                'pertemuan_ke' => (int) $pertemuan->pertemuan_ke,
                'tanggal' => $pertemuan->tanggal?->toDateString(),
                'jumlah_tercatat' => 0,
            ],
        ], 201);
    }

    /**
     * Hapus pertemuan jika belum memiliki data absensi (BR-10).
     */
    public function destroy(Request $request, Kelas $kelas, Pertemuan $pertemuan): JsonResponse
    {
        $dosen = $this->resolveDosen($request);
        $this->authorizeKelas($dosen, $kelas);

        if ((int) $pertemuan->id_kelas !== (int) $kelas->id_kelas) {
            throw new ApiBusinessException('Pertemuan tidak ditemukan pada kelas ini.', 404);
        }

        if ($pertemuan->absensi()->exists()) {
            return response()->json([
                'message' => 'Pertemuan tidak dapat dihapus karena sudah memiliki catatan absensi.',
            ], 409);
        }

        return $this->safeDelete(
            $pertemuan,
            'Pertemuan berhasil dihapus.',
            'Pertemuan tidak dapat dihapus karena masih memiliki catatan absensi.'
        );
    }

    /**
     * Tampilkan lembar absensi peserta aktif pada suatu pertemuan (UC-D04).
     */
    public function absensi(Request $request, Kelas $kelas, Pertemuan $pertemuan): JsonResponse
    {
        $dosen = $this->resolveDosen($request);
        $this->authorizeKelas($dosen, $kelas);

        if ((int) $pertemuan->id_kelas !== (int) $kelas->id_kelas) {
            throw new ApiBusinessException('Pertemuan tidak ditemukan pada kelas ini.', 404);
        }

        $peserta = $this->getActivePeserta($kelas);
        $records = Absensi::where('id_pertemuan', $pertemuan->id_pertemuan)
            ->get()
            ->keyBy('id_krs_detail');

        $items = $peserta->map(function (array $p) use ($records) {
            $rec = $records->get($p['id_krs_detail']);

            return [
                ...$p,
                'status' => $rec?->status ?? '',
            ];
        })->values();

        return response()->json([
            'data' => [
                'pertemuan' => [
                    'id_pertemuan' => $pertemuan->id_pertemuan,
                    'id_kelas' => $pertemuan->id_kelas,
                    'pertemuan_ke' => (int) $pertemuan->pertemuan_ke,
                    'tanggal' => $pertemuan->tanggal?->toDateString(),
                ],
                'items' => $items,
            ],
        ]);
    }

    /**
     * Simpan atau perbarui absensi peserta pada pertemuan (UC-D04, BR-07, BR-08).
     */
    public function simpanAbsensi(StoreAbsensiRequest $request, Kelas $kelas, Pertemuan $pertemuan): JsonResponse
    {
        $dosen = $this->resolveDosen($request);

        $saved = $this->absensiService->simpanAbsensiPertemuan(
            $dosen,
            $kelas->id_kelas,
            $pertemuan->id_pertemuan,
            $request->validated('absensi')
        );

        return response()->json([
            'message' => 'Data absensi pertemuan berhasil disimpan.',
            'data' => $saved,
        ]);
    }
}

<?php

namespace Tests\Feature\Api;

use App\Models\Kelas;
use App\Models\Krs;
use App\Models\KrsDetail;
use App\Models\Mahasiswa;
use App\Models\Matakuliah;
use App\Models\Periode;
use App\Models\User;
use Database\Seeders\DatabaseSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class DosenAcademicApiTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(DatabaseSeeder::class);
    }

    public function test_dosen_only_accesses_own_classes_and_active_students_for_attendance_and_grades(): void
    {
        $dosen1User = User::where('username', 'dosen1')->firstOrFail();
        $dosen2User = User::where('username', 'dosen2')->firstOrFail();

        $mkPbp = Matakuliah::where('kode_matakuliah', 'TI301')->firstOrFail();
        $kelasPbpA = Kelas::where('id_matakuliah', $mkPbp->id_matakuliah)->firstOrFail();

        // Tambahkan 1 peserta batal ke kelas PBP-A untuk menguji BR-08
        $mhs2 = Mahasiswa::where('nim', '672024037')->firstOrFail();
        $periodeAktif = Periode::where('status_aktif', true)->firstOrFail();
        $krsMhs2 = Krs::create([
            'id_mahasiswa' => $mhs2->id_mahasiswa,
            'id_periode' => $periodeAktif->id_periode,
            'total_sks' => 0,
        ]);
        $batalDetail = KrsDetail::create([
            'id_krs' => $krsMhs2->id_krs,
            'id_kelas' => $kelasPbpA->id_kelas,
            'id_matakuliah' => $mkPbp->id_matakuliah,
            'tanggal_ambil' => now()->subDay(),
            'status' => KrsDetail::STATUS_BATAL,
            'tanggal_batal' => now(),
        ]);

        // Dosen 2 tidak mengampu PBP-A -> BR-07 harus 403
        Sanctum::actingAs($dosen2User);
        $this->getJson("/api/dosen/kelas/{$kelasPbpA->id_kelas}/peserta")->assertStatus(403);
        $this->postJson("/api/dosen/kelas/{$kelasPbpA->id_kelas}/pertemuan", [
            'pertemuan_ke' => 2,
            'tanggal' => '2026-12-10',
        ])->assertStatus(403);

        // Dosen 1 mengampu PBP-A
        Sanctum::actingAs($dosen1User);

        $this->getJson('/api/dosen/dashboard')
            ->assertOk()
            ->assertJsonPath('data.stats.totalKelasDiampu', 2);

        $this->getJson('/api/dosen/kelas')
            ->assertOk()
            ->assertJsonCount(2, 'data');

        // UC-D02: hanya 1 peserta aktif (batal tidak ditampilkan)
        $pesertaRes = $this->getJson("/api/dosen/kelas/{$kelasPbpA->id_kelas}/peserta")
            ->assertOk()
            ->assertJsonCount(1, 'data.peserta');
        $activeDetailId = $pesertaRes->json('data.peserta.0.id_krs_detail');

        // UC-D03: buat pertemuan ke-2 (ke-1 sudah ada dari seeder, duplikat harus 422)
        $this->postJson("/api/dosen/kelas/{$kelasPbpA->id_kelas}/pertemuan", [
            'pertemuan_ke' => 1,
            'tanggal' => '2026-12-03',
        ])->assertStatus(422)
            ->assertJsonValidationErrors(['pertemuan_ke']);

        $pertemuanRes = $this->postJson("/api/dosen/kelas/{$kelasPbpA->id_kelas}/pertemuan", [
            'pertemuan_ke' => 2,
            'tanggal' => '2026-12-10',
        ])->assertCreated();
        $pertemuan2Id = $pertemuanRes->json('data.id_pertemuan');

        // UC-D04 + BR-08: peserta batal ditolak 422; peserta aktif berhasil disimpan
        $this->postJson("/api/dosen/kelas/{$kelasPbpA->id_kelas}/pertemuan/{$pertemuan2Id}/absensi", [
            'absensi' => [
                ['id_krs_detail' => $batalDetail->id_krs_detail, 'status' => 'hadir'],
            ],
        ])->assertStatus(422);

        $this->postJson("/api/dosen/kelas/{$kelasPbpA->id_kelas}/pertemuan/{$pertemuan2Id}/absensi", [
            'absensi' => [
                ['id_krs_detail' => $activeDetailId, 'status' => 'hadir'],
            ],
        ])->assertOk()
            ->assertJsonPath('data.0.status', 'hadir');

        // Pertemuan yang sudah memiliki absensi ditolak saat dihapus (409)
        $this->deleteJson("/api/dosen/kelas/{$kelasPbpA->id_kelas}/pertemuan/{$pertemuan2Id}")
            ->assertStatus(409);

        // UC-D05 + INC-02 + BR-08 + BR-09: input nilai untuk peserta batal ditolak, peserta aktif terkonversi
        $this->postJson("/api/dosen/kelas/{$kelasPbpA->id_kelas}/nilai", [
            'nilai' => [
                [
                    'id_krs_detail' => $batalDetail->id_krs_detail,
                    'nilai_tugas' => 80,
                    'nilai_uts' => 80,
                    'nilai_uas' => 80,
                ],
            ],
        ])->assertStatus(422);

        // 75*0.3 + 80*0.3 + 85*0.4 = 22.5 + 24 + 34 = 80.5 -> AB (3.50) sesuai SkalaNilaiSeeder
        $this->postJson("/api/dosen/kelas/{$kelasPbpA->id_kelas}/nilai", [
            'nilai' => [
                [
                    'id_krs_detail' => $activeDetailId,
                    'nilai_tugas' => 75,
                    'nilai_uts' => 80,
                    'nilai_uas' => 85,
                ],
            ],
        ])->assertOk()
            ->assertJsonPath('data.0.nilai_akhir', 80.5)
            ->assertJsonPath('data.0.nilai_huruf', 'AB')
            ->assertJsonPath('data.0.bobot_mutu', 3.5);
    }
}

<?php

namespace Tests\Feature\Api;

use App\Models\Dosen;
use App\Models\Kelas;
use App\Models\KrsDetail;
use App\Models\Matakuliah;
use App\Models\Periode;
use App\Models\User;
use Database\Seeders\DatabaseSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class MahasiswaKrsApiTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(DatabaseSeeder::class);
    }

    public function test_mahasiswa_can_view_profil_dashboard_jadwal_nilai_and_absensi(): void
    {
        $mhsUser = User::where('username', '672024045')->firstOrFail();
        Sanctum::actingAs($mhsUser);

        $this->getJson('/api/mahasiswa/profil')
            ->assertOk()
            ->assertJsonPath('data.nim', '672024045');

        $this->getJson('/api/mahasiswa/dashboard')
            ->assertOk()
            ->assertJsonPath('data.totalSks', 6)
            ->assertJsonPath('data.jumlahKelasAktif', 2);

        $this->getJson('/api/mahasiswa/jadwal')
            ->assertOk()
            ->assertJsonCount(2, 'data.items');

        $this->getJson('/api/mahasiswa/nilai')
            ->assertOk()
            ->assertJsonPath('data.totalSksDinilai', 3)
            ->assertJsonPath('data.ipk', 4);

        $this->getJson('/api/mahasiswa/absensi')
            ->assertOk()
            ->assertJsonCount(2, 'data');
    }

    public function test_krs_business_rules_br01_to_br07_are_enforced(): void
    {
        // Gunakan mahasiswa kedua (672024037) yang belum mengambil kelas apa pun
        $mhs2User = User::where('username', '672024037')->firstOrFail();
        Sanctum::actingAs($mhs2User);

        $periodeAktif = Periode::where('status_aktif', true)->firstOrFail();
        $periodeAktif->update([
            'krs_buka' => now()->subDay(),
            'krs_tutup' => now()->addDays(5),
            'max_sks' => 6,
        ]);

        $mkPbp = Matakuliah::where('kode_matakuliah', 'TI301')->firstOrFail();
        $mkBasdat = Matakuliah::where('kode_matakuliah', 'TI204')->firstOrFail();
        $mkRpl = Matakuliah::where('kode_matakuliah', 'TI305')->firstOrFail();
        $dosen1 = Dosen::where('nidn', '0612058801')->firstOrFail();

        $kelasPbpA = Kelas::where('id_matakuliah', $mkPbp->id_matakuliah)->firstOrFail();
        $kelasBasdatA = Kelas::where('id_matakuliah', $mkBasdat->id_matakuliah)->firstOrFail();
        $kelasRplA = Kelas::where('id_matakuliah', $mkRpl->id_matakuliah)->firstOrFail();

        // Kelas paralel PBP-B (mata kuliah sama -> uji BR-05 & drop-ambil ulang)
        $kelasPbpB = Kelas::create([
            'id_matakuliah' => $mkPbp->id_matakuliah,
            'id_dosen' => $dosen1->id_dosen,
            'id_periode' => $periodeAktif->id_periode,
            'nama_kelas' => 'B',
            'hari' => 'Jumat',
            'jam_mulai' => '08:00:00',
            'jam_selesai' => '10:30:00',
            'ruangan' => 'FTI-309',
            'kuota' => 20,
            'jumlah_terisi' => 0,
        ]);

        // Kelas bentrok jadwal dengan PBP-A (Senin 08:00-10:30) -> uji BR-04
        $mkSi = Matakuliah::where('kode_matakuliah', 'SI201')->firstOrFail();
        $kelasBentrok = Kelas::create([
            'id_matakuliah' => $mkSi->id_matakuliah,
            'id_dosen' => $dosen1->id_dosen,
            'id_periode' => $periodeAktif->id_periode,
            'nama_kelas' => 'A',
            'hari' => 'Senin',
            'jam_mulai' => '09:00:00',
            'jam_selesai' => '11:00:00',
            'ruangan' => 'FTI-310',
            'kuota' => 20,
            'jumlah_terisi' => 0,
        ]);

        // 1. Ambil PBP-A berhasil (BR-06: jumlah_terisi & total_sks bertambah)
        $terisiAwal = $kelasPbpA->jumlah_terisi;
        $ambilRes = $this->postJson('/api/mahasiswa/krs/ambil', [
            'id_kelas' => $kelasPbpA->id_kelas,
        ])->assertCreated()
            ->assertJsonPath('data.total_sks', 3);

        $detailPbpAId = $ambilRes->json('data.krs_detail.id_krs_detail');
        $this->assertSame($terisiAwal + 1, $kelasPbpA->fresh()->jumlah_terisi);

        // 2. BR-05: Mata kuliah sama (PBP-B) tidak boleh diambil bersamaan
        $this->postJson('/api/mahasiswa/krs/ambil', [
            'id_kelas' => $kelasPbpB->id_kelas,
        ])->assertStatus(422);

        // 3. BR-04: Jadwal bentrok ditolak
        $this->postJson('/api/mahasiswa/krs/ambil', [
            'id_kelas' => $kelasBentrok->id_kelas,
        ])->assertStatus(422);

        // 4. BR-02: Kelas penuh ditolak
        $kelasRplA->update(['kuota' => 1, 'jumlah_terisi' => 1]);
        $this->postJson('/api/mahasiswa/krs/ambil', [
            'id_kelas' => $kelasRplA->id_kelas,
        ])->assertStatus(422);
        $kelasRplA->update(['kuota' => 35, 'jumlah_terisi' => 0]);

        // 5. Ambil Basdat-A (total SKS menjadi 6 = max_sks)
        $this->postJson('/api/mahasiswa/krs/ambil', [
            'id_kelas' => $kelasBasdatA->id_kelas,
        ])->assertCreated()
            ->assertJsonPath('data.total_sks', 6);

        // 6. BR-03: Melebihi max_sks (6 + 3 > 6) ditolak
        $this->postJson('/api/mahasiswa/krs/ambil', [
            'id_kelas' => $kelasRplA->id_kelas,
        ])->assertStatus(422);

        // 7. BR-07: Tidak boleh membatalkan KRS milik mahasiswa lain
        $detailMilikMhs1 = KrsDetail::where('id_krs_detail', '!=', $detailPbpAId)->firstOrFail();
        $this->postJson("/api/mahasiswa/krs/{$detailMilikMhs1->id_krs_detail}/batal")
            ->assertStatus(403);

        // 8. UC-M02 + BR-06: Batalkan PBP-A, jumlah_terisi & total_sks berkurang, lalu bisa ambil PBP-B
        $this->postJson("/api/mahasiswa/krs/{$detailPbpAId}/batal")
            ->assertOk()
            ->assertJsonPath('data.total_sks', 3);

        $this->assertDatabaseHas('krs_detail', [
            'id_krs_detail' => $detailPbpAId,
            'status' => 'batal',
        ]);
        $this->assertSame($terisiAwal, $kelasPbpA->fresh()->jumlah_terisi);

        $this->postJson('/api/mahasiswa/krs/ambil', [
            'id_kelas' => $kelasPbpB->id_kelas,
        ])->assertCreated()
            ->assertJsonPath('data.total_sks', 6);

        // 9. BR-01: Jika jadwal KRS ditutup, ambil dan batal ditolak
        $periodeAktif->update([
            'krs_buka' => now()->subDays(10),
            'krs_tutup' => now()->subDay(),
        ]);

        $this->postJson('/api/mahasiswa/krs/ambil', [
            'id_kelas' => $kelasRplA->id_kelas,
        ])->assertStatus(422);
    }
}

<?php

namespace Tests\Feature\Api;

use App\Models\Dosen;
use App\Models\Kelas;
use App\Models\Mahasiswa;
use App\Models\Matakuliah;
use App\Models\Periode;
use App\Models\Prodi;
use App\Models\SkalaNilai;
use App\Models\User;
use Database\Seeders\DatabaseSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class AdminApiTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(DatabaseSeeder::class);
        Sanctum::actingAs(User::where('username', 'admin')->firstOrFail());
    }

    public function test_admin_dashboard_returns_stats_and_active_periode(): void
    {
        $this->getJson('/api/admin/dashboard')
            ->assertOk()
            ->assertJsonPath('data.stats.totalUsers', 6)
            ->assertJsonPath('data.stats.totalFakultas', 2)
            ->assertJsonPath('data.stats.totalProdi', 2)
            ->assertJsonPath('data.activePeriode.status_aktif', true);
    }

    public function test_admin_users_mahasiswa_and_dosen_crud_with_integrity_guards(): void
    {
        // Create user mahasiswa baru
        $userRes = $this->postJson('/api/admin/users', [
            'username' => '672024999',
            'password' => 'Rahasia123!',
            'role' => 'mahasiswa',
        ])->assertCreated();
        $newUserId = $userRes->json('data.id_user');

        // Delete admin yang sedang login ditolak 409
        $admin = User::where('username', 'admin')->firstOrFail();
        $this->deleteJson("/api/admin/users/{$admin->id_user}")->assertStatus(409);

        // Delete user yang masih terhubung mahasiswa ditolak 409
        $linkedUser = User::where('username', '672024045')->firstOrFail();
        $this->deleteJson("/api/admin/users/{$linkedUser->id_user}")->assertStatus(409);

        // Mahasiswa CRUD
        $prodiTi = Prodi::where('kode_prodi', 'TI')->firstOrFail();
        $mhsRes = $this->postJson('/api/admin/mahasiswa', [
            'id_user' => $newUserId,
            'id_prodi' => $prodiTi->id_prodi,
            'nim' => '672024999',
            'nama' => 'Mahasiswa Baru',
        ])->assertCreated();
        $newMhsId = $mhsRes->json('data.id_mahasiswa');

        // Ubah role user yang sudah punya mahasiswa harus ditolak 422
        $this->putJson("/api/admin/users/{$newUserId}", [
            'username' => '672024999',
            'role' => 'dosen',
        ])->assertStatus(422)->assertJsonValidationErrors(['role']);

        // Delete mahasiswa yang sudah punya KRS ditolak 409
        $mhsWithKrs = Mahasiswa::where('nim', '672024045')->firstOrFail();
        $this->deleteJson("/api/admin/mahasiswa/{$mhsWithKrs->id_mahasiswa}")->assertStatus(409);

        // Hapus mahasiswa baru & user baru berhasil
        $this->deleteJson("/api/admin/mahasiswa/{$newMhsId}")->assertOk();
        $this->deleteJson("/api/admin/users/{$newUserId}")->assertOk();

        // Dosen CRUD + delete protection
        $dosenUserRes = $this->postJson('/api/admin/users', [
            'username' => 'dosen99',
            'password' => 'Dosen123!',
            'role' => 'dosen',
        ])->assertCreated();
        $dosenUserId = $dosenUserRes->json('data.id_user');

        $dosenRes = $this->postJson('/api/admin/dosen', [
            'id_user' => $dosenUserId,
            'nidn' => '0699999999',
            'nama' => 'Dr. Dosen Baru',
        ])->assertCreated();
        $newDosenId = $dosenRes->json('data.id_dosen');

        $dosen1 = Dosen::where('nidn', '0612058801')->firstOrFail();
        $this->deleteJson("/api/admin/dosen/{$dosen1->id_dosen}")->assertStatus(409);

        $this->deleteJson("/api/admin/dosen/{$newDosenId}")->assertOk();
        $this->deleteJson("/api/admin/users/{$dosenUserId}")->assertOk();
    }

    public function test_admin_matakuliah_periode_kelas_and_skala_nilai_crud(): void
    {
        $prodiTi = Prodi::where('kode_prodi', 'TI')->firstOrFail();
        $dosen1 = Dosen::where('nidn', '0612058801')->firstOrFail();

        // Mata Kuliah CRUD + delete guard
        $mkRes = $this->postJson('/api/admin/mata-kuliah', [
            'id_prodi' => $prodiTi->id_prodi,
            'kode_matakuliah' => 'TI404',
            'nama_matakuliah' => 'Keamanan Sistem',
            'sks' => 3,
            'semester_standar' => 6,
        ])->assertCreated();
        $newMkId = $mkRes->json('data.id_matakuliah');

        $mkPbp = Matakuliah::where('kode_matakuliah', 'TI301')->firstOrFail();
        $this->deleteJson("/api/admin/mata-kuliah/{$mkPbp->id_matakuliah}")->assertStatus(409);

        // Periode CRUD + active switch + jadwal-krs
        $periodeRes = $this->postJson('/api/admin/periode', [
            'tahun_ajaran' => '2027/2028',
            'semester' => 'ganjil',
            'status_aktif' => true,
            'max_sks' => 24,
            'krs_buka' => now()->subDay()->toDateTimeString(),
            'krs_tutup' => now()->addDays(10)->toDateTimeString(),
        ])->assertCreated();
        $newPeriodeId = $periodeRes->json('data.id_periode');

        // Hanya satu periode aktif pada satu waktu
        $this->assertSame(1, Periode::where('status_aktif', true)->count());

        $this->putJson("/api/admin/jadwal-krs/{$newPeriodeId}", [
            'max_sks' => 22,
            'krs_buka' => now()->subDays(2)->toDateTimeString(),
            'krs_tutup' => now()->addDays(14)->toDateTimeString(),
        ])->assertOk()
            ->assertJsonPath('data.max_sks', 22);

        // Kelas CRUD + kuota guard + delete guard
        $kelasRes = $this->postJson('/api/admin/kelas', [
            'id_matakuliah' => $newMkId,
            'id_dosen' => $dosen1->id_dosen,
            'id_periode' => $newPeriodeId,
            'nama_kelas' => 'A',
            'hari' => 'Kamis',
            'jam_mulai' => '09:00',
            'jam_selesai' => '11:30',
            'ruangan' => 'FTI-401',
            'kuota' => 30,
        ])->assertCreated();
        $newKelasId = $kelasRes->json('data.id_kelas');

        $kelasWithPeserta = Kelas::where('jumlah_terisi', '>', 0)->firstOrFail();
        $this->putJson("/api/admin/kelas/{$kelasWithPeserta->id_kelas}", [
            'id_matakuliah' => $kelasWithPeserta->id_matakuliah,
            'id_dosen' => $kelasWithPeserta->id_dosen,
            'id_periode' => $kelasWithPeserta->id_periode,
            'nama_kelas' => $kelasWithPeserta->nama_kelas,
            'hari' => $kelasWithPeserta->hari,
            'jam_mulai' => '08:00',
            'jam_selesai' => '10:30',
            'ruangan' => $kelasWithPeserta->ruangan,
            'kuota' => 0,
        ])->assertStatus(422);

        $this->deleteJson("/api/admin/kelas/{$kelasWithPeserta->id_kelas}")->assertStatus(409);

        // Cleanup kelas -> mk -> periode
        $this->deleteJson("/api/admin/kelas/{$newKelasId}")->assertOk();
        $this->deleteJson("/api/admin/mata-kuliah/{$newMkId}")->assertOk();
        $this->deleteJson("/api/admin/periode/{$newPeriodeId}")->assertOk();

        // Skala Nilai anti-overlap validation
        $this->postJson('/api/admin/skala-nilai', [
            'nilai_min' => 80,
            'nilai_max' => 90,
            'nilai_huruf' => 'A-',
            'bobot_mutu' => 3.7,
        ])->assertStatus(422)
            ->assertJsonValidationErrors(['nilai_min']);

        // Update skala E & tambah skala baru tanpa overlap
        $skalaE = SkalaNilai::where('nilai_huruf', 'E')->firstOrFail();
        $this->putJson("/api/admin/skala-nilai/{$skalaE->id_skala}", [
            'nilai_min' => 0,
            'nilai_max' => 39.99,
            'nilai_huruf' => 'E',
            'bobot_mutu' => 0,
        ])->assertOk();
    }
}

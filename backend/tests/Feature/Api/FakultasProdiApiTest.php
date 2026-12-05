<?php

namespace Tests\Feature\Api;

use App\Models\Fakultas;
use App\Models\Prodi;
use App\Models\User;
use Database\Seeders\DatabaseSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class FakultasProdiApiTest extends TestCase
{
    use RefreshDatabase;

    private function actingAsAdmin(): void
    {
        $admin = User::where('username', 'admin')->firstOrFail();
        Sanctum::actingAs($admin);
    }

    public function test_migrations_and_database_seeder_run_successfully(): void
    {
        $this->seed(DatabaseSeeder::class);

        $this->assertDatabaseHas('users', ['username' => 'admin', 'role' => 'admin']);
        $this->assertDatabaseHas('fakultas', ['kode_fakultas' => 'FTI']);
        $this->assertDatabaseHas('prodi', ['kode_prodi' => 'TI']);
        $this->assertDatabaseHas('periode', ['status_aktif' => true]);
        $this->assertDatabaseHas('skala_nilai', ['nilai_huruf' => 'A']);
    }

    public function test_fakultas_crud_and_delete_protection(): void
    {
        $this->seed(DatabaseSeeder::class);
        $this->actingAsAdmin();

        $indexResponse = $this->getJson('/api/admin/fakultas?search=FTI');
        $indexResponse->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.kode_fakultas', 'FTI')
            ->assertJsonPath('data.0.jumlah_prodi', 2);

        $this->postJson('/api/admin/fakultas', [
            'kode_fakultas' => 'FTI',
            'nama_fakultas' => 'Duplikat FTI',
        ])->assertStatus(422)
            ->assertJsonValidationErrors(['kode_fakultas']);

        $createResponse = $this->postJson('/api/admin/fakultas', [
            'kode_fakultas' => 'FSM',
            'nama_fakultas' => 'Fakultas Sains dan Matematika',
        ]);
        $createResponse->assertCreated()
            ->assertJsonPath('data.kode_fakultas', 'FSM')
            ->assertJsonPath('data.jumlah_prodi', 0);

        $createdId = $createResponse->json('data.id');

        $this->getJson("/api/admin/fakultas/{$createdId}")
            ->assertOk()
            ->assertJsonPath('data.kode_fakultas', 'FSM');

        $this->putJson("/api/admin/fakultas/{$createdId}", [
            'kode_fakultas' => 'FSM',
            'nama_fakultas' => 'Fakultas Sains & Matematika',
        ])->assertOk()
            ->assertJsonPath('data.nama_fakultas', 'Fakultas Sains & Matematika');

        $fti = Fakultas::where('kode_fakultas', 'FTI')->firstOrFail();
        $this->deleteJson("/api/admin/fakultas/{$fti->id}")
            ->assertStatus(409);

        $this->deleteJson("/api/admin/fakultas/{$createdId}")
            ->assertOk();
        $this->assertDatabaseMissing('fakultas', ['id' => $createdId]);
    }

    public function test_prodi_crud_filtering_and_delete_protection(): void
    {
        $this->seed(DatabaseSeeder::class);
        $this->actingAsAdmin();

        $fti = Fakultas::where('kode_fakultas', 'FTI')->firstOrFail();
        $feb = Fakultas::where('kode_fakultas', 'FEB')->firstOrFail();

        $this->getJson("/api/admin/prodi?fakultas_id={$fti->id}&search=Informatika")
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.kode_prodi', 'TI')
            ->assertJsonPath('data.0.kode_fakultas', 'FTI');

        $this->postJson('/api/admin/prodi', [
            'fakultas_id' => 99999,
            'kode_prodi' => 'TI',
            'nama_prodi' => 'Duplikat TI',
        ])->assertStatus(422)
            ->assertJsonValidationErrors(['fakultas_id', 'kode_prodi']);

        $createResponse = $this->postJson('/api/admin/prodi', [
            'fakultas_id' => $feb->id,
            'kode_prodi' => 'MN',
            'nama_prodi' => 'Manajemen',
        ]);
        $createResponse->assertCreated()
            ->assertJsonPath('data.kode_prodi', 'MN')
            ->assertJsonPath('data.fakultas.kode_fakultas', 'FEB');

        $prodiId = $createResponse->json('data.id_prodi');

        $this->getJson("/api/admin/prodi/{$prodiId}")
            ->assertOk()
            ->assertJsonPath('data.nama_prodi', 'Manajemen');

        $this->putJson("/api/admin/prodi/{$prodiId}", [
            'fakultas_id' => $feb->id,
            'kode_prodi' => 'MNJ',
            'nama_prodi' => 'Manajemen Bisnis',
        ])->assertOk()
            ->assertJsonPath('data.kode_prodi', 'MNJ')
            ->assertJsonPath('data.nama_prodi', 'Manajemen Bisnis');

        $prodiTi = Prodi::where('kode_prodi', 'TI')->firstOrFail();
        $this->deleteJson("/api/admin/prodi/{$prodiTi->id_prodi}")
            ->assertStatus(409);

        $this->deleteJson("/api/admin/prodi/{$prodiId}")
            ->assertOk();
        $this->assertDatabaseMissing('prodi', ['id_prodi' => $prodiId]);
    }
}

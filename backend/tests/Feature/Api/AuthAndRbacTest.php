<?php

namespace Tests\Feature\Api;

use App\Models\User;
use Database\Seeders\DatabaseSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class AuthAndRbacTest extends TestCase
{
    use RefreshDatabase;

    public function test_login_me_and_logout_with_sanctum_token(): void
    {
        $this->seed(DatabaseSeeder::class);

        $this->postJson('/api/login', [
            'username' => '672024045',
            'password' => 'wrong-password',
        ])->assertStatus(401);

        $loginRes = $this->postJson('/api/login', [
            'username' => '672024045',
            'password' => 'Mahasiswa123!',
        ]);

        $loginRes->assertOk()
            ->assertJsonPath('data.user.username', '672024045')
            ->assertJsonPath('data.user.role', 'mahasiswa')
            ->assertJsonPath('data.user.mahasiswa.nim', '672024045');

        $token = $loginRes->json('data.token');
        $this->assertNotEmpty($token);

        $this->withToken($token)
            ->getJson('/api/me')
            ->assertOk()
            ->assertJsonPath('data.role', 'mahasiswa')
            ->assertJsonPath('data.mahasiswa.prodi.kode_prodi', 'TI');

        $this->withToken($token)
            ->postJson('/api/logout')
            ->assertOk();

        $this->assertDatabaseCount('personal_access_tokens', 0);
    }

    public function test_unauthenticated_and_cross_role_access_are_blocked(): void
    {
        $this->seed(DatabaseSeeder::class);

        $this->getJson('/api/me')->assertStatus(401);
        $this->getJson('/api/admin/dashboard')->assertStatus(401);
        $this->getJson('/api/mahasiswa/krs')->assertStatus(401);
        $this->getJson('/api/dosen/kelas')->assertStatus(401);

        $mhs = User::where('username', '672024045')->firstOrFail();
        Sanctum::actingAs($mhs);
        $this->getJson('/api/admin/fakultas')->assertStatus(403);
        $this->getJson('/api/dosen/kelas')->assertStatus(403);
        $this->getJson('/api/mahasiswa/profil')->assertOk();

        $dosen = User::where('username', 'dosen1')->firstOrFail();
        Sanctum::actingAs($dosen);
        $this->getJson('/api/admin/users')->assertStatus(403);
        $this->getJson('/api/mahasiswa/krs')->assertStatus(403);
        $this->getJson('/api/dosen/kelas')->assertOk();
    }
}

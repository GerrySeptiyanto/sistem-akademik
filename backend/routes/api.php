<?php

use App\Http\Controllers\Api\Admin\DashboardController as AdminDashboardController;
use App\Http\Controllers\Api\Admin\DosenController;
use App\Http\Controllers\Api\Admin\FakultasController;
use App\Http\Controllers\Api\Admin\KelasController as AdminKelasController;
use App\Http\Controllers\Api\Admin\MahasiswaController;
use App\Http\Controllers\Api\Admin\MatakuliahController;
use App\Http\Controllers\Api\Admin\PeriodeController;
use App\Http\Controllers\Api\Admin\ProdiController;
use App\Http\Controllers\Api\Admin\SkalaNilaiController;
use App\Http\Controllers\Api\Admin\UserController;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\Dosen\KelasController as DosenKelasController;
use App\Http\Controllers\Api\Dosen\NilaiController as DosenNilaiController;
use App\Http\Controllers\Api\Dosen\PertemuanController as DosenPertemuanController;
use App\Http\Controllers\Api\Mahasiswa\KrsController as MahasiswaKrsController;
use App\Http\Controllers\Api\Mahasiswa\PortalController as MahasiswaPortalController;
use Illuminate\Support\Facades\Route;

// Autentikasi (PRA-01)
Route::post('/login', [AuthController::class, 'login']);

Route::middleware('auth:sanctum')->group(function () {
    Route::post('/logout', [AuthController::class, 'logout']);
    Route::get('/me', [AuthController::class, 'me']);

    // Portal Admin (UC-A01 s.d. UC-A08)
    Route::prefix('admin')->middleware('role:admin')->group(function () {
        Route::get('dashboard', [AdminDashboardController::class, 'index']);

        Route::apiResource('users', UserController::class)
            ->parameters(['users' => 'user']);

        Route::apiResource('fakultas', FakultasController::class)
            ->parameters(['fakultas' => 'fakultas']);

        Route::apiResource('prodi', ProdiController::class)
            ->parameters(['prodi' => 'prodi']);

        Route::apiResource('mahasiswa', MahasiswaController::class)
            ->parameters(['mahasiswa' => 'mahasiswa']);

        Route::apiResource('dosen', DosenController::class)
            ->parameters(['dosen' => 'dosen']);

        Route::apiResource('mata-kuliah', MatakuliahController::class)
            ->parameters(['mata-kuliah' => 'matakuliah']);

        Route::apiResource('periode', PeriodeController::class)
            ->parameters(['periode' => 'periode']);

        Route::put('jadwal-krs/{periode}', [PeriodeController::class, 'updateJadwalKrs']);

        Route::apiResource('kelas', AdminKelasController::class)
            ->parameters(['kelas' => 'kelas']);

        Route::apiResource('skala-nilai', SkalaNilaiController::class)
            ->parameters(['skala-nilai' => 'skalaNilai']);
    });

    // Portal Mahasiswa (UC-M01 s.d. UC-M06)
    Route::prefix('mahasiswa')->middleware('role:mahasiswa')->group(function () {
        Route::get('dashboard', [MahasiswaPortalController::class, 'dashboard']);
        Route::get('profil', [MahasiswaPortalController::class, 'profil']);
        Route::get('kelas-tersedia', [MahasiswaPortalController::class, 'kelasTersedia']);
        Route::get('krs', [MahasiswaKrsController::class, 'index']);
        Route::post('krs/ambil', [MahasiswaKrsController::class, 'ambil']);
        Route::post('krs/{idKrsDetail}/batal', [MahasiswaKrsController::class, 'batal']);
        Route::get('jadwal', [MahasiswaPortalController::class, 'jadwal']);
        Route::get('nilai', [MahasiswaPortalController::class, 'nilai']);
        Route::get('absensi', [MahasiswaPortalController::class, 'absensi']);
    });

    // Portal Dosen (UC-D01 s.d. UC-D05)
    Route::prefix('dosen')->middleware('role:dosen')->group(function () {
        Route::get('dashboard', [DosenKelasController::class, 'dashboard']);
        Route::get('kelas', [DosenKelasController::class, 'index']);
        Route::get('kelas/{kelas}/peserta', [DosenKelasController::class, 'peserta']);

        Route::get('kelas/{kelas}/pertemuan', [DosenPertemuanController::class, 'index']);
        Route::post('kelas/{kelas}/pertemuan', [DosenPertemuanController::class, 'store']);
        Route::delete('kelas/{kelas}/pertemuan/{pertemuan}', [DosenPertemuanController::class, 'destroy']);

        Route::get('kelas/{kelas}/pertemuan/{pertemuan}/absensi', [DosenPertemuanController::class, 'absensi']);
        Route::post('kelas/{kelas}/pertemuan/{pertemuan}/absensi', [DosenPertemuanController::class, 'simpanAbsensi']);

        Route::get('kelas/{kelas}/nilai', [DosenNilaiController::class, 'index']);
        Route::post('kelas/{kelas}/nilai', [DosenNilaiController::class, 'store']);
    });
});

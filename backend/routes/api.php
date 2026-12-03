<?php

use App\Http\Controllers\Api\Admin\FakultasController;
use App\Http\Controllers\Api\Admin\ProdiController;
use Illuminate\Support\Facades\Route;

Route::prefix('admin')->group(function () {
    Route::apiResource('fakultas', FakultasController::class)
        ->parameters(['fakultas' => 'fakultas']);

    Route::apiResource('prodi', ProdiController::class)
        ->parameters(['prodi' => 'prodi']);
});

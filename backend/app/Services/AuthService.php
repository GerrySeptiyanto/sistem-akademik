<?php

namespace App\Services;

use App\Models\User;

class AuthService
{
    /**
     * Bentuk payload profil pengguna lengkap sesuai peran (admin, dosen, mahasiswa).
     *
     * @return array<string, mixed>
     */
    public function formatUser(User $user): array
    {
        $base = [
            'id_user' => $user->id_user,
            'username' => $user->username,
            'role' => $user->role,
        ];

        if ($user->role === User::ROLE_MAHASISWA) {
            $user->loadMissing('mahasiswa.prodi.fakultas');
            $mhs = $user->mahasiswa;

            return [
                ...$base,
                'nama' => $mhs?->nama ?? $user->username,
                'mahasiswa' => $mhs ? [
                    'id_mahasiswa' => $mhs->id_mahasiswa,
                    'id_user' => $mhs->id_user,
                    'id_prodi' => $mhs->id_prodi,
                    'nim' => $mhs->nim,
                    'nama' => $mhs->nama,
                    'prodi' => $mhs->prodi ? [
                        'id_prodi' => $mhs->prodi->id_prodi,
                        'fakultas_id' => $mhs->prodi->fakultas_id,
                        'kode_prodi' => $mhs->prodi->kode_prodi,
                        'nama_prodi' => $mhs->prodi->nama_prodi,
                        'fakultas' => $mhs->prodi->fakultas ? [
                            'id' => $mhs->prodi->fakultas->id,
                            'kode_fakultas' => $mhs->prodi->fakultas->kode_fakultas,
                            'nama_fakultas' => $mhs->prodi->fakultas->nama_fakultas,
                        ] : null,
                    ] : null,
                ] : null,
            ];
        }

        if ($user->role === User::ROLE_DOSEN) {
            $user->loadMissing('dosen');
            $dosen = $user->dosen;

            return [
                ...$base,
                'nama' => $dosen?->nama ?? $user->username,
                'dosen' => $dosen ? [
                    'id_dosen' => $dosen->id_dosen,
                    'id_user' => $dosen->id_user,
                    'nidn' => $dosen->nidn,
                    'nama' => $dosen->nama,
                ] : null,
            ];
        }

        return [
            ...$base,
            'nama' => 'Administrator SIAKAD',
        ];
    }
}

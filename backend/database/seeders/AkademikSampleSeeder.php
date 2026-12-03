<?php

namespace Database\Seeders;

use App\Models\Absensi;
use App\Models\Dosen;
use App\Models\Kelas;
use App\Models\Krs;
use App\Models\KrsDetail;
use App\Models\Mahasiswa;
use App\Models\Matakuliah;
use App\Models\Nilai;
use App\Models\Periode;
use App\Models\Pertemuan;
use App\Models\Prodi;
use App\Models\SkalaNilai;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;

class AkademikSampleSeeder extends Seeder
{
    /**
     * Seed akun pengguna per role beserta data master dan transaksi akademik contoh.
     */
    public function run(): void
    {
        DB::transaction(function () {
            // 1. Akun Admin
            User::updateOrCreate(
                ['username' => 'admin'],
                [
                    'password' => Hash::make('Admin123!'),
                    'role' => User::ROLE_ADMIN,
                ]
            );

            // 2. Prodi & Periode Aktif
            $prodiTi = Prodi::where('kode_prodi', 'TI')->firstOrFail();
            $prodiSi = Prodi::where('kode_prodi', 'SI')->firstOrFail();
            $periodeAktif = Periode::where('status_aktif', true)->firstOrFail();

            // 3. Dosen
            $userDosen1 = User::updateOrCreate(
                ['username' => 'dosen1'],
                [
                    'password' => Hash::make('Dosen123!'),
                    'role' => User::ROLE_DOSEN,
                ]
            );
            $dosen1 = Dosen::updateOrCreate(
                ['nidn' => '0612058801'],
                [
                    'id_user' => $userDosen1->id_user,
                    'nama' => 'Dr. Andi Pratama, M.Kom.',
                ]
            );

            $userDosen2 = User::updateOrCreate(
                ['username' => 'dosen2'],
                [
                    'password' => Hash::make('Dosen123!'),
                    'role' => User::ROLE_DOSEN,
                ]
            );
            $dosen2 = Dosen::updateOrCreate(
                ['nidn' => '0624099002'],
                [
                    'id_user' => $userDosen2->id_user,
                    'nama' => 'Siti Rahmawati, M.T.',
                ]
            );

            // 4. Mahasiswa
            $userMhs1 = User::updateOrCreate(
                ['username' => '672024045'],
                [
                    'password' => Hash::make('Mahasiswa123!'),
                    'role' => User::ROLE_MAHASISWA,
                ]
            );
            $mhs1 = Mahasiswa::updateOrCreate(
                ['nim' => '672024045'],
                [
                    'id_user' => $userMhs1->id_user,
                    'id_prodi' => $prodiTi->id_prodi,
                    'nama' => 'Gerry Septiyanto',
                ]
            );

            $userMhs2 = User::updateOrCreate(
                ['username' => '672024037'],
                [
                    'password' => Hash::make('Mahasiswa123!'),
                    'role' => User::ROLE_MAHASISWA,
                ]
            );
            Mahasiswa::updateOrCreate(
                ['nim' => '672024037'],
                [
                    'id_user' => $userMhs2->id_user,
                    'id_prodi' => $prodiTi->id_prodi,
                    'nama' => 'Sam Adriano Pane',
                ]
            );

            $userMhs3 = User::updateOrCreate(
                ['username' => '672024054'],
                [
                    'password' => Hash::make('Mahasiswa123!'),
                    'role' => User::ROLE_MAHASISWA,
                ]
            );
            Mahasiswa::updateOrCreate(
                ['nim' => '672024054'],
                [
                    'id_user' => $userMhs3->id_user,
                    'id_prodi' => $prodiSi->id_prodi,
                    'nama' => 'Anindita Aulya Khaerani',
                ]
            );

            // 5. Mata Kuliah
            $mkPbp = Matakuliah::updateOrCreate(
                ['kode_matakuliah' => 'TI301'],
                [
                    'id_prodi' => $prodiTi->id_prodi,
                    'nama_matakuliah' => 'Pemrograman Berorientasi Platform',
                    'sks' => 3,
                    'semester_standar' => 5,
                ]
            );

            $mkBasdat = Matakuliah::updateOrCreate(
                ['kode_matakuliah' => 'TI204'],
                [
                    'id_prodi' => $prodiTi->id_prodi,
                    'nama_matakuliah' => 'Sistem Basis Data',
                    'sks' => 3,
                    'semester_standar' => 3,
                ]
            );

            $mkRpl = Matakuliah::updateOrCreate(
                ['kode_matakuliah' => 'TI305'],
                [
                    'id_prodi' => $prodiTi->id_prodi,
                    'nama_matakuliah' => 'Rekayasa Perangkat Lunak',
                    'sks' => 3,
                    'semester_standar' => 5,
                ]
            );

            Matakuliah::updateOrCreate(
                ['kode_matakuliah' => 'SI201'],
                [
                    'id_prodi' => $prodiSi->id_prodi,
                    'nama_matakuliah' => 'Analisis Proses Bisnis',
                    'sks' => 3,
                    'semester_standar' => 3,
                ]
            );

            // 6. Kelas (jadwal tidak bentrok)
            $kelasPbpA = Kelas::updateOrCreate(
                [
                    'id_matakuliah' => $mkPbp->id_matakuliah,
                    'id_periode' => $periodeAktif->id_periode,
                    'nama_kelas' => 'A',
                ],
                [
                    'id_dosen' => $dosen1->id_dosen,
                    'hari' => 'Senin',
                    'jam_mulai' => '08:00:00',
                    'jam_selesai' => '10:30:00',
                    'ruangan' => 'FTI-301',
                    'kuota' => 40,
                    'jumlah_terisi' => 1,
                ]
            );

            $kelasBasdatA = Kelas::updateOrCreate(
                [
                    'id_matakuliah' => $mkBasdat->id_matakuliah,
                    'id_periode' => $periodeAktif->id_periode,
                    'nama_kelas' => 'A',
                ],
                [
                    'id_dosen' => $dosen2->id_dosen,
                    'hari' => 'Selasa',
                    'jam_mulai' => '10:30:00',
                    'jam_selesai' => '13:00:00',
                    'ruangan' => 'FTI-302',
                    'kuota' => 40,
                    'jumlah_terisi' => 1,
                ]
            );

            Kelas::updateOrCreate(
                [
                    'id_matakuliah' => $mkRpl->id_matakuliah,
                    'id_periode' => $periodeAktif->id_periode,
                    'nama_kelas' => 'A',
                ],
                [
                    'id_dosen' => $dosen1->id_dosen,
                    'hari' => 'Rabu',
                    'jam_mulai' => '13:00:00',
                    'jam_selesai' => '15:30:00',
                    'ruangan' => 'FTI-303',
                    'kuota' => 35,
                    'jumlah_terisi' => 0,
                ]
            );

            // 7. Contoh KRS + Detail + Pertemuan + Absensi + Nilai
            $krsMhs1 = Krs::updateOrCreate(
                [
                    'id_mahasiswa' => $mhs1->id_mahasiswa,
                    'id_periode' => $periodeAktif->id_periode,
                ],
                [
                    'total_sks' => $mkPbp->sks + $mkBasdat->sks,
                ]
            );

            $detailPbp = KrsDetail::firstOrCreate(
                [
                    'id_krs' => $krsMhs1->id_krs,
                    'id_matakuliah' => $mkPbp->id_matakuliah,
                    'status' => KrsDetail::STATUS_AKTIF,
                ],
                [
                    'id_kelas' => $kelasPbpA->id_kelas,
                    'tanggal_ambil' => now(),
                    'tanggal_batal' => null,
                ]
            );

            KrsDetail::firstOrCreate(
                [
                    'id_krs' => $krsMhs1->id_krs,
                    'id_matakuliah' => $mkBasdat->id_matakuliah,
                    'status' => KrsDetail::STATUS_AKTIF,
                ],
                [
                    'id_kelas' => $kelasBasdatA->id_kelas,
                    'tanggal_ambil' => now(),
                    'tanggal_batal' => null,
                ]
            );

            $pertemuan1 = Pertemuan::updateOrCreate(
                [
                    'id_kelas' => $kelasPbpA->id_kelas,
                    'pertemuan_ke' => 1,
                ],
                [
                    'tanggal' => now()->toDateString(),
                ]
            );

            Absensi::updateOrCreate(
                [
                    'id_krs_detail' => $detailPbp->id_krs_detail,
                    'id_pertemuan' => $pertemuan1->id_pertemuan,
                ],
                [
                    'status' => Absensi::STATUS_HADIR,
                ]
            );

            $nilaiAkhir = 88.00;
            $skala = SkalaNilai::konversi($nilaiAkhir);

            Nilai::updateOrCreate(
                ['id_krs_detail' => $detailPbp->id_krs_detail],
                [
                    'nilai_tugas' => 90.00,
                    'nilai_uts' => 86.00,
                    'nilai_uas' => 88.00,
                    'nilai_akhir' => $nilaiAkhir,
                    'nilai_huruf' => $skala?->nilai_huruf ?? 'A',
                    'bobot_mutu' => $skala?->bobot_mutu ?? 4.00,
                ]
            );
        });
    }
}

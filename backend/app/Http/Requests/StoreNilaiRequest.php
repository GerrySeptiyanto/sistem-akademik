<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class StoreNilaiRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'nilai' => ['required', 'array', 'min:1'],
            'nilai.*.id_krs_detail' => ['required', 'integer', 'min:1'],
            'nilai.*.nilai_tugas' => ['required', 'numeric', 'min:0', 'max:100'],
            'nilai.*.nilai_uts' => ['required', 'numeric', 'min:0', 'max:100'],
            'nilai.*.nilai_uas' => ['required', 'numeric', 'min:0', 'max:100'],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'nilai.required' => 'Daftar nilai mahasiswa wajib diisi.',
            'nilai.array' => 'Format data nilai tidak valid.',
            'nilai.min' => 'Daftar nilai tidak boleh kosong.',
            'nilai.*.id_krs_detail.required' => 'ID peserta KRS wajib diisi.',
            'nilai.*.nilai_tugas.required' => 'Nilai tugas wajib diisi.',
            'nilai.*.nilai_tugas.min' => 'Nilai tugas minimal 0.',
            'nilai.*.nilai_tugas.max' => 'Nilai tugas maksimal 100.',
            'nilai.*.nilai_uts.required' => 'Nilai UTS wajib diisi.',
            'nilai.*.nilai_uts.min' => 'Nilai UTS minimal 0.',
            'nilai.*.nilai_uts.max' => 'Nilai UTS maksimal 100.',
            'nilai.*.nilai_uas.required' => 'Nilai UAS wajib diisi.',
            'nilai.*.nilai_uas.min' => 'Nilai UAS minimal 0.',
            'nilai.*.nilai_uas.max' => 'Nilai UAS maksimal 100.',
        ];
    }
}

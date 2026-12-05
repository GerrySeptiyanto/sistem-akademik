<?php

namespace App\Http\Requests;

use App\Models\Absensi;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreAbsensiRequest extends FormRequest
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
            'absensi' => ['required', 'array', 'min:1'],
            'absensi.*.id_krs_detail' => ['required', 'integer', 'min:1'],
            'absensi.*.status' => [
                'required',
                'string',
                Rule::in([
                    Absensi::STATUS_HADIR,
                    Absensi::STATUS_IZIN,
                    Absensi::STATUS_SAKIT,
                    Absensi::STATUS_ALPHA,
                ]),
            ],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'absensi.required' => 'Daftar kehadiran peserta wajib diisi.',
            'absensi.array' => 'Format daftar kehadiran tidak valid.',
            'absensi.min' => 'Daftar kehadiran peserta tidak boleh kosong.',
            'absensi.*.id_krs_detail.required' => 'ID peserta KRS wajib diisi.',
            'absensi.*.status.required' => 'Status kehadiran wajib diisi untuk setiap peserta.',
            'absensi.*.status.in' => 'Status kehadiran harus hadir, izin, sakit, atau alpha.',
        ];
    }
}

<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class UpdateJadwalKrsRequest extends FormRequest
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
            'max_sks' => ['sometimes', 'required', 'integer', 'min:1', 'max:36'],
            'status_aktif' => ['sometimes', 'boolean'],
            'krs_buka' => ['required', 'date'],
            'krs_tutup' => ['required', 'date', 'after:krs_buka'],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'max_sks.min' => 'Batas maksimal SKS harus lebih dari 0.',
            'krs_buka.required' => 'Waktu buka KRS wajib diisi.',
            'krs_tutup.required' => 'Waktu tutup KRS wajib diisi.',
            'krs_tutup.after' => 'Waktu tutup KRS harus setelah waktu buka KRS.',
        ];
    }
}

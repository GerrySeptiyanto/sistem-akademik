<?php

namespace App\Http\Requests;

use App\Models\Kelas;
use App\Models\Pertemuan;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Validator;

class StorePertemuanRequest extends FormRequest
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
            'pertemuan_ke' => ['required', 'integer', 'min:1', 'max:50'],
            'tanggal' => ['required', 'date'],
        ];
    }

    public function after(): array
    {
        return [
            function (Validator $validator) {
                if ($validator->errors()->isNotEmpty()) {
                    return;
                }

                $kelas = $this->route('kelas');
                $kelasId = $kelas instanceof Kelas ? $kelas->id_kelas : (int) $kelas;

                $exists = Pertemuan::where('id_kelas', $kelasId)
                    ->where('pertemuan_ke', (int) $this->input('pertemuan_ke'))
                    ->exists();

                if ($exists) {
                    $validator->errors()->add(
                        'pertemuan_ke',
                        "Pertemuan ke-{$this->input('pertemuan_ke')} sudah ada pada kelas ini."
                    );
                }
            },
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'pertemuan_ke.required' => 'Nomor pertemuan wajib diisi.',
            'pertemuan_ke.min' => 'Nomor pertemuan minimal 1.',
            'tanggal.required' => 'Tanggal pertemuan wajib diisi.',
            'tanggal.date' => 'Format tanggal pertemuan tidak valid.',
        ];
    }
}

<?php

namespace App\Http\Requests;

use App\Models\Matakuliah;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateMatakuliahRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    protected function prepareForValidation(): void
    {
        $this->merge([
            'kode_matakuliah' => is_string($this->kode_matakuliah) ? strtoupper(trim($this->kode_matakuliah)) : $this->kode_matakuliah,
            'nama_matakuliah' => is_string($this->nama_matakuliah) ? trim($this->nama_matakuliah) : $this->nama_matakuliah,
        ]);
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        $matakuliah = $this->route('matakuliah');
        $mkId = $matakuliah instanceof Matakuliah ? $matakuliah->id_matakuliah : $matakuliah;

        return [
            'id_prodi' => ['required', 'integer', 'exists:prodi,id_prodi'],
            'kode_matakuliah' => [
                'required',
                'string',
                'max:20',
                Rule::unique('matakuliah', 'kode_matakuliah')->ignore($mkId, 'id_matakuliah'),
            ],
            'nama_matakuliah' => ['required', 'string', 'max:150'],
            'sks' => ['required', 'integer', 'min:1', 'max:12'],
            'semester_standar' => ['required', 'integer', 'min:1', 'max:14'],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'id_prodi.required' => 'Program studi wajib dipilih.',
            'id_prodi.exists' => 'Program studi tidak ditemukan.',
            'kode_matakuliah.required' => 'Kode mata kuliah wajib diisi.',
            'kode_matakuliah.unique' => 'Kode mata kuliah sudah terdaftar.',
            'nama_matakuliah.required' => 'Nama mata kuliah wajib diisi.',
            'sks.required' => 'SKS wajib diisi.',
            'sks.min' => 'SKS harus lebih dari 0.',
            'semester_standar.required' => 'Semester standar wajib diisi.',
            'semester_standar.min' => 'Semester standar minimal 1.',
        ];
    }
}

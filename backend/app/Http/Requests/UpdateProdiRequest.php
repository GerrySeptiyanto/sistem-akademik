<?php

namespace App\Http\Requests;

use App\Models\Prodi;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateProdiRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    protected function prepareForValidation(): void
    {
        $this->merge([
            'kode_prodi' => is_string($this->kode_prodi) ? trim($this->kode_prodi) : $this->kode_prodi,
            'nama_prodi' => is_string($this->nama_prodi) ? trim($this->nama_prodi) : $this->nama_prodi,
        ]);
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        $prodi = $this->route('prodi');
        $prodiId = $prodi instanceof Prodi ? $prodi->id_prodi : $prodi;

        return [
            'fakultas_id' => ['required', 'integer', 'exists:fakultas,id'],
            'kode_prodi' => [
                'required',
                'string',
                'max:20',
                Rule::unique('prodi', 'kode_prodi')->ignore($prodiId, 'id_prodi'),
            ],
            'nama_prodi' => ['required', 'string', 'max:100'],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'fakultas_id.required' => 'Fakultas wajib dipilih.',
            'fakultas_id.integer' => 'Fakultas tidak valid.',
            'fakultas_id.exists' => 'Fakultas yang dipilih tidak ditemukan.',
            'kode_prodi.required' => 'Kode program studi wajib diisi.',
            'kode_prodi.max' => 'Kode program studi maksimal 20 karakter.',
            'kode_prodi.unique' => 'Kode program studi sudah terdaftar.',
            'nama_prodi.required' => 'Nama program studi wajib diisi.',
            'nama_prodi.max' => 'Nama program studi maksimal 100 karakter.',
        ];
    }
}

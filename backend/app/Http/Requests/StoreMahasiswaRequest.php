<?php

namespace App\Http\Requests;

use App\Models\User;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreMahasiswaRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    protected function prepareForValidation(): void
    {
        $this->merge([
            'nim' => is_string($this->nim) ? trim($this->nim) : $this->nim,
            'nama' => is_string($this->nama) ? trim($this->nama) : $this->nama,
        ]);
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'id_user' => [
                'required',
                'integer',
                Rule::exists('users', 'id_user')->where('role', User::ROLE_MAHASISWA),
                'unique:mahasiswa,id_user',
            ],
            'id_prodi' => ['required', 'integer', 'exists:prodi,id_prodi'],
            'nim' => ['required', 'string', 'max:30', 'unique:mahasiswa,nim'],
            'nama' => ['required', 'string', 'max:150'],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'id_user.required' => 'Akun user mahasiswa wajib dipilih.',
            'id_user.exists' => 'Akun user tidak ditemukan atau tidak memiliki role mahasiswa.',
            'id_user.unique' => 'Akun user sudah terhubung ke mahasiswa lain.',
            'id_prodi.required' => 'Program studi wajib dipilih.',
            'id_prodi.exists' => 'Program studi tidak ditemukan.',
            'nim.required' => 'NIM wajib diisi.',
            'nim.unique' => 'NIM sudah terdaftar.',
            'nama.required' => 'Nama mahasiswa wajib diisi.',
        ];
    }
}

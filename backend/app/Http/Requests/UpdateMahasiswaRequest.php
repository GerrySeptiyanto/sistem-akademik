<?php

namespace App\Http\Requests;

use App\Models\Mahasiswa;
use App\Models\User;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateMahasiswaRequest extends FormRequest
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
        $mahasiswa = $this->route('mahasiswa');
        $mahasiswaId = $mahasiswa instanceof Mahasiswa ? $mahasiswa->id_mahasiswa : $mahasiswa;

        return [
            'id_user' => [
                'required',
                'integer',
                Rule::exists('users', 'id_user')->where('role', User::ROLE_MAHASISWA),
                Rule::unique('mahasiswa', 'id_user')->ignore($mahasiswaId, 'id_mahasiswa'),
            ],
            'id_prodi' => ['required', 'integer', 'exists:prodi,id_prodi'],
            'nim' => [
                'required',
                'string',
                'max:30',
                Rule::unique('mahasiswa', 'nim')->ignore($mahasiswaId, 'id_mahasiswa'),
            ],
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

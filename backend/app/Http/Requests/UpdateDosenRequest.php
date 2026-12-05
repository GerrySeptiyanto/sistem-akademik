<?php

namespace App\Http\Requests;

use App\Models\Dosen;
use App\Models\User;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateDosenRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    protected function prepareForValidation(): void
    {
        $this->merge([
            'nidn' => is_string($this->nidn) ? trim($this->nidn) : $this->nidn,
            'nama' => is_string($this->nama) ? trim($this->nama) : $this->nama,
        ]);
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        $dosen = $this->route('dosen');
        $dosenId = $dosen instanceof Dosen ? $dosen->id_dosen : $dosen;

        return [
            'id_user' => [
                'required',
                'integer',
                Rule::exists('users', 'id_user')->where('role', User::ROLE_DOSEN),
                Rule::unique('dosen', 'id_user')->ignore($dosenId, 'id_dosen'),
            ],
            'nidn' => [
                'required',
                'string',
                'max:30',
                Rule::unique('dosen', 'nidn')->ignore($dosenId, 'id_dosen'),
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
            'id_user.required' => 'Akun user dosen wajib dipilih.',
            'id_user.exists' => 'Akun user tidak ditemukan atau tidak memiliki role dosen.',
            'id_user.unique' => 'Akun user sudah terhubung ke dosen lain.',
            'nidn.required' => 'NIDN wajib diisi.',
            'nidn.unique' => 'NIDN sudah terdaftar.',
            'nama.required' => 'Nama dosen wajib diisi.',
        ];
    }
}

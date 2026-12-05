<?php

namespace App\Http\Requests;

use App\Models\User;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Validator;

class UpdateUserRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    protected function prepareForValidation(): void
    {
        $this->merge([
            'username' => is_string($this->username) ? trim($this->username) : $this->username,
            'role' => is_string($this->role) ? trim(mb_strtolower($this->role)) : $this->role,
        ]);
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        $user = $this->route('user');
        $userId = $user instanceof User ? $user->id_user : $user;

        return [
            'username' => [
                'required',
                'string',
                'max:100',
                Rule::unique('users', 'username')->ignore($userId, 'id_user'),
            ],
            'password' => ['nullable', 'string', 'min:6', 'max:255'],
            'role' => ['required', 'string', Rule::in([User::ROLE_ADMIN, User::ROLE_DOSEN, User::ROLE_MAHASISWA])],
        ];
    }

    public function after(): array
    {
        return [
            function (Validator $validator) {
                $user = $this->route('user');
                if (! $user instanceof User) {
                    return;
                }

                if ($user->mahasiswa()->exists() && $this->input('role') !== User::ROLE_MAHASISWA) {
                    $validator->errors()->add('role', 'Role tidak dapat diubah karena akun masih terhubung ke data mahasiswa.');
                }

                if ($user->dosen()->exists() && $this->input('role') !== User::ROLE_DOSEN) {
                    $validator->errors()->add('role', 'Role tidak dapat diubah karena akun masih terhubung ke data dosen.');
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
            'username.required' => 'Username wajib diisi.',
            'username.unique' => 'Username sudah terdaftar.',
            'password.min' => 'Password minimal 6 karakter.',
            'role.required' => 'Role wajib dipilih.',
            'role.in' => 'Role harus salah satu dari admin, dosen, atau mahasiswa.',
        ];
    }
}

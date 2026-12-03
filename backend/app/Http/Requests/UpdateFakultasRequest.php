<?php

namespace App\Http\Requests;

use App\Models\Fakultas;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateFakultasRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    protected function prepareForValidation(): void
    {
        $this->merge([
            'kode_fakultas' => is_string($this->kode_fakultas) ? trim($this->kode_fakultas) : $this->kode_fakultas,
            'nama_fakultas' => is_string($this->nama_fakultas) ? trim($this->nama_fakultas) : $this->nama_fakultas,
        ]);
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        $fakultas = $this->route('fakultas');
        $fakultasId = $fakultas instanceof Fakultas ? $fakultas->id : $fakultas;

        return [
            'kode_fakultas' => [
                'required',
                'string',
                'max:20',
                Rule::unique('fakultas', 'kode_fakultas')->ignore($fakultasId),
            ],
            'nama_fakultas' => ['required', 'string', 'max:100'],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'kode_fakultas.required' => 'Kode fakultas wajib diisi.',
            'kode_fakultas.max' => 'Kode fakultas maksimal 20 karakter.',
            'kode_fakultas.unique' => 'Kode fakultas sudah terdaftar.',
            'nama_fakultas.required' => 'Nama fakultas wajib diisi.',
            'nama_fakultas.max' => 'Nama fakultas maksimal 100 karakter.',
        ];
    }
}

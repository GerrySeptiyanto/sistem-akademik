<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class AmbilKelasRequest extends FormRequest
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
            'id_kelas' => ['required', 'integer', 'min:1'],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'id_kelas.required' => 'Kelas wajib dipilih.',
            'id_kelas.integer' => 'ID kelas tidak valid.',
        ];
    }
}

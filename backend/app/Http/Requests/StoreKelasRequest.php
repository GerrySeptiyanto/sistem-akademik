<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreKelasRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    protected function prepareForValidation(): void
    {
        $normalizeTime = static function ($value): mixed {
            if (! is_string($value)) {
                return $value;
            }
            $trimmed = trim($value);

            return preg_match('/^\d{2}:\d{2}$/', $trimmed) ? $trimmed.':00' : $trimmed;
        };

        $this->merge([
            'nama_kelas' => is_string($this->nama_kelas) ? trim($this->nama_kelas) : $this->nama_kelas,
            'hari' => is_string($this->hari) ? ucfirst(mb_strtolower(trim($this->hari))) : $this->hari,
            'jam_mulai' => $normalizeTime($this->jam_mulai),
            'jam_selesai' => $normalizeTime($this->jam_selesai),
            'ruangan' => is_string($this->ruangan) ? trim($this->ruangan) : $this->ruangan,
        ]);
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'id_matakuliah' => ['required', 'integer', 'exists:matakuliah,id_matakuliah'],
            'id_dosen' => ['required', 'integer', 'exists:dosen,id_dosen'],
            'id_periode' => ['required', 'integer', 'exists:periode,id_periode'],
            'nama_kelas' => [
                'required',
                'string',
                'max:20',
                Rule::unique('kelas', 'nama_kelas')
                    ->where('id_matakuliah', $this->input('id_matakuliah'))
                    ->where('id_periode', $this->input('id_periode')),
            ],
            'hari' => ['required', 'string', Rule::in(['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu', 'Minggu'])],
            'jam_mulai' => ['required', 'date_format:H:i:s'],
            'jam_selesai' => ['required', 'date_format:H:i:s', 'after:jam_mulai'],
            'ruangan' => ['required', 'string', 'max:50'],
            'kuota' => ['required', 'integer', 'min:1', 'max:500'],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'id_matakuliah.required' => 'Mata kuliah wajib dipilih.',
            'id_dosen.required' => 'Dosen pengampu wajib dipilih.',
            'id_periode.required' => 'Periode wajib dipilih.',
            'nama_kelas.required' => 'Nama kelas wajib diisi.',
            'nama_kelas.unique' => 'Nama kelas sudah ada untuk mata kuliah dan periode ini.',
            'hari.required' => 'Hari wajib dipilih.',
            'hari.in' => 'Hari tidak valid.',
            'jam_mulai.required' => 'Jam mulai wajib diisi.',
            'jam_mulai.date_format' => 'Format jam mulai harus HH:MM atau HH:MM:SS.',
            'jam_selesai.required' => 'Jam selesai wajib diisi.',
            'jam_selesai.date_format' => 'Format jam selesai harus HH:MM atau HH:MM:SS.',
            'jam_selesai.after' => 'Jam selesai harus setelah jam mulai.',
            'ruangan.required' => 'Ruangan wajib diisi.',
            'kuota.required' => 'Kuota kelas wajib diisi.',
            'kuota.min' => 'Kuota kelas harus lebih dari 0.',
        ];
    }
}

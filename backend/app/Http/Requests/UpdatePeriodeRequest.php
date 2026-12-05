<?php

namespace App\Http\Requests;

use App\Models\Periode;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdatePeriodeRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    protected function prepareForValidation(): void
    {
        $this->merge([
            'tahun_ajaran' => is_string($this->tahun_ajaran) ? trim($this->tahun_ajaran) : $this->tahun_ajaran,
            'semester' => is_string($this->semester) ? trim(mb_strtolower($this->semester)) : $this->semester,
            'status_aktif' => $this->boolean('status_aktif'),
        ]);
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        $periode = $this->route('periode');
        $periodeId = $periode instanceof Periode ? $periode->id_periode : $periode;

        return [
            'tahun_ajaran' => [
                'required',
                'string',
                'max:20',
                Rule::unique('periode', 'tahun_ajaran')
                    ->where('semester', $this->input('semester'))
                    ->ignore($periodeId, 'id_periode'),
            ],
            'semester' => ['required', 'string', Rule::in([Periode::SEMESTER_GANJIL, Periode::SEMESTER_GENAP, Periode::SEMESTER_ANTARA])],
            'status_aktif' => ['boolean'],
            'max_sks' => ['required', 'integer', 'min:1', 'max:36'],
            'krs_buka' => ['required', 'date'],
            'krs_tutup' => ['required', 'date', 'after:krs_buka'],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'tahun_ajaran.required' => 'Tahun ajaran wajib diisi.',
            'tahun_ajaran.unique' => 'Kombinasi tahun ajaran dan semester sudah terdaftar.',
            'semester.required' => 'Semester wajib dipilih.',
            'semester.in' => 'Semester harus ganjil, genap, atau antara.',
            'max_sks.required' => 'Batas maksimal SKS wajib diisi.',
            'max_sks.min' => 'Batas maksimal SKS harus lebih dari 0.',
            'krs_buka.required' => 'Waktu buka KRS wajib diisi.',
            'krs_tutup.required' => 'Waktu tutup KRS wajib diisi.',
            'krs_tutup.after' => 'Waktu tutup KRS harus setelah waktu buka KRS.',
        ];
    }
}

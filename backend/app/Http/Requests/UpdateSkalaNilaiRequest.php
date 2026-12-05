<?php

namespace App\Http\Requests;

use App\Models\SkalaNilai;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Validator;

class UpdateSkalaNilaiRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    protected function prepareForValidation(): void
    {
        $this->merge([
            'nilai_huruf' => is_string($this->nilai_huruf) ? strtoupper(trim($this->nilai_huruf)) : $this->nilai_huruf,
        ]);
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        $skala = $this->route('skalaNilai');
        $skalaId = $skala instanceof SkalaNilai ? $skala->id_skala : $skala;

        return [
            'nilai_min' => ['required', 'numeric', 'min:0', 'max:100'],
            'nilai_max' => ['required', 'numeric', 'gte:nilai_min', 'max:100'],
            'nilai_huruf' => [
                'required',
                'string',
                'max:5',
                Rule::unique('skala_nilai', 'nilai_huruf')->ignore($skalaId, 'id_skala'),
            ],
            'bobot_mutu' => ['required', 'numeric', 'min:0', 'max:4'],
        ];
    }

    public function after(): array
    {
        return [
            function (Validator $validator) {
                if ($validator->errors()->isNotEmpty()) {
                    return;
                }

                $skala = $this->route('skalaNilai');
                $skalaId = $skala instanceof SkalaNilai ? $skala->id_skala : $skala;
                $min = (float) $this->input('nilai_min');
                $max = (float) $this->input('nilai_max');

                $overlap = SkalaNilai::query()
                    ->where('id_skala', '!=', $skalaId)
                    ->where('nilai_min', '<=', $max)
                    ->where('nilai_max', '>=', $min)
                    ->exists();

                if ($overlap) {
                    $validator->errors()->add(
                        'nilai_min',
                        'Rentang nilai tumpang tindih dengan skala nilai lain.'
                    );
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
            'nilai_min.required' => 'Nilai minimum wajib diisi.',
            'nilai_max.required' => 'Nilai maksimum wajib diisi.',
            'nilai_max.gte' => 'Nilai maksimum tidak boleh lebih kecil dari nilai minimum.',
            'nilai_huruf.required' => 'Nilai huruf wajib diisi.',
            'nilai_huruf.unique' => 'Nilai huruf sudah terdaftar.',
            'bobot_mutu.required' => 'Bobot mutu wajib diisi.',
        ];
    }
}

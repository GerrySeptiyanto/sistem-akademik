export function validateRequired(fields, values) {
  const errors = {};
  fields.forEach(({ name, label }) => {
    const val = values[name];
    if (val === undefined || val === null || String(val).trim() === '') {
      errors[name] = `${label} wajib diisi.`;
    }
  });
  return errors;
}

export function validatePositiveNumber(value, label) {
  const num = Number(value);
  if (Number.isNaN(num) || num <= 0) {
    return `${label} harus berupa angka lebih dari 0.`;
  }
  return null;
}

export function validateScoreRange(value, label) {
  const num = Number(value);
  if (value === '' || value === null || value === undefined) {
    return `${label} wajib diisi.`;
  }
  if (Number.isNaN(num) || num < 0 || num > 100) {
    return `${label} harus berada di antara 0 sampai 100.`;
  }
  return null;
}

export const SEMESTER_OPTIONS = [
  { value: 'Ganjil', label: 'Ganjil' },
  { value: 'Genap', label: 'Genap' },
  { value: 'Antara', label: 'Antara / Pendek' },
];

export const INITIAL_PERIODE_FORM = {
  tahun_ajaran: '',
  semester: 'Ganjil',
  status_aktif: false,
  max_sks: '24',
  krs_buka: '',
  krs_tutup: '',
};

/**
 * Validasi form periode akademik & jadwal KRS.
 * Set `requireIdentity` false saat hanya memperbarui jadwal KRS pada periode yang sudah ada.
 */
export function validatePeriodeForm(form, { requireIdentity = true } = {}) {
  const requiredFields = [
    ...(requireIdentity
      ? [
          { name: 'tahun_ajaran', label: 'Tahun Ajaran' },
          { name: 'semester', label: 'Semester' },
        ]
      : []),
    { name: 'max_sks', label: 'Maksimal SKS' },
    { name: 'krs_buka', label: 'Waktu KRS Buka' },
    { name: 'krs_tutup', label: 'Waktu KRS Tutup' },
  ];
  const errors = validateRequired(requiredFields, form);
  const sksErr = validatePositiveNumber(form.max_sks, 'Maksimal SKS');
  if (!errors.max_sks && sksErr) errors.max_sks = sksErr;
  if (!errors.krs_buka && !errors.krs_tutup && new Date(form.krs_tutup) <= new Date(form.krs_buka)) {
    errors.krs_tutup = 'Waktu KRS tutup harus setelah waktu KRS buka.';
  }
  return errors;
}

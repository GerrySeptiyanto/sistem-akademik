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

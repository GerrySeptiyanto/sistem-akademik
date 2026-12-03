const HARI_ORDER = {
  Senin: 1,
  Selasa: 2,
  Rabu: 3,
  Kamis: 4,
  Jumat: 5,
  Sabtu: 6,
  Minggu: 7,
};

export const HARI_OPTIONS = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];

export const STATUS_ABSENSI_OPTIONS = [
  { value: 'hadir', label: 'Hadir' },
  { value: 'izin', label: 'Izin' },
  { value: 'sakit', label: 'Sakit' },
  { value: 'alfa', label: 'Alfa' },
];

export function formatDate(value) {
  if (!value) return '-';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(date);
}

export function formatDateTime(value) {
  if (!value) return '-';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

export function formatTimeRange(jamMulai, jamSelesai) {
  if (!jamMulai || !jamSelesai) return '-';
  return `${String(jamMulai).slice(0, 5)} - ${String(jamSelesai).slice(0, 5)}`;
}

export function sortBySchedule(a, b) {
  const dayDiff = (HARI_ORDER[a.hari] || 99) - (HARI_ORDER[b.hari] || 99);
  if (dayDiff !== 0) return dayDiff;
  return String(a.jam_mulai || '').localeCompare(String(b.jam_mulai || ''));
}

export function isTimeOverlap(startA, endA, startB, endB) {
  if (!startA || !endA || !startB || !endB) return false;
  const toMinutes = (timeStr) => {
    const [h, m] = String(timeStr).slice(0, 5).split(':').map(Number);
    return h * 60 + m;
  };
  return toMinutes(startA) < toMinutes(endB) && toMinutes(startB) < toMinutes(endA);
}

export function isScheduleConflict(kelasA, kelasB) {
  if (!kelasA || !kelasB) return false;
  if (kelasA.hari !== kelasB.hari) return false;
  return isTimeOverlap(kelasA.jam_mulai, kelasA.jam_selesai, kelasB.jam_mulai, kelasB.jam_selesai);
}

/**
 * Mengecek apakah periode aktif sedang dalam masa KRS (BR-01).
 */
export function getKrsWindowStatus(periode, now = new Date()) {
  if (!periode || !periode.status_aktif) {
    return { open: false, reason: 'Tidak ada periode akademik yang aktif.' };
  }
  const openAt = periode.krs_buka ? new Date(periode.krs_buka) : null;
  const closeAt = periode.krs_tutup ? new Date(periode.krs_tutup) : null;

  if (!openAt || !closeAt || Number.isNaN(openAt.getTime()) || Number.isNaN(closeAt.getTime())) {
    return { open: false, reason: 'Jadwal buka/tutup KRS belum diatur.' };
  }
  if (now < openAt) {
    return { open: false, reason: `Masa KRS belum dibuka (dibuka ${formatDateTime(openAt)}).` };
  }
  if (now > closeAt) {
    return { open: false, reason: `Masa KRS sudah ditutup pada ${formatDateTime(closeAt)}.` };
  }
  return { open: true, reason: `Masa KRS aktif hingga ${formatDateTime(closeAt)}.` };
}

/**
 * Menghitung pratinjau nilai akhir & konversi huruf berdasar SKALA_NILAI (INC-02).
 * Bobot default: Tugas 30%, UTS 30%, UAS 40% (sesuai asumsi SRS bagian 2.5).
 */
export function calculateFinalScore(tugas, uts, uas) {
  const t = Number(tugas);
  const ut = Number(uts);
  const ua = Number(uas);
  if ([t, ut, ua].some((v) => Number.isNaN(v))) return null;
  return Number((t * 0.3 + ut * 0.3 + ua * 0.4).toFixed(2));
}

export function convertScoreWithScale(nilaiAkhir, skalaList = []) {
  if (nilaiAkhir === null || nilaiAkhir === undefined || Number.isNaN(Number(nilaiAkhir))) {
    return { nilai_huruf: '-', bobot_mutu: 0 };
  }
  const score = Number(nilaiAkhir);
  const matched = skalaList.find(
    (s) => score >= Number(s.nilai_min) && score <= Number(s.nilai_max),
  );
  if (!matched) {
    return { nilai_huruf: '-', bobot_mutu: 0 };
  }
  return {
    nilai_huruf: matched.nilai_huruf,
    bobot_mutu: Number(matched.bobot_mutu),
  };
}

export function formatScore(val) {
  if (val === null || val === undefined || val === '') return '-';
  const num = Number(val);
  return Number.isNaN(num) ? '-' : num.toFixed(2);
}

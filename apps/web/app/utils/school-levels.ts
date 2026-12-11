export interface SchoolLevelPreset {
  code: string;
  label: string;
  defaultGrade: number;
  gradeRangeLabel: string;
}

export const SCHOOL_LEVEL_PRESETS: readonly SchoolLevelPreset[] = [
  { code: 'PAUD', label: 'PAUD / KB', defaultGrade: 1, gradeRangeLabel: '1–2' },
  { code: 'TK', label: 'TK / Taman Kanak-kanak', defaultGrade: 1, gradeRangeLabel: '1–2' },
  { code: 'RA', label: 'RA / Raudhatul Athfal', defaultGrade: 1, gradeRangeLabel: '1–2' },
  { code: 'SD', label: 'SD / Sekolah Dasar', defaultGrade: 1, gradeRangeLabel: '1–6' },
  { code: 'MI', label: 'MI / Madrasah Ibtidaiyah', defaultGrade: 1, gradeRangeLabel: '1–6' },
  { code: 'SMP', label: 'SMP / Sekolah Menengah Pertama', defaultGrade: 7, gradeRangeLabel: '7–9' },
  { code: 'MTs', label: 'MTs / Madrasah Tsanawiyah', defaultGrade: 7, gradeRangeLabel: '7–9' },
  { code: 'SMA', label: 'SMA / Sekolah Menengah Atas', defaultGrade: 10, gradeRangeLabel: '10–12' },
  { code: 'MA', label: 'MA / Madrasah Aliyah', defaultGrade: 10, gradeRangeLabel: '10–12' },
  { code: 'SMK', label: 'SMK / Sekolah Menengah Kejuruan', defaultGrade: 10, gradeRangeLabel: '10–12' },
  { code: 'SLB', label: 'SLB / Sekolah Luar Biasa', defaultGrade: 1, gradeRangeLabel: '1–12' },
  { code: 'PKBM', label: 'PKBM / Pendidikan Kesetaraan', defaultGrade: 1, gradeRangeLabel: '1–12' },
];

export function resolveSchoolLevelMeta(levelCode: string | null | undefined): {
  code: string;
  defaultGrade: number;
  gradeRangeLabel: string;
} {
  const normalized = (levelCode || 'SD').trim().toUpperCase();
  const preset = SCHOOL_LEVEL_PRESETS.find((p) => p.code.toUpperCase() === normalized);
  if (preset) {
    return {
      code: preset.code,
      defaultGrade: preset.defaultGrade,
      gradeRangeLabel: preset.gradeRangeLabel,
    };
  }
  return {
    code: normalized || 'UMUM',
    defaultGrade: 1,
    gradeRangeLabel: '1–12',
  };
}

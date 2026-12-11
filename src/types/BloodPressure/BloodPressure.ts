export interface BloodPressureControl {
  id: string;
  patientUserId: string;
  /** AAAA-MM-DD */
  date: string;
  /** HH:mm */
  time: string;
  systolic: number;
  diastolic: number;
  createdByName: string | null;
}

export interface BloodPressureSummary {
  count: number;
  avgSystolic: number | null;
  avgDiastolic: number | null;
}

export interface BloodPressureList {
  items: BloodPressureControl[];
  summary: BloodPressureSummary;
}

export interface BloodPressureReading {
  date: string;
  time: string;
  systolic: number;
  diastolic: number;
}

export interface BloodPressurePeriod {
  from: string;
  to: string;
}

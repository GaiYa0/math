export interface ValidationCheck {
  id: string;
  ok: boolean;
  detail: string;
}

export interface ValidationReport {
  name: string;
  checks: ValidationCheck[];
  passed: boolean;
}

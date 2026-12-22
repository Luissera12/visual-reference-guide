export const MAX_RULE_MINUTES = 366 * 24 * 60;
export type IndicatorDraft = {
  deadlineMinutes: number | null;
  warningMinutes: number | null;
  businessHoursEnabled: boolean;
  weekdays: number[];
  businessStartMinute: number | null;
  businessEndMinute: number | null;
  responseAlertsEnabled: boolean;
  idleMinutes: number | null;
};

function integerMinutes(value: number | null, label: string): string | null {
  if (value == null) return null;
  if (!Number.isInteger(value) || value < 1 || value > MAX_RULE_MINUTES) {
    return `${label} precisa ser um inteiro de 1 a ${MAX_RULE_MINUTES} minutos.`;
  }
  return null;
}

export function validatePolicyDraft(draft: IndicatorDraft): string | null {
  const deadlineError = integerMinutes(draft.deadlineMinutes, "O prazo");
  if (deadlineError) return deadlineError;
  const idleError = integerMinutes(draft.idleMinutes, "A espera da oportunidade");
  if (idleError) return idleError;
  if (draft.deadlineMinutes == null) {
    if (draft.warningMinutes != null || draft.responseAlertsEnabled || draft.businessHoursEnabled) {
      return "Defina o prazo antes do aviso, do horário comercial ou do alerta de espera.";
    }
    return null;
  }
  if (draft.warningMinutes != null) {
    const warningError = integerMinutes(draft.warningMinutes, "O aviso");
    if (warningError) return warningError;
    if (draft.warningMinutes >= draft.deadlineMinutes) {
      return "O aviso precisa ser menor que o prazo.";
    }
  }
  if (!draft.businessHoursEnabled) {
    return "O prazo só pode ser gravado com o horário comercial ligado.";
  }
  const days = [...new Set(draft.weekdays)];
  if (days.length === 0 || days.some((day) => !Number.isInteger(day) || day < 1 || day > 7)) {
    return "Marque ao menos um dia válido para o horário comercial.";
  }
  if (
    draft.businessStartMinute == null ||
    draft.businessEndMinute == null ||
    !Number.isInteger(draft.businessStartMinute) ||
    !Number.isInteger(draft.businessEndMinute) ||
    draft.businessStartMinute < 0 ||
    draft.businessEndMinute > 1440 ||
    draft.businessStartMinute >= draft.businessEndMinute
  ) {
    return "O horário comercial precisa começar antes de terminar, no mesmo dia.";
  }
  return null;
}

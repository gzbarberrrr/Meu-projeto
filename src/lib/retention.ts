/**
 * Prazos de conservação (RGPD, art. 5.º, n.º 1, alínea e)). A política de privacidade cita estes números.
 * Os dados da conta ficam enquanto a conta existir e são apagados com ela.
 */
export const RETENTION_DAYS = {
  /** Respostas e email de quem fez o quiz mas não criou conta. */
  quizWithoutAccount: 90,
  /** Registo dos lembretes enviados (serve só para não repetir nem passar de 2 por dia). */
  notificationLog: 90,
  /** Emails do funil a quem não chegou a criar conta (o registo da sessão do quiz também sai). */
  funnelEmailLog: 90,
  /** Uso da assistente: depois deste prazo deixa de estar ligado à pessoa (fica só o custo). */
  aiUsageLinked: 365,
} as const;

export function retentionCutoffs(now: Date) {
  const before = (days: number) => new Date(now.getTime() - days * 86_400_000).toISOString();
  return {
    quizWithoutAccount: before(RETENTION_DAYS.quizWithoutAccount),
    notificationLog: before(RETENTION_DAYS.notificationLog),
    funnelEmailLog: before(RETENTION_DAYS.funnelEmailLog),
    aiUsageLinked: before(RETENTION_DAYS.aiUsageLinked),
  };
}

import * as z from "zod";

export const criterionSchema = z.object({
  id: z.string().min(1).max(40),
  label: z.string().min(1).max(80),
  weight: z.number().positive().max(100),
});

export type Criterion = z.infer<typeof criterionSchema>;

/** Rascunho inicial alinhado ao funil. A versão já publicada não muda sozinha. */
export const FUNNEL_CRITERIA: Criterion[] = [
  { id: "qualificacao", label: "Qualificação da necessidade", weight: 20 },
  { id: "contato", label: "Condução do contato", weight: 15 },
  { id: "negociacao", label: "Proposta e negociação", weight: 25 },
  { id: "proximo-passo", label: "Próximo passo combinado", weight: 15 },
  { id: "fechamento", label: "Sinal de fechamento", weight: 25 },
];

export const criteriaSchema = z
  .array(criterionSchema)
  .min(1)
  .superRefine((criteria, ctx) => {
    const total = criteria.reduce((sum, item) => sum + item.weight, 0);
    if (Math.abs(total - 100) > 0.001) {
      ctx.addIssue({
        code: "custom",
        message: "Os pesos da rubrica precisam somar 100.",
      });
    }
  });

// Dados de exemplo para a pré-visualização, copiados da imagem de referência enviada.
export type AnalysisRun = {
  id: string;
  status: string;
  createdAt: string;
  serviceSessionId: string;
  output: unknown;
  notEvaluableReason: string | null;
  evidenceMessageIds: string[];
  usage: { costAmount: string | null; costKnown: boolean } | null;
};

function run(
  n: number,
  time: string,
  summary: string,
  overallScore: number,
  confidence: number,
  evidences: number,
): AnalysisRun {
  return {
    id: `run-${n}`,
    status: "SUCCEEDED",
    createdAt: `2026-12-17T${time}:00-03:00`,
    serviceSessionId: `sessao-${n}`,
    output: { summary, overallScore, confidence },
    notEvaluableReason: null,
    evidenceMessageIds: Array.from({ length: evidences }, (_, i) => `m-${n}-${i}`),
    usage: { costAmount: null, costKnown: false },
  };
}

export const sampleAnalyses: AnalysisRun[] = [
  run(1, "02:28", "O cliente iniciou a conversa com uma saudação e o atendente respondeu com mensagens automáticas de boas-vindas e o link do catálogo.", 1, 0.9, 2),
  run(2, "02:28", "O cliente iniciou contato perguntando sobre as cores e o valor do Ripado WPC. O atendente enviou uma mensagem automática de boas-vindas e um link para o catálogo, sem responder diretamente às dúvidas sobre cores e valores.", 2, 0.95, 4),
  run(3, "02:27", "O cliente iniciou o contato demonstrando interesse em uma chapa lisa de 40cm x 2,90 para fazer forro e perguntou sobre o encaixe.", 2.2, 1, 4),
  run(4, "01:45", "A atendente Liz da transportadora entrou em contato para tratar de notas fiscais e um problema com TAD envolvendo três mercadorias.", 3, 0.9, 5),
  run(5, "01:45", "O cliente demonstrou interesse em ripados WPC, informou as medidas da parede e solicitou orçamento. O atendente enviou os valores e posteriormente gerou uma proposta detalhada com base na área. O cliente calculou o frete, recebeu o valor e informou que iria se organizar e retornar.", 7.8, 1, 6),
  run(6, "01:44", "O cliente solicitou tabelas de produtos e o atendente enviou o link para o catálogo. A qualificação e a negociação ainda estão no início.", 3, 0.9, 3),
  run(7, "01:43", "O cliente demonstrou interesse nos produtos, perguntou sobre valores de placas e o frete para um CEP específico, mas a conversa ainda não concluiu a negociação.", 3.75, 0.9, 4),
  run(8, "01:42", "O cliente informou as medidas para a instalação de ripado WPC em Cuiabá-MT. O vendedor enviou o orçamento detalhado com cálculo de material e condições de pagamento, além de fotos e filmagens do produto.", 6.8, 1, 2),
  run(9, "01:42", "O cliente perguntou sobre as cores disponíveis do Ripado WPC e o vendedor enviou uma saudação e o link do catálogo.", 2.45, 1, 3),
  {
    id: "run-10",
    status: "RUNNING",
    createdAt: "2026-12-17T01:41:00-03:00",
    serviceSessionId: "sessao-10",
    output: null,
    notEvaluableReason: null,
    evidenceMessageIds: [],
    usage: null,
  },
  {
    id: "run-11",
    status: "FAILED",
    createdAt: "2026-12-17T01:41:00-03:00",
    serviceSessionId: "sessao-11",
    output: null,
    notEvaluableReason: "Exemplo de execução com falha, só para mostrar este estado.",
    evidenceMessageIds: [],
    usage: null,
  },
  {
    id: "run-12",
    status: "SKIPPED",
    createdAt: "2026-12-17T01:39:00-03:00",
    serviceSessionId: "sessao-12",
    output: null,
    notEvaluableReason: "Exemplo de conversa ignorada, só para mostrar este estado.",
    evidenceMessageIds: [],
    usage: null,
  },
];

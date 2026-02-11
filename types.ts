
export enum OccurrenceType {
  QUEDA_ARVORE = 'Queda de árvore',
  DESLIZAMENTO = 'Deslizamento',
  RISCO_ESTRUTURAL = 'Risco estrutural',
  EROSAO = 'Erosão',
  OBSTRUCAO_VIA = 'Obstrução de via',
  OUTRO = 'Outro'
}

export enum RiskLevel {
  BAIXO = 'Baixo',
  MEDIO = 'Médio',
  ALTO = 'Alto',
  IMINENTE = 'Iminente'
}

export enum UrgencyLevel {
  IMEDIATO = 'Imediato',
  H24 = '24h',
  PROGRAMAVEL = 'Programável'
}

export interface VistoriaData {
  // Identificação
  data: string;
  hora: string;
  endereco: string;
  bairro: string;
  tecnicoResponsavel: string;
  artNumber: string;
  profissao: string;

  // Ocorrência
  tipoOcorrencia: OccurrenceType[]; // Alterado para Array para seleção múltipla
  outroTipo?: string;
  classificacaoRisco: RiskLevel;
  descricaoRisco: string;

  // Empresa Contratada
  necessitaEmpresa: boolean;
  tipoServico?: string;
  urgencia?: UrgencyLevel;

  // Dados do Funcionário da Contratada (Novo)
  nomeFuncionarioContratada: string;
  funcaoFuncionarioContratada: string;
  artNumeroContratada: string;
  vinculoEmpregaticio: string;

  // Justificativa e Medição
  justificativaAcionamento: string;
  enquadramentoContrato: string;
  metodoMedicao: string; // Este será o "Método de Cálculo"
  metodoCalculoTipo: string; // Peso, Unidade, Litros, Evento, Outro
  quantitativo: string;
  conferenciaFiscal: boolean;

  // Evidências Obrigatórias e Opcionais
  fotoAntes: string;
  fotoDepois: string;
  videoOcorrencia?: string;
  fotos: string[];

  // Observações e Validação
  observacoesTecnicas: string;
  assinaturaFiscal: string;
  nomeLegivelFiscal: string;
  matriculaFiscal: string;
}

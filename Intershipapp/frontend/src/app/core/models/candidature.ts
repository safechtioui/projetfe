export interface CandidatureStageSummary {
  id: number;
  statut?: string;
  typeStage?: string;
  dateDebut?: string;
  dateFin?: string;
}

export interface CandidatureAiAnalysis {
  score: number;
  confidence: number;
  recommendation: string;
  reasons: string[];
  source: string;
  modelVersion: string;
}

export interface Candidature {
  id: number;
  etudiantId?: number;
  etudiantEmail?: string;
  sujetPFE: string;
  description?: string;
  statut: string;
  score?: number;
  dateDepot?: string;
  dateValidation?: string;
  dateEntretien?: string;
  commentaireRH?: string;
  processInstanceId?: string;
  stage?: CandidatureStageSummary;
}

export interface CreateCandidature {
  etudiantId?: number;
  etudiantEmail?: string;
  sujetPFE: string;
  description?: string;
}


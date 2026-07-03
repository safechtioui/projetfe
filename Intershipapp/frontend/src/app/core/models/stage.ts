export interface StageCandidatureSummary {
  id: number;
  sujetPFE?: string;
  statut?: string;
}

export interface Stage {
  id: number;
  candidatureId?: number;
  candidature?: StageCandidatureSummary;
  dateDebut?: string;
  dateFin?: string;
  statut: string;
  sujet?: string;
  typeStage?: string;
  superviseurNom?: string;
  superviseurEmail?: string;
  commentaires?: string;
}

export interface StageUpdateRequest {
  dateDebut: string;
  dateFin: string;
  sujet?: string;
  typeStage: string;
  superviseurNom?: string;
  superviseurEmail?: string;
  commentaires?: string;
  statut: string;
}




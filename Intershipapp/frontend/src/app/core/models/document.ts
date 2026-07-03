export type DocumentType =
  | 'CV'
  | 'LETTRE_MOTIVATION'
  | 'CONVENTION'
  | 'RAPPORT'
  | 'PRESENTATION'
  | 'ATTESTATION'
  | 'AUTRE';

export interface DocumentItem {
  id: number;
  candidatureId: number;
  nom: string;
  type: DocumentType;
  etudiantNom?: string;
  etudiantPrenom?: string;
  etudiantEmail?: string;
  ecole?: string;
  sujetPFE?: string;
  dateUpload?: string;
  taille?: number;
  contentType?: string;
}

export interface Attestation {
  id: number;
  stageId?: number;
  dateGeneration?: string;
  pdfPath?: string;
  alfrescoId?: string;
  type: string;
}

export interface AttestationRequest {
  stageId: number;
  type: string;
}






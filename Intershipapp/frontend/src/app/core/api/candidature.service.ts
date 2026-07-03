import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Candidature, CreateCandidature, CandidatureAiAnalysis } from '../models/candidature';

@Injectable({ providedIn: 'root' })
export class CandidatureService {
  private base = '/api/candidatures';

  constructor(private http: HttpClient) {}

  list(params?: { statut?: string }): Observable<Candidature[]> {
    return this.http.get<Candidature[]>(this.base, { params });
  }

  create(dto: CreateCandidature): Observable<Candidature> {
    return this.http.post<Candidature>(this.base, dto);
  }

  listMine(): Observable<Candidature[]> {
    return this.http.get<Candidature[]>(`${this.base}/me`);
  }

  updateStatut(
    id: number,
    statut: string,
    commentaireRH?: string
  ): Observable<Candidature> {
    const params: Record<string, string> = { statut };
    if (commentaireRH !== undefined) {
      params['commentaireRH'] = commentaireRH;
    }
    return this.http.patch<Candidature>(`${this.base}/${id}/statut`, {}, { params });
  }

  getAiAnalysis(id: number): Observable<CandidatureAiAnalysis> {
    return this.http.get<CandidatureAiAnalysis>(`${this.base}/${id}/ai-analysis`);
  }
}


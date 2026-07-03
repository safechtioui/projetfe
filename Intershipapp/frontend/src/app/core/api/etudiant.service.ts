import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

export interface EtudiantRequest {
  nom: string;
  prenom: string;
  email: string;
  telephone: string;
  ecole: string;
  niveau: string;
  moyenne: number | null;
  competences?: string;
}

export interface EtudiantProfile extends EtudiantRequest {
  id: number;
  keycloakId?: string;
  createdAt?: string;
}

@Injectable({ providedIn: 'root' })
export class EtudiantService {
  private base = '/api/etudiants';

  constructor(private http: HttpClient) {}

  create(dto: EtudiantRequest): Observable<unknown> {
    return this.http.post(this.base, dto);
  }

  createMe(dto: EtudiantRequest): Observable<EtudiantProfile> {
    return this.http.post<EtudiantProfile>(`${this.base}/me`, dto);
  }

  getMe(): Observable<EtudiantProfile | null> {
    return this.http.get<EtudiantProfile | null>(`${this.base}/me`);
  }
}

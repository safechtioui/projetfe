import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Stage, StageUpdateRequest } from '../models/stage';

@Injectable({ providedIn: 'root' })
export class StageService {
  private base = '/api/stages';

  constructor(private http: HttpClient) {}

  list(): Observable<Stage[]> {
    return this.http.get<Stage[]>(this.base);
  }

  createFromCandidature(
    candidatureId: number,
    dto: StageUpdateRequest
  ): Observable<Stage> {
    return this.http.post<Stage>(`${this.base}/candidature/${candidatureId}`, dto);
  }

  update(id: number, dto: StageUpdateRequest): Observable<Stage> {
    return this.http.put<Stage>(`${this.base}/${id}`, dto);
  }
}






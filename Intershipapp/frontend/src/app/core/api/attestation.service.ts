import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Attestation, AttestationRequest } from '../models/attestation';

@Injectable({ providedIn: 'root' })
export class AttestationService {
  private base = '/api/attestations';

  constructor(private http: HttpClient) {}

  list(): Observable<Attestation[]> {
    return this.http.get<Attestation[]>(this.base);
  }

  generate(dto: AttestationRequest): Observable<Attestation> {
    return this.http.post<Attestation>(this.base, dto);
  }

  download(attestationId: number): Observable<Blob> {
    return this.http.get(`${this.base}/${attestationId}/pdf`, {
      responseType: 'blob',
    });
  }
}





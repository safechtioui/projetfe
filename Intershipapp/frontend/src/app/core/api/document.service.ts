import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { DocumentItem, DocumentType } from '../models/document';

@Injectable({ providedIn: 'root' })
export class DocumentService {
  private base = '/api/documents';

  constructor(private http: HttpClient) {}

  listByCandidature(candidatureId: number): Observable<DocumentItem[]> {
    return this.http.get<DocumentItem[]>(`${this.base}/candidatures/${candidatureId}`);
  }

  search(params?: {
    query?: string;
    type?: DocumentType | '';
    dateFrom?: string;
    dateTo?: string;
  }): Observable<DocumentItem[]> {
    const httpParams: Record<string, string> = {};
    if (params?.query) httpParams['query'] = params.query;
    if (params?.type) httpParams['type'] = params.type;
    if (params?.dateFrom) httpParams['dateFrom'] = params.dateFrom;
    if (params?.dateTo) httpParams['dateTo'] = params.dateTo;
    return this.http.get<DocumentItem[]>(`${this.base}/search`, { params: httpParams });
  }

  upload(candidatureId: number, type: DocumentType, file: File): Observable<DocumentItem> {
    const formData = new FormData();
    formData.append('type', type);
    formData.append('file', file);
    return this.http.post<DocumentItem>(`${this.base}/candidatures/${candidatureId}/upload`, formData);
  }

  downloadUrl(documentId: number) {
    return `${this.base}/${documentId}/download`;
  }

  download(documentId: number): Observable<Blob> {
    return this.http.get(`${this.base}/${documentId}/download`, {
      responseType: 'blob',
    });
  }
}

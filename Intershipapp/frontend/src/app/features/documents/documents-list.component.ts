import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { TableModule } from 'primeng/table';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { SelectModule } from 'primeng/select';
import { DocumentService } from '../../core/api/document.service';
import { DocumentItem, DocumentType } from '../../core/models/document';

@Component({
  selector: 'app-documents-list',
  standalone: true,
  imports: [CommonModule, FormsModule, TableModule, ButtonModule, InputTextModule, SelectModule],
  template: `
    <section class="page">
      <header class="hero">
        <div>
          <span class="eyebrow">RH / Documents</span>
          <h2>Recherche documentaire</h2>
          <p>Retrouvez les pieces par etudiant, ecole, date ou sujet.</p>
        </div>
      </header>

      <div class="card">
        <div class="filters">
          <div class="field">
            <label>Recherche</label>
            <input
              pInputText
              [(ngModel)]="filters.query"
              placeholder="Etudiant, ecole, sujet, document..."
            />
          </div>
          <div class="field">
            <label>Type</label>
            <p-select
              [options]="typeOptions"
              optionLabel="label"
              optionValue="value"
              [(ngModel)]="filters.type"
              placeholder="Tous"
            ></p-select>
          </div>
          <div class="field">
            <label>Date debut</label>
            <input pInputText type="date" [(ngModel)]="filters.dateFrom" />
          </div>
          <div class="field">
            <label>Date fin</label>
            <input pInputText type="date" [(ngModel)]="filters.dateTo" />
          </div>
        </div>

        <div class="actions">
          <button pButton type="button" label="Rechercher" icon="pi pi-search" (click)="search()"></button>
          <button pButton type="button" label="Reinitialiser" severity="secondary" (click)="reset()"></button>
          <span class="error" *ngIf="errorMessage">{{ errorMessage }}</span>
        </div>

        <p-table [value]="documents" [loading]="loading" [paginator]="true" [rows]="8" responsiveLayout="scroll">
          <ng-template pTemplate="header">
            <tr>
              <th>Document</th>
              <th>Type</th>
              <th>Etudiant</th>
              <th>Ecole</th>
              <th>Sujet</th>
              <th>Date</th>
              <th>Action</th>
            </tr>
          </ng-template>
          <ng-template pTemplate="body" let-row>
            <tr>
              <td>{{ row.nom }}</td>
              <td>{{ row.type }}</td>
              <td>
                <div>{{ row.etudiantPrenom }} {{ row.etudiantNom }}</div>
                <small>{{ row.etudiantEmail }}</small>
              </td>
              <td>{{ row.ecole || '-' }}</td>
              <td>{{ row.sujetPFE || '-' }}</td>
              <td>{{ row.dateUpload || '-' }}</td>
              <td>
                <button
                  pButton
                  type="button"
                  size="small"
                  severity="secondary"
                  icon="pi pi-download"
                  label="Telecharger"
                  [loading]="downloadingDocumentId === row.id"
                  (click)="downloadDocument(row)"
                ></button>
              </td>
            </tr>
          </ng-template>
          <ng-template pTemplate="emptymessage">
            <tr>
              <td colspan="7">
                <div class="empty">Aucun document correspondant.</div>
              </td>
            </tr>
          </ng-template>
        </p-table>
      </div>
    </section>
  `,
  styles: [`
    :host { display:block; color:#0f172a; }
    .page { padding: 2rem 3vw 3rem; }
    .hero { margin-bottom:1rem; padding:1.4rem 1.6rem; border-radius:24px; background:linear-gradient(120deg,#0f172a,#1d4ed8); color:#f8fafc; }
    .eyebrow { text-transform:uppercase; letter-spacing:.18em; font-size:.7rem; color:rgba(248,250,252,.72); }
    .hero h2 { margin:.35rem 0 .4rem; }
    .card { background:#fff; border-radius:22px; padding:1.5rem; box-shadow:0 18px 50px rgba(15,23,42,.08); border:1px solid rgba(148,163,184,.2); }
    .filters { display:grid; grid-template-columns:repeat(auto-fit,minmax(220px,1fr)); gap:1rem; }
    .field { display:flex; flex-direction:column; gap:.4rem; }
    .field label { font-weight:600; }
    .actions { display:flex; align-items:center; gap:.75rem; flex-wrap:wrap; margin:1rem 0; }
    .error { color:#dc2626; }
    .empty { text-align:center; padding:1.5rem; color:#94a3b8; }
    small { color:#64748b; display:block; }
  `],
})
export class DocumentsListComponent implements OnInit {
  documents: DocumentItem[] = [];
  loading = false;
  downloadingDocumentId: number | null = null;
  errorMessage = '';
  filters: { query: string; type: DocumentType | ''; dateFrom: string; dateTo: string } = {
    query: '',
    type: '',
    dateFrom: '',
    dateTo: '',
  };

  readonly typeOptions: Array<{ label: string; value: DocumentType | '' }> = [
    { label: 'Tous', value: '' },
    { label: 'CV', value: 'CV' },
    { label: 'Lettre motivation', value: 'LETTRE_MOTIVATION' },
    { label: 'Convention', value: 'CONVENTION' },
    { label: 'Rapport', value: 'RAPPORT' },
    { label: 'Presentation', value: 'PRESENTATION' },
    { label: 'Attestation', value: 'ATTESTATION' },
    { label: 'Autre', value: 'AUTRE' },
  ];

  constructor(public documentService: DocumentService) {}

  ngOnInit(): void {
    this.search();
  }

  search() {
    this.loading = true;
    this.errorMessage = '';
    this.documentService.search(this.filters).subscribe({
      next: (items) => {
        this.documents = items;
        this.loading = false;
      },
      error: (err) => {
        this.loading = false;
        this.errorMessage = err?.error?.message || err?.message || 'Impossible de charger les documents.';
      },
    });
  }

  reset() {
    this.filters = { query: '', type: '', dateFrom: '', dateTo: '' };
    this.search();
  }

  downloadDocument(document: DocumentItem) {
    this.errorMessage = '';
    this.downloadingDocumentId = document.id;
    this.documentService.download(document.id).subscribe({
      next: (blob) => {
        this.downloadingDocumentId = null;
        this.openBlob(blob, document.nom || `document-${document.id}`);
      },
      error: (err) => {
        this.downloadingDocumentId = null;
        this.errorMessage = err?.error?.message || err?.message || 'Impossible de telecharger le document.';
      },
    });
  }

  private openBlob(blob: Blob, filename: string) {
    const objectUrl = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = objectUrl;
    link.download = filename;
    link.target = '_blank';
    link.rel = 'noopener';
    link.click();
    setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
  }
}

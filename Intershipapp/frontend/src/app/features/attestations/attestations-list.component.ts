import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { TableModule } from 'primeng/table';
import { TagModule } from 'primeng/tag';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { SelectModule } from 'primeng/select';
import { AttestationService } from '../../core/api/attestation.service';
import { Attestation } from '../../core/models/attestation';
import { AttestationRequest } from '../../core/models/attestation';
import { StageService } from '../../core/api/stage.service';
import { Stage } from '../../core/models/stage';

@Component({
  selector: 'app-attestations-list',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    TableModule,
    TagModule,
    ButtonModule,
    InputTextModule,
    SelectModule,
  ],
  template: `
    <section class="page">
      <header class="hero">
        <div class="hero-text">
          <span class="eyebrow">RH / Attestations</span>
          <h2>Gestion des attestations</h2>
          <p>
            Generez rapidement les attestations et gardez une trace des
            documents emis.
          </p>
        </div>
        <div class="hero-actions">
          <div class="search">
            <i class="pi pi-search"></i>
            <input
              pInputText
              type="text"
              placeholder="Rechercher par type ou date..."
              (input)="dt.filterGlobal($any($event.target).value, 'contains')"
            />
          </div>
          <div class="hero-stats">
            <div class="stat-card">
              <span>Total</span>
              <strong>{{ totalCount }}</strong>
            </div>
            <div class="stat-card success">
              <span>Fin de stage</span>
              <strong>{{ finStageCount }}</strong>
            </div>
            <div class="stat-card warning">
              <span>Presence</span>
              <strong>{{ presenceCount }}</strong>
            </div>
            <div class="stat-card info">
              <span>Autres</span>
              <strong>{{ otherCount }}</strong>
            </div>
          </div>
        </div>
      </header>

      <div class="grid">
        <div class="card form-card">
          <div class="card-header">
            <div>
              <h3>Nouvelle attestation</h3>
              <p>Preparez un document en quelques secondes.</p>
            </div>
            <span class="chip">Generation rapide</span>
          </div>
          <div class="form-grid">
            <div class="form-col">
              <label class="form-label">Stage</label>
              <p-select
                [options]="stageOptions"
                optionLabel="label"
                optionValue="value"
                [(ngModel)]="newAttestation.stageId"
                class="form-input"
                placeholder="Choisir un stage"
              ></p-select>
            </div>
            <div class="form-col">
              <label class="form-label">Type</label>
              <p-select
                [options]="typeOptions"
                optionLabel="label"
                optionValue="value"
                [(ngModel)]="newAttestation.type"
                class="form-input"
                placeholder="Choisir un type"
              ></p-select>
            </div>
            <div class="form-col-full actions-row">
              <button
                pButton
                type="button"
                icon="pi pi-file"
                label="Generer"
                [disabled]="generating"
                (click)="generate()"
              ></button>
              <span class="form-error" *ngIf="errorMessage">{{ errorMessage }}</span>
            </div>
          </div>
        </div>

        <div class="card table-card">
          <div class="card-header">
            <div>
              <h3>Historique des attestations</h3>
              <p>Consultez les documents deja generes.</p>
            </div>
            <span class="chip subtle">Archive</span>
          </div>
          <p-table
            #dt
            [value]="attestations"
            [loading]="loading"
            [paginator]="true"
            [rows]="7"
            responsiveLayout="scroll"
          >
            <ng-template pTemplate="header">
              <tr>
                <th>ID</th>
                <th>Type</th>
                <th>Date generation</th>
                <th>PDF</th>
              </tr>
            </ng-template>
            <ng-template pTemplate="body" let-row>
              <tr>
                <td>{{ row.id }}</td>
                <td>
                  <p-tag [value]="row.type" [severity]="typeSeverity(row.type)"></p-tag>
                </td>
                <td>{{ row.dateGeneration || '-' }}</td>
                <td>
                  <button
                    *ngIf="row.pdfPath"
                    pButton
                    type="button"
                    size="small"
                    severity="secondary"
                    icon="pi pi-download"
                    label="Ouvrir"
                    [loading]="downloadingAttestationId === row.id"
                    (click)="downloadAttestation(row)"
                  ></button>
                  <span *ngIf="!row.pdfPath">-</span>
                </td>
              </tr>
            </ng-template>
            <ng-template pTemplate="emptymessage">
              <tr>
                <td colspan="4">
                  <div class="empty">Aucune attestation pour le moment.</div>
                </td>
              </tr>
            </ng-template>
          </p-table>
        </div>
      </div>
    </section>
  `,
  styles: [
    `
      
      :host {
        display: block;\r\n        color: #0f172a;
      }

      .page {
        min-height: 100vh;
        padding: 2.5rem 3vw 3rem;
        background: radial-gradient(circle at top, #f0fdf4 0%, #e0f2fe 45%, #fef3c7 100%);
      }

      .hero {
        display: flex;
        flex-direction: column;
        gap: 1.5rem;
        padding: 1.5rem 1.8rem;
        border-radius: 24px;
        background: linear-gradient(130deg, #0f172a, #115e59 45%, #1e3a8a 100%);
        color: #f8fafc;
        box-shadow: 0 24px 60px rgba(15, 23, 42, 0.25);
      }

      .hero h2 {\r\n        font-size: clamp(1.8rem, 2.6vw, 2.5rem);
        margin: 0.35rem 0 0.5rem;
      }

      .eyebrow {
        text-transform: uppercase;
        letter-spacing: 0.18em;
        font-size: 0.7rem;
        color: rgba(248, 250, 252, 0.7);
      }

      .hero-actions {
        display: grid;
        gap: 1.25rem;
      }

      .search {
        display: flex;
        align-items: center;
        gap: 0.6rem;
        padding: 0.4rem 0.8rem;
        border-radius: 999px;
        background: rgba(248, 250, 252, 0.18);
        border: 1px solid rgba(248, 250, 252, 0.3);
      }

      .search input {
        background: transparent;
        border: none;
        color: #f8fafc;
        width: min(420px, 100%);
      }

      .search input::placeholder {
        color: rgba(248, 250, 252, 0.7);
      }

      .hero-stats {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(140px, 1fr));
        gap: 0.75rem;
      }

      .stat-card {
        background: rgba(248, 250, 252, 0.12);
        padding: 0.75rem 0.9rem;
        border-radius: 16px;
        border: 1px solid rgba(248, 250, 252, 0.15);
        display: flex;
        flex-direction: column;
        gap: 0.2rem;
      }

      .stat-card strong {
        font-size: 1.5rem;
      }

      .stat-card.success {
        border-color: rgba(34, 197, 94, 0.6);
      }

      .stat-card.warning {
        border-color: rgba(251, 191, 36, 0.7);
      }

      .stat-card.info {
        border-color: rgba(56, 189, 248, 0.7);
      }

      .grid {
        margin-top: 2rem;
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(320px, 1fr));
        gap: 1.5rem;
      }

      .card {
        background: #ffffff;
        border-radius: 22px;
        padding: 1.5rem;
        box-shadow: 0 18px 50px rgba(15, 23, 42, 0.08);
        border: 1px solid rgba(148, 163, 184, 0.2);
      }

      .card-header {
        display: flex;
        justify-content: space-between;
        align-items: flex-start;
        gap: 1rem;
        margin-bottom: 1.25rem;
      }

      .card-header h3 {\r\n        margin: 0 0 0.35rem;
      }

      .chip {
        padding: 0.35rem 0.8rem;
        border-radius: 999px;
        background: #0f172a;
        color: #fff;
        font-size: 0.75rem;
      }

      .chip.subtle {
        background: #e2e8f0;
        color: #0f172a;
      }

      .form-grid {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
        gap: 1rem;
      }

      .form-col,
      .form-col-full {
        display: flex;
        flex-direction: column;
        gap: 0.4rem;
      }

      .form-col-full {
        grid-column: 1 / -1;
      }

      .form-label {
        font-weight: 600;
      }

      .form-input {
        width: 100%;
      }

      .actions-row {
        display: flex;
        align-items: center;
        gap: 1rem;
        flex-wrap: wrap;
      }

      .form-error {
        color: #dc2626;
      }

      .pdf-link {
        color: #2563eb;
        text-decoration: none;
        font-weight: 600;
      }

      .empty {
        text-align: center;
        padding: 1.75rem;
        color: #94a3b8;
      }

      @media (max-width: 720px) {
        .page {
          padding: 2rem 1.25rem 2.5rem;
        }

        .hero {
          padding: 1.25rem;
        }

        .card {
          padding: 1.25rem;
        }
      }
    `,
  ],
})
export class AttestationsListComponent implements OnInit {
  attestations: Attestation[] = [];
  stages: Stage[] = [];
  loading = false;
  generating = false;
  downloadingAttestationId: number | null = null;
  errorMessage = '';
  newAttestation: AttestationRequest = {
    stageId: 0,
    type: '',
  };

  readonly typeOptions = [
    { label: 'Attestation de stage', value: 'STAGE' },
    { label: 'Attestation de presence', value: 'PRESENCE' },
    { label: 'Attestation de reussite', value: 'REUSSITE' },
  ];

  constructor(
    private attestationService: AttestationService,
    private stageService: StageService,
    private route: ActivatedRoute
  ) {}

  get totalCount(): number {
    return this.attestations.length;
  }

  get finStageCount(): number {
    return this.attestations.filter((item) => {
      const type = this.normalizeType(item.type);
      return type === 'STAGE' || type === 'FIN_STAGE';
    }).length;
  }

  get presenceCount(): number {
    return this.attestations.filter((item) => this.normalizeType(item.type) === 'PRESENCE').length;
  }

  get otherCount(): number {
    return this.attestations.filter((item) => {
      const type = this.normalizeType(item.type);
      return type !== 'FIN_STAGE' && type !== 'STAGE' && type !== 'PRESENCE';
    }).length;
  }

  typeSeverity(type?: string): 'success' | 'warning' | 'info' {
    switch (this.normalizeType(type)) {
      case 'STAGE':
      case 'FIN_STAGE':
        return 'success';
      case 'PRESENCE':
        return 'warning';
      default:
        return 'info';
    }
  }

  private normalizeType(type?: string): string {
    return (type || '').trim().toUpperCase();
  }

  ngOnInit(): void {
    this.loadStages();
    this.route.queryParamMap.subscribe((params) => {
      const stageId = Number(params.get('stageId') || 0);
      const type = params.get('type') || '';
      if (stageId > 0) {
        this.newAttestation.stageId = stageId;
      }
      if (type) {
        this.newAttestation.type = this.mapTypeToBackend(type);
      }
    });
    this.fetch();
  }

  get stageOptions() {
    return this.stages.map((stage) => ({
      label: `#${stage.id} - ${stage.sujet || 'Stage'} (${stage.statut})`,
      value: stage.id,
    }));
  }

  fetch() {
    this.loading = true;
    this.attestationService.list().subscribe({
      next: (data) => {
        this.attestations = data;
        this.loading = false;
      },
      error: (err) => {
        this.loading = false;
        this.errorMessage = this.extractErrorMessage(err, 'Impossible de charger les attestations.');
      },
    });
  }

  generate() {
    if (!this.newAttestation.stageId || !this.newAttestation.type) {
      this.errorMessage = 'Stage ID et type sont obligatoires.';
      return;
    }
    this.errorMessage = '';
    this.generating = true;
    const payload: AttestationRequest = {
      stageId: this.newAttestation.stageId,
      type: this.mapTypeToBackend(this.newAttestation.type),
    };
    this.attestationService.generate(payload).subscribe({
      next: () => {
        this.generating = false;
        this.newAttestation = { stageId: 0, type: '' };
        this.fetch();
      },
      error: (err) => {
        this.generating = false;
        this.errorMessage = this.extractErrorMessage(
          err,
          "Impossible de generer l'attestation. Types autorises: STAGE, PRESENCE, REUSSITE."
        );
      },
    });
  }

  private mapTypeToBackend(type: string): string {
    const normalized = this.normalizeType(type);
    if (normalized === 'FIN_STAGE') {
      return 'STAGE';
    }
    return normalized;
  }

  private extractErrorMessage(err: any, fallback: string): string {
    return (
      (typeof err?.error === 'string' && err.error) ||
      err?.error?.message ||
      err?.message ||
      fallback
    );
  }

  private loadStages() {
    this.stageService.list().subscribe({
      next: (items) => (this.stages = items),
      error: () => (this.stages = []),
    });
  }

  downloadAttestation(attestation: Attestation) {
    this.errorMessage = '';
    this.downloadingAttestationId = attestation.id;
    this.attestationService.download(attestation.id).subscribe({
      next: (blob) => {
        this.downloadingAttestationId = null;
        this.openBlob(
          blob,
          `attestation-${attestation.stageId || attestation.id}-${this.normalizeType(attestation.type).toLowerCase()}.pdf`
        );
      },
      error: (err) => {
        this.downloadingAttestationId = null;
        this.errorMessage = this.extractErrorMessage(err, "Impossible d'ouvrir l'attestation.");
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


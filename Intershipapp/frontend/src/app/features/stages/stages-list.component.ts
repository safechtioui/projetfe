import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { TableModule } from 'primeng/table';
import { TagModule } from 'primeng/tag';
import { ButtonModule } from 'primeng/button';
import { DialogModule } from 'primeng/dialog';
import { InputTextModule } from 'primeng/inputtext';
import { Textarea } from 'primeng/textarea';
import { SelectModule } from 'primeng/select';
import { StageService } from '../../core/api/stage.service';
import { Stage } from '../../core/models/stage';
import { StageUpdateRequest } from '../../core/models/stage';

@Component({
  selector: 'app-stages-list',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    TableModule,
    TagModule,
    ButtonModule,
    DialogModule,
    InputTextModule,
    Textarea,
    SelectModule,
  ],
  template: `
    <section class="page">
      <header class="hero">
        <div class="hero-text">
          <span class="eyebrow">RH / Stages</span>
          <h2>Suivi des stages</h2>
          <p>Gardez une vue claire sur les periodes, statuts et superviseurs.</p>
        </div>
        <div class="hero-actions">
          <div class="search">
            <i class="pi pi-search"></i>
            <input
              pInputText
              type="text"
              placeholder="Rechercher par sujet, statut, superviseur..."
              (input)="dt.filterGlobal($any($event.target).value, 'contains')"
            />
          </div>
          <div class="hero-stats">
            <div class="stat-card">
              <span>Total</span>
              <strong>{{ totalCount }}</strong>
            </div>
            <div class="stat-card success">
              <span>En cours</span>
              <strong>{{ enCoursCount }}</strong>
            </div>
            <div class="stat-card warning">
              <span>Termines</span>
              <strong>{{ termineCount }}</strong>
            </div>
            <div class="stat-card danger">
              <span>Annules</span>
              <strong>{{ annuleCount }}</strong>
            </div>
          </div>
        </div>
      </header>

      <div class="card">
        <div class="card-header">
          <div>
            <h3>Liste des stages</h3>
            <p>Mettez a jour rapidement les informations clefs.</p>
          </div>
          <span class="chip">Pilotage RH</span>
        </div>
        <p-table
          #dt
          [value]="stages"
          [loading]="loading"
          [globalFilterFields]="['sujet','statut','superviseurNom','superviseurEmail']"
          [paginator]="true"
          [rows]="7"
          responsiveLayout="scroll"
        >
          <ng-template pTemplate="header">
            <tr>
              <th>ID</th>
              <th>Candidature</th>
              <th>Sujet</th>
              <th>Statut</th>
              <th>Type</th>
              <th>Superviseur</th>
              <th>Periode</th>
              <th>Actions</th>
            </tr>
          </ng-template>
          <ng-template pTemplate="body" let-row>
            <tr [class.row-linked]="highlightedStageId === row.id">
              <td>{{ row.id }}</td>
              <td class="cell-title">
                <div>Candidature #{{ row.candidature?.id || row.candidatureId || '-' }}</div>
                <small>{{ row.candidature?.statut || 'Sans suivi' }}</small>
              </td>
              <td class="cell-title">
                <div>{{ row.sujet || row.candidature?.sujetPFE || '-' }}</div>
                <small>{{ row.superviseurEmail || 'Aucun superviseur assigne' }}</small>
              </td>
              <td>
                <p-tag
                  [value]="row.statut"
                  [severity]="statusSeverity(row.statut)"
                ></p-tag>
              </td>
              <td>{{ row.typeStage || '-' }}</td>
              <td>{{ row.superviseurNom || '-' }}</td>
              <td>{{ row.dateDebut }} -> {{ row.dateFin }}</td>
              <td>
                <button
                  pButton
                  type="button"
                  icon="pi pi-pencil"
                  label="Mettre a jour"
                  size="small"
                  (click)="openEditDialog(row)"
                ></button>
                <button
                  pButton
                  type="button"
                  icon="pi pi-briefcase"
                  label="Voir candidature"
                  size="small"
                  severity="info"
                  (click)="openLinkedCandidature(row)"
                ></button>
                <button
                  *ngIf="row.statut === 'TERMINE'"
                  pButton
                  type="button"
                  icon="pi pi-file"
                  label="Attestation"
                  size="small"
                  severity="contrast"
                  (click)="goToAttestation(row)"
                ></button>
              </td>
            </tr>
          </ng-template>
        </p-table>
      </div>

      <p-dialog
        header="Mettre a jour le stage"
        [(visible)]="editDialogVisible"
        [modal]="true"
        [style]="{ width: '560px' }"
        (onHide)="resetEditDialog()"
      >
        <div class="dialog-hero">
          <span class="dialog-tag">Mise a jour</span>
          <h4>Modifier les informations du stage selectionne.</h4>
          <p>
            Les changements enregistres mettent a jour immediatement le suivi
            du stage et son statut.
          </p>
        </div>
        <div class="dialog-grid">
          <div class="form-col">
            <label class="form-label">Date debut</label>
            <input
              pInputText
              type="date"
              [(ngModel)]="editStage.dateDebut"
              class="form-input"
            />
          </div>
          <div class="form-col">
            <label class="form-label">Date fin</label>
            <input
              pInputText
              type="date"
              [(ngModel)]="editStage.dateFin"
              class="form-input"
            />
          </div>
          <div class="form-col-full">
            <label class="form-label">Sujet</label>
            <input
              pInputText
              type="text"
              [(ngModel)]="editStage.sujet"
              class="form-input"
            />
          </div>
          <div class="form-col">
            <label class="form-label">Superviseur</label>
            <input
              pInputText
              type="text"
              [(ngModel)]="editStage.superviseurNom"
              class="form-input"
            />
          </div>
          <div class="form-col">
            <label class="form-label">Email superviseur</label>
            <input
              pInputText
              type="email"
              [(ngModel)]="editStage.superviseurEmail"
              class="form-input"
            />
          </div>
          <div class="form-col-full">
            <label class="form-label">Type de stage</label>
            <p-select
              [options]="stageTypeOptions"
              optionLabel="label"
              optionValue="value"
              [(ngModel)]="editStage.typeStage"
              class="form-input"
            ></p-select>
          </div>
          <div class="form-col-full">
            <label class="form-label">Commentaires</label>
            <textarea
              pTextarea
              rows="3"
              [(ngModel)]="editStage.commentaires"
              class="form-input"
            ></textarea>
          </div>
          <div class="form-col-full">
            <label class="form-label">Statut</label>
            <p-select
              [options]="stageStatusOptions"
              optionLabel="label"
              optionValue="value"
              [(ngModel)]="editStage.statut"
              class="form-input"
            ></p-select>
          </div>
        </div>
        <div class="dialog-actions">
          <button
            pButton
            type="button"
            icon="pi pi-check"
            label="Enregistrer"
            [disabled]="saving"
            (click)="saveEdit()"
          ></button>
          <span class="form-error" *ngIf="editError">{{ editError }}</span>
        </div>
      </p-dialog>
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
        background: radial-gradient(circle at top, #eff6ff 0%, #e0f2fe 45%, #fef9c3 100%);
      }

      .hero {
        display: flex;
        flex-direction: column;
        gap: 1.5rem;
        padding: 1.5rem 1.8rem;
        border-radius: 24px;
        background: linear-gradient(120deg, #0f172a, #0f766e 45%, #1d4ed8 100%);
        color: #f8fafc;
        box-shadow: 0 24px 60px rgba(15, 23, 42, 0.25);
      }

      .hero h2 {\r\n        font-size: clamp(1.8rem, 2.6vw, 2.6rem);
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

      .stat-card.danger {
        border-color: rgba(248, 113, 113, 0.7);
      }

      .card {
        margin-top: 2rem;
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

      .dialog-grid {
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

      .dialog-actions {
        display: flex;
        align-items: center;
        gap: 0.75rem;
        margin-top: 1rem;
        padding-top: 1rem;
        border-top: 1px solid rgba(148, 163, 184, 0.18);
      }

      .form-error {
        color: #dc2626;
      }

      .cell-title small {
        color: #64748b;
        display: block;
      }

      .row-linked {
        background: rgba(191, 219, 254, 0.28);
      }

      .dialog-hero {
        margin-bottom: 1rem;
        padding: 1rem 1rem 1.05rem;
        border-radius: 18px;
        background: linear-gradient(145deg, #ecfeff, #eff6ff);
        border: 1px solid rgba(148, 163, 184, 0.2);
      }

      .dialog-tag {
        display: inline-flex;
        padding: 0.3rem 0.65rem;
        border-radius: 999px;
        background: #d1fae5;
        color: #0f766e;
        font-size: 0.72rem;
        font-weight: 700;
        text-transform: uppercase;
        letter-spacing: 0.12em;
      }

      .dialog-hero h4 {
        margin: 0.75rem 0 0.35rem;
        font-size: 1.2rem;
      }

      .dialog-hero p {
        margin: 0;
        color: #64748b;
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
export class StagesListComponent implements OnInit {
  stages: Stage[] = [];
  loading = false;
  saving = false;
  highlightedStageId: number | null = null;
  editDialogVisible = false;
  editError = '';
  editStage: StageUpdateRequest & { id: number } = {
    id: 0,
    dateDebut: '',
    dateFin: '',
    sujet: '',
    typeStage: 'PFE',
    superviseurNom: '',
    superviseurEmail: '',
    commentaires: '',
    statut: 'EN_COURS',
  };
  readonly stageTypeOptions = [
    { label: 'Stage PFE', value: 'PFE' },
    { label: 'Stage ouvrier', value: 'OUVRIER' },
    { label: 'Stage technicien', value: 'TECHNICIEN' },
    { label: 'Stage d ete', value: 'ETE' },
  ];
  readonly stageStatusOptions = [
    { label: 'En cours', value: 'EN_COURS' },
    { label: 'Termine', value: 'TERMINE' },
    { label: 'Abandonne', value: 'ABANDONNE' },
  ];

  constructor(
    private stageService: StageService,
    private router: Router,
    private route: ActivatedRoute
  ) {}

  get totalCount(): number {
    return this.stages.length;
  }

  get enCoursCount(): number {
    return this.stages.filter((item) => item.statut === 'EN_COURS').length;
  }

  get termineCount(): number {
    return this.stages.filter((item) => item.statut === 'TERMINE').length;
  }

  get annuleCount(): number {
    return this.stages.filter((item) => item.statut === 'ABANDONNE' || item.statut === 'ANNULE').length;
  }

  statusSeverity(statut?: string): 'success' | 'warning' | 'danger' | 'info' {
    switch (statut) {
      case 'EN_COURS':
        return 'success';
      case 'TERMINE':
        return 'warning';
      case 'ABANDONNE':
      case 'ANNULE':
        return 'danger';
      default:
        return 'info';
    }
  }

  ngOnInit(): void {
    this.route.queryParamMap.subscribe((params) => {
      const stageId = Number(params.get('stageId'));
      this.highlightedStageId = Number.isFinite(stageId) && stageId > 0 ? stageId : null;
    });
    this.fetch();
  }

  fetch() {
    this.loading = true;
    this.stageService.list().subscribe({
      next: (data) => {
        this.stages = data;
        this.loading = false;
      },
      error: () => (this.loading = false),
    });
  }

  openEditDialog(row: Stage) {
    this.editError = '';
    this.editStage = {
      id: row.id,
      dateDebut: row.dateDebut || '',
      dateFin: row.dateFin || '',
      sujet: row.sujet || '',
      typeStage: row.typeStage || 'PFE',
      superviseurNom: row.superviseurNom || '',
      superviseurEmail: row.superviseurEmail || '',
      commentaires: row.commentaires || '',
      statut: row.statut || 'EN_COURS',
    };
    this.editDialogVisible = true;
  }

  resetEditDialog() {
    this.editDialogVisible = false;
    this.saving = false;
    this.editError = '';
  }

  saveEdit() {
    if (!this.editStage.dateDebut || !this.editStage.dateFin) {
      this.editError = 'Dates de debut et fin obligatoires.';
      return;
    }
    if (!this.editStage.statut) {
      this.editError = 'Statut obligatoire.';
      return;
    }
    this.saving = true;
    const { id, ...payload } = this.editStage;
    this.stageService.update(id, payload).subscribe({
      next: () => {
        this.saving = false;
        this.editDialogVisible = false;
        this.fetch();
      },
      error: () => {
        this.saving = false;
        this.editError = 'Impossible de mettre a jour le stage.';
      },
    });
  }

  goToAttestation(stage: Stage) {
    this.router.navigate(['/attestations'], {
      queryParams: {
        stageId: stage.id,
        type: 'STAGE',
      },
    });
  }

  openLinkedCandidature(stage: Stage) {
    const candidatureId = stage.candidature?.id || stage.candidatureId;
    this.router.navigate(['/candidatures'], {
      queryParams: candidatureId ? { candidatureId } : {},
    });
  }
}


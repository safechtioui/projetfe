import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { TableModule } from 'primeng/table';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { Textarea } from 'primeng/textarea';
import { CandidatureService } from '../../core/api/candidature.service';
import { StageService } from '../../core/api/stage.service';
import { AttestationService } from '../../core/api/attestation.service';
import { CamundaTask, WorkflowService } from '../../core/api/workflow.service';
import { NotificationEvent, NotificationService } from '../../core/api/notification.service';
import { Candidature } from '../../core/models/candidature';
import { StageUpdateRequest } from '../../core/models/stage';

@Component({
  selector: 'app-rh-dashboard',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, TableModule, ButtonModule, InputTextModule, Textarea],
  template: `
    <section class="page">
      <header class="hero">
        <div class="hero-main">
          <span class="eyebrow">RH control room</span>
          <h1>Tableau de pilotage RH</h1>
          <p>
            Orchestration des candidatures, suivi des stages et generation
            d'attestations au meme endroit.
          </p>
          <div class="hero-actions">
            <a class="btn-outline" routerLink="/candidatures/nouvelle">
              Nouvelle candidature
            </a>
            <a class="btn-outline" routerLink="/candidatures">
              Suivi candidatures
            </a>
            <a class="btn-solid" routerLink="/attestations">
              Generer une attestation
            </a>
            <button
              pButton
              type="button"
              label="Actualiser"
              icon="pi pi-refresh"
              (click)="refresh()"
            ></button>
          </div>
          <div class="hero-strip">
            <div class="strip-card">
              <span>Candidatures</span>
              <strong>{{ candidaturesTotal }}</strong>
            </div>
            <div class="strip-card">
              <span>Stages</span>
              <strong>{{ stagesTotal }}</strong>
            </div>
            <div class="strip-card">
              <span>Attestations</span>
              <strong>{{ attestationsTotal }}</strong>
            </div>
          </div>
        </div>
        <div class="hero-score">
          <span class="score-label">Taux d'acceptation</span>
          <strong>{{ acceptanceRate }}%</strong>
          <span class="score-note">
            {{ acceptedCount }} acceptees / {{ candidaturesTotal }}
          </span>
          <div class="score-bar">
            <div class="score-fill" [style.width.%]="acceptanceRate"></div>
          </div>
        </div>
      </header>

      <section class="kpi-grid">
        <div class="kpi-card">
          <span>Candidatures</span>
          <strong>{{ candidaturesTotal }}</strong>
          <small>Recues cette periode</small>
        </div>
        <div class="kpi-card">
          <span>Stages actifs</span>
          <strong>{{ stagesTotal }}</strong>
          <small>En cours et termines</small>
        </div>
        <div class="kpi-card">
          <span>Attestations</span>
          <strong>{{ attestationsTotal }}</strong>
          <small>Generees</small>
        </div>
        <div class="kpi-card highlight">
          <span>En attente</span>
          <strong>{{ countByStatus('EN_ATTENTE') }}</strong>
          <small>A traiter rapidement</small>
        </div>
      </section>

      <section class="split">
        <div class="panel">
          <div class="panel-header">
            <div>
              <h2>Pipeline RH</h2>
              <p>Suivi des decisions et qualite des dossiers.</p>
            </div>
            <div class="panel-actions">
              <a routerLink="/candidatures" class="link">Voir dossiers</a>
              <a routerLink="/stages" class="link">Planifier stages</a>
            </div>
          </div>
          <div class="pipeline">
            <div class="pipeline-item">
              <span>Acceptees</span>
              <strong>{{ countByStatus('ACCEPTEE') }}</strong>
            </div>
            <div class="pipeline-item">
              <span>Rejetees</span>
              <strong>{{ countByStatus('REJETEE') }}</strong>
            </div>
            <div class="pipeline-item">
              <span>Dossiers incomplets</span>
              <strong>{{ countByStatus('INCOMPLETE') }}</strong>
            </div>
          </div>
        </div>

        <div class="panel">
          <div class="panel-header">
            <div>
              <h2>A prioriser</h2>
              <p>Les candidatures recentes a traiter.</p>
            </div>
            <div class="panel-actions">
              <span class="status" *ngIf="loading">Chargement...</span>
              <span class="status error" *ngIf="errorMessage">{{ errorMessage }}</span>
              <a routerLink="/candidatures" class="link">Voir tout</a>
            </div>
          </div>
          <p-table [value]="recentCandidatures" responsiveLayout="scroll">
            <ng-template pTemplate="header">
            <tr>
              <th>Etudiant</th>
              <th>Sujet</th>
              <th>Statut</th>
              <th>Workflow</th>
              <th>Score</th>
            </tr>
          </ng-template>
          <ng-template pTemplate="body" let-row>
            <tr>
                <td>{{ row.etudiantEmail }}</td>
                <td>{{ row.sujetPFE }}</td>
                <td>
                <span class="badge" [class.badge-danger]="row.statut === 'REJETEE'" [class.badge-success]="row.statut === 'ACCEPTEE'">
                  {{ row.statut }}
                </span>
              </td>
              <td>{{ workflowLabel(row.id) }}</td>
              <td>{{ row.score ?? '-' }}</td>
            </tr>
          </ng-template>
          <ng-template pTemplate="emptymessage">
            <tr>
              <td colspan="5">
                <div class="empty">Rien a prioriser pour le moment.</div>
              </td>
            </tr>
          </ng-template>
          </p-table>
        </div>
      </section>

      <section class="split">
        <div class="panel">
          <div class="panel-header">
            <div>
              <h2>Taches Camunda</h2>
              <p>Suivi des actions RH en attente.</p>
            </div>
          </div>
          <div *ngIf="tasksLoading" class="status">Chargement...</div>
          <div *ngIf="tasksError" class="status error">{{ tasksError }}</div>
          <div *ngIf="!tasksLoading && tasks.length === 0" class="empty">
            Aucune tache en cours.
          </div>
          <div class="task-list" *ngIf="tasks.length">
            <div class="task-item" *ngFor="let task of tasks">
              <div class="task-body">
                <strong>{{ task.name }}</strong>
                <small class="task-meta">Candidature #{{ task.candidatureId }}</small>
                <div
                  class="stage-form"
                  *ngIf="task.definitionKey === 'UserTask_CreateStage' && isStageFormOpen(task.id)"
                >
                  <div class="stage-form-grid">
                    <div>
                      <label class="field-label">Date debut</label>
                      <input pInputText type="date" [(ngModel)]="stageForms[task.id].dateDebut" />
                    </div>
                    <div>
                      <label class="field-label">Date fin</label>
                      <input pInputText type="date" [(ngModel)]="stageForms[task.id].dateFin" />
                    </div>
                    <div>
                      <label class="field-label">Superviseur</label>
                      <input pInputText [(ngModel)]="stageForms[task.id].superviseurNom" />
                    </div>
                    <div>
                      <label class="field-label">Email superviseur</label>
                      <input pInputText [(ngModel)]="stageForms[task.id].superviseurEmail" />
                    </div>
                    <div class="full">
                      <label class="field-label">Sujet</label>
                      <input pInputText [(ngModel)]="stageForms[task.id].sujet" />
                    </div>
                    <div class="full">
                      <label class="field-label">Commentaires</label>
                      <textarea pTextarea rows="3" [(ngModel)]="stageForms[task.id].commentaires"></textarea>
                    </div>
                  </div>
                  <div class="status error" *ngIf="stageFormErrors[task.id]">
                    {{ stageFormErrors[task.id] }}
                  </div>
                </div>
              </div>
              <div class="task-actions">
                <button
                  *ngIf="task.definitionKey === 'UserTask_Review'"
                  pButton
                  type="button"
                  label="Accepter"
                  size="small"
                  (click)="completeDecisionTask(task.id, 'ACCEPTEE')"
                ></button>
                <button
                  *ngIf="task.definitionKey === 'UserTask_Review'"
                  pButton
                  type="button"
                  label="Rejeter"
                  size="small"
                  severity="danger"
                  (click)="completeDecisionTask(task.id, 'REJETEE')"
                ></button>
                <button
                  *ngIf="task.definitionKey === 'UserTask_CreateStage'"
                  pButton
                  type="button"
                  [label]="isStageFormOpen(task.id) ? 'Annuler' : 'Preparer stage'"
                  size="small"
                  severity="secondary"
                  (click)="toggleStageForm(task)"
                ></button>
                <button
                  *ngIf="task.definitionKey === 'UserTask_CreateStage' && isStageFormOpen(task.id)"
                  pButton
                  type="button"
                  label="Creer le stage"
                  size="small"
                  (click)="completeStageTask(task)"
                ></button>
              </div>
            </div>
          </div>
        </div>

        <div class="panel">
          <div class="panel-header">
            <div>
              <h2>Notifications</h2>
              <p>Evenements temps reel Camunda.</p>
            </div>
          </div>
          <div *ngIf="notifications.length === 0" class="empty">
            Aucune notification.
          </div>
          <div class="notification-list" *ngIf="notifications.length">
            <div class="notification-item" *ngFor="let note of notifications">
              <span class="badge">{{ note.type }}</span>
              <div>
                <strong>{{ note.message }}</strong>
                <small *ngIf="note.candidatureId">Candidature #{{ note.candidatureId }}</small>
              </div>
            </div>
          </div>
        </div>
      </section>
    </section>
  `,
  styles: [
    `
      :host {
        display: block;
        color: #0f172a;
      }

      .hero {
        display: grid;
        grid-template-columns: minmax(0, 1.3fr) minmax(0, 0.7fr);
        gap: 1.5rem;
        padding: 1.8rem;
        border-radius: 26px;
        background: linear-gradient(135deg, #0f172a 0%, #13203f 45%, #8b5cf6 100%);
        color: #f8fafc;
        box-shadow: 0 28px 70px rgba(15, 23, 42, 0.3);
      }

      .eyebrow {
        text-transform: uppercase;
        letter-spacing: 0.22em;
        font-size: 0.7rem;
        color: rgba(248, 250, 252, 0.75);
      }

      .hero h1 {
        font-size: clamp(2rem, 3vw, 2.8rem);
        margin: 0.4rem 0 0.6rem;
      }

      .hero p {
        margin: 0;
        color: rgba(248, 250, 252, 0.75);
        max-width: 520px;
      }

      .hero-main {
        display: flex;
        flex-direction: column;
        gap: 1.25rem;
      }

      .hero-actions {
        display: flex;
        flex-wrap: wrap;
        gap: 0.75rem;
        align-items: center;
      }

      .hero-strip {
        display: grid;
        grid-template-columns: repeat(3, minmax(0, 1fr));
        gap: 0.75rem;
      }

      .strip-card {
        padding: 0.9rem 1rem;
        border-radius: 16px;
        background: rgba(248, 250, 252, 0.1);
        border: 1px solid rgba(248, 250, 252, 0.14);
        display: flex;
        flex-direction: column;
        gap: 0.2rem;
      }

      .strip-card span {
        font-size: 0.8rem;
        color: rgba(248, 250, 252, 0.72);
      }

      .strip-card strong {
        font-size: 1.5rem;
      }

      .btn-outline,
      .btn-solid {
        padding: 0.65rem 1.2rem;
        border-radius: 999px;
        text-decoration: none;
        font-weight: 600;
        display: inline-flex;
        align-items: center;
      }

      .btn-outline {
        border: 1px solid rgba(248, 250, 252, 0.3);
        color: #f8fafc;
      }

      .btn-solid {
        background: #38bdf8;
        color: #0b1220;
      }

      .hero-score {
        background: rgba(15, 23, 42, 0.6);
        border: 1px solid rgba(148, 163, 184, 0.35);
        border-radius: 22px;
        padding: 1.2rem;
        display: flex;
        flex-direction: column;
        justify-content: flex-end;
        gap: 0.5rem;
      }

      .hero-score strong {
        font-size: 2.4rem;
      }

      .score-label,
      .score-note {
        font-size: 0.85rem;
        color: rgba(248, 250, 252, 0.7);
      }

      .score-bar {
        height: 8px;
        border-radius: 999px;
        background: rgba(148, 163, 184, 0.3);
        overflow: hidden;
      }

      .score-fill {
        height: 100%;
        background: linear-gradient(90deg, #38bdf8, #22c55e);
      }

      .kpi-grid {
        margin: 2rem 0 1.5rem;
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(210px, 1fr));
        gap: 1rem;
      }

      .kpi-card {
        background: rgba(255, 255, 255, 0.88);
        border-radius: 22px;
        padding: 1.2rem;
        box-shadow: 0 16px 40px rgba(15, 23, 42, 0.08);
        border: 1px solid rgba(148, 163, 184, 0.2);
        display: flex;
        flex-direction: column;
        gap: 0.35rem;
      }

      .kpi-card strong {
        font-size: 1.9rem;
      }

      .kpi-card small {
        color: #64748b;
      }

      .kpi-card.highlight {
        border-color: rgba(248, 113, 113, 0.4);
        background: linear-gradient(140deg, #fff7ed, #fee2e2);
      }

      .split {
        display: grid;
        grid-template-columns: minmax(0, 0.55fr) minmax(0, 0.45fr);
        gap: 1.5rem;
      }

      .panel {
        background: rgba(255, 255, 255, 0.88);
        border-radius: 24px;
        padding: 1.5rem;
        border: 1px solid rgba(148, 163, 184, 0.2);
        box-shadow: 0 18px 45px rgba(15, 23, 42, 0.08);
      }

      .panel-header {
        display: flex;
        justify-content: space-between;
        align-items: flex-start;
        gap: 1rem;
        margin-bottom: 1rem;
      }

      .panel-header h2 {
        margin: 0 0 0.35rem;
      }

      .panel-header p {
        margin: 0;
        color: #64748b;
      }

      .panel-actions {
        display: flex;
        align-items: center;
        gap: 0.75rem;
      }

      .link {
        text-decoration: none;
        font-weight: 600;
        color: #2563eb;
      }

      .pipeline {
        display: grid;
        gap: 0.75rem;
      }

      .pipeline-item {
        display: flex;
        justify-content: space-between;
        align-items: center;
        padding: 0.75rem 1rem;
        border-radius: 14px;
        background: linear-gradient(145deg, #eff6ff, #f8fafc);
      }

      .pipeline-item strong {
        font-size: 1.3rem;
      }

      .status {
        font-size: 0.85rem;
        color: #64748b;
      }

      .status.error {
        color: #ef4444;
      }

      .badge {
        display: inline-flex;
        align-items: center;
        padding: 0.2rem 0.55rem;
        border-radius: 999px;
        font-size: 0.75rem;
        background: #e2e8f0;
        color: #0f172a;
      }

      .badge-success {
        background: #dcfce7;
        color: #166534;
      }

      .badge-danger {
        background: #fee2e2;
        color: #991b1b;
      }

      .empty {
        text-align: center;
        padding: 1.5rem;
        color: #94a3b8;
      }

      .task-list {
        display: flex;
        flex-direction: column;
        gap: 0.75rem;
      }

      .task-item {
        display: flex;
        justify-content: space-between;
        align-items: flex-start;
        gap: 1rem;
        padding: 0.75rem 1rem;
        border-radius: 14px;
        background: linear-gradient(145deg, #eef2ff, #f8fafc);
      }

      .task-body {
        flex: 1;
        min-width: 0;
      }

      .task-meta {
        display: block;
        color: #64748b;
        font-size: 0.75rem;
      }

      .task-actions {
        display: flex;
        flex-wrap: wrap;
        gap: 0.5rem;
        justify-content: flex-end;
      }

      .stage-form {
        margin-top: 0.9rem;
        padding: 0.95rem;
        border-radius: 14px;
        background: rgba(255, 255, 255, 0.7);
        border: 1px solid rgba(148, 163, 184, 0.25);
      }

      .stage-form-grid {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 0.75rem;
      }

      .stage-form-grid .full {
        grid-column: 1 / -1;
      }

      .field-label {
        display: block;
        margin-bottom: 0.35rem;
        font-size: 0.82rem;
        font-weight: 600;
        color: #334155;
      }

      .notification-list {
        display: flex;
        flex-direction: column;
        gap: 0.75rem;
      }

      .notification-item {
        display: flex;
        align-items: center;
        gap: 0.75rem;
        padding: 0.75rem 1rem;
        border-radius: 14px;
        background: linear-gradient(145deg, #fff7ed, #f8fafc);
      }

      .notification-item small {
        display: block;
        color: #64748b;
        font-size: 0.75rem;
      }

      @media (max-width: 1100px) {
        .hero,
        .split {
          grid-template-columns: 1fr;
        }

        .hero-strip {
          grid-template-columns: 1fr;
        }
      }

      @media (max-width: 720px) {
        .hero {
          padding: 1.5rem;
        }

        .panel {
          padding: 1.25rem;
        }

        .task-item {
          flex-direction: column;
        }

        .stage-form-grid {
          grid-template-columns: 1fr;
        }
      }
    `,
  ],
})
export class RhDashboardComponent implements OnInit {
  candidaturesTotal = 0;
  stagesTotal = 0;
  attestationsTotal = 0;
  acceptanceRate = 0;
  acceptedCount = 0;
  recentCandidatures: Candidature[] = [];
  tasks: Array<CamundaTask & { candidatureId: number }> = [];
  tasksLoading = false;
  tasksError = '';
  notifications: NotificationEvent[] = [];
  loading = false;
  errorMessage = '';
  stageForms: Record<string, StageUpdateRequest> = {};
  stageFormErrors: Record<string, string> = {};
  openedStageTaskId: string | null = null;
  private candidaturesCache: Candidature[] = [];

  constructor(
    private candidatureService: CandidatureService,
    private stages: StageService,
    private attestations: AttestationService,
    private workflowService: WorkflowService,
    private notificationService: NotificationService
  ) {}

  ngOnInit(): void {
    this.refresh();
    this.notificationService.connect();
    this.notificationService.notifications$.subscribe((items) => {
      this.notifications = items;
    });
  }

  refresh() {
    this.loading = true;
    this.errorMessage = '';
    this.candidatureService.list().subscribe({
      next: (items) => {
        this.candidaturesCache = items;
        this.candidaturesTotal = items.length;
        this.acceptedCount = items.filter((c) => c.statut === 'ACCEPTEE').length;
        this.acceptanceRate = items.length
          ? Math.round((this.acceptedCount / items.length) * 100)
          : 0;
        this.recentCandidatures = [...items].slice(0, 5);
        this.loadCamundaTasks();
        this.loading = false;
      },
      error: () => {
        this.loading = false;
        this.errorMessage = 'Impossible de charger les candidatures.';
      },
    });

    this.stages.list().subscribe({
      next: (items) => (this.stagesTotal = items.length),
    });

    this.attestations.list().subscribe({
      next: (items) => (this.attestationsTotal = items.length),
    });
  }

  countByStatus(statut: string) {
    return this.candidaturesCache.filter((c) => c.statut === statut).length;
  }

  workflowLabel(candidatureId: number) {
    const task = this.tasks.find((item) => item.candidatureId === candidatureId);
    const candidature = this.candidaturesCache.find((item) => item.id === candidatureId);
    if (task?.definitionKey === 'UserTask_Review') {
      return 'Revue RH en attente';
    }
    if (task?.definitionKey === 'UserTask_CreateStage') {
      return 'Creation du stage';
    }
    if (candidature?.statut === 'REJETEE') {
      return 'Workflow termine';
    }
    if (candidature?.statut === 'EN_STAGE' || candidature?.statut === 'TERMINEE' || candidature?.statut === 'ATTESTEE') {
      return 'Stage en cours ou clos';
    }
    return 'Aucune tache';
  }

  isStageFormOpen(taskId: string) {
    return this.openedStageTaskId === taskId;
  }

  toggleStageForm(task: CamundaTask & { candidatureId: number }) {
    if (this.isStageFormOpen(task.id)) {
      this.openedStageTaskId = null;
      this.stageFormErrors[task.id] = '';
      return;
    }

    this.openedStageTaskId = task.id;
    this.stageFormErrors[task.id] = '';
    this.stageForms[task.id] ??= this.buildDefaultStageForm(task);
  }

  private loadCamundaTasks() {
    this.tasksLoading = true;
    this.tasksError = '';
    this.workflowService.listAllTasks().subscribe({
      next: (items) => {
        const tasks = items
          .filter((task): task is CamundaTask & { candidatureId: number } => task.candidatureId !== undefined && task.candidatureId !== null)
          .sort((a, b) => a.candidatureId - b.candidatureId);
        this.tasks = tasks;
        this.syncStageForms(tasks);
        this.tasksLoading = false;
      },
      error: () => {
        this.tasks = [];
        this.tasksError = 'Impossible de charger les taches Camunda.';
        this.tasksLoading = false;
      },
    });
  }

  completeDecisionTask(taskId: string, decision: 'ACCEPTEE' | 'REJETEE') {
    this.tasksLoading = true;
    this.workflowService.completeDecisionTask(taskId, decision).subscribe({
      next: () => this.refresh(),
      error: () => {
        this.tasksLoading = false;
        this.tasksError = 'Impossible de completer la tache.';
      },
    });
  }

  completeStageTask(task: CamundaTask & { candidatureId: number }) {
    const form = this.stageForms[task.id];
    const error = this.validateStageForm(form);
    if (error) {
      this.stageFormErrors[task.id] = error;
      return;
    }

    this.tasksLoading = true;
    this.stageFormErrors[task.id] = '';
    this.workflowService.completeStageTask(task.id, form).subscribe({
      next: () => {
        this.openedStageTaskId = null;
        this.refresh();
      },
      error: (err) => {
        this.tasksLoading = false;
        this.stageFormErrors[task.id] =
          err?.error?.message || err?.message || 'Impossible de creer le stage.';
        this.tasksError = 'Impossible de completer la tache stage.';
      },
    });
  }

  private buildDefaultStageForm(task: CamundaTask & { candidatureId: number }): StageUpdateRequest {
    const candidature = this.candidaturesCache.find((item) => item.id === task.candidatureId);
    const dateDebut = new Date();
    const dateFin = new Date();
    dateFin.setMonth(dateFin.getMonth() + 4);

    return {
      dateDebut: this.toDateInput(dateDebut),
      dateFin: this.toDateInput(dateFin),
      sujet: candidature?.sujetPFE || '',
      typeStage: 'PFE',
      superviseurNom: '',
      superviseurEmail: '',
      commentaires: candidature?.description || '',
      statut: 'EN_COURS',
    };
  }

  private validateStageForm(form?: StageUpdateRequest) {
    if (!form) {
      return 'Formulaire de stage introuvable.';
    }
    if (!form.dateDebut || !form.dateFin) {
      return 'Les dates de debut et de fin sont obligatoires.';
    }
    if (form.dateDebut > form.dateFin) {
      return 'La date de debut doit preceder la date de fin.';
    }
    if (!form.sujet?.trim()) {
      return 'Le sujet du stage est obligatoire.';
    }
    return '';
  }

  private syncStageForms(tasks: Array<CamundaTask & { candidatureId: number }>) {
    const nextForms: Record<string, StageUpdateRequest> = {};
    const nextErrors: Record<string, string> = {};

    tasks.forEach((task) => {
      if (task.definitionKey === 'UserTask_CreateStage') {
        nextForms[task.id] = this.stageForms[task.id] ?? this.buildDefaultStageForm(task);
        nextErrors[task.id] = this.stageFormErrors[task.id] ?? '';
      }
    });

    this.stageForms = nextForms;
    this.stageFormErrors = nextErrors;

    if (this.openedStageTaskId && !nextForms[this.openedStageTaskId]) {
      this.openedStageTaskId = null;
    }
  }

  private toDateInput(value: Date) {
    return value.toISOString().slice(0, 10);
  }
}

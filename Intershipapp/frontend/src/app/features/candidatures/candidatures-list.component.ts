import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { forkJoin, of } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { TableModule } from 'primeng/table';
import { ButtonModule } from 'primeng/button';
import { TagModule } from 'primeng/tag';
import { FormsModule } from '@angular/forms';
import { InputTextModule } from 'primeng/inputtext';
import { Textarea } from 'primeng/textarea';
import { DialogModule } from 'primeng/dialog';
import { SelectModule } from 'primeng/select';
import { CandidatureService } from '../../core/api/candidature.service';
import { DocumentService } from '../../core/api/document.service';
import { StageService } from '../../core/api/stage.service';
import { CamundaTask, WorkflowService } from '../../core/api/workflow.service';
import { EtudiantService, EtudiantRequest } from '../../core/api/etudiant.service';
import { Candidature, CandidatureAiAnalysis } from '../../core/models/candidature';
import { DocumentItem } from '../../core/models/document';
import { StageUpdateRequest } from '../../core/models/stage';

@Component({
  selector: 'app-candidatures-list',
  standalone: true,
  imports: [
    CommonModule,
    RouterLink,
    FormsModule,
    TableModule,
    ButtonModule,
    TagModule,
    InputTextModule,
    Textarea,
    DialogModule,
    SelectModule,
  ],
  template: `
    <section class="page">
      <header class="hero">
        <div class="hero-text">
          <span class="eyebrow">RH / Candidatures</span>
          <h2>Pipeline des candidatures</h2>
          <p>
            Une vue plus calme et plus structurée pour qualifier les profils,
            suivre les dossiers et les transformer en stages.
          </p>
        </div>
        <div class="hero-actions">
          <div class="hero-links">
            <a routerLink="/candidatures/nouvelle" class="hero-link primary">
              Nouvelle candidature
            </a>
            <a routerLink="/rh" class="hero-link">
              Retour pilotage RH
            </a>
          </div>
        </div>
      </header>

      <section class="overview-strip">
        <article class="overview-card">
          <span>Total</span>
          <strong>{{ totalCount }}</strong>
          <small>Dossiers dans le pipeline</small>
        </article>
        <article class="overview-card success">
          <span>Acceptees</span>
          <strong>{{ acceptedCount }}</strong>
          <small>Profils valides</small>
        </article>
        <article class="overview-card warning">
          <span>En attente</span>
          <strong>{{ pendingCount }}</strong>
          <small>A traiter</small>
        </article>
        <article class="overview-card danger">
          <span>Rejetees</span>
          <strong>{{ rejectedCount }}</strong>
          <small>Dossiers clotures</small>
        </article>
        <article class="overview-card info">
          <span>Forts potentiels IA</span>
          <strong>{{ strongPotentialCount }}</strong>
          <small>Analyse favorable</small>
        </article>
      </section>

      <div class="workspace-grid">
        <aside class="summary-panel">
          <article class="summary-card">
            <span class="summary-label">Recherche</span>
            <div class="search search-light">
              <i class="pi pi-search"></i>
              <input
                pInputText
                type="text"
                placeholder="Sujet, email, statut..."
                (input)="dt.filterGlobal($any($event.target).value, 'contains')"
              />
            </div>
          </article>

          <article class="summary-card">
            <span class="summary-label">Filtres rapides</span>
            <div class="filter-strip vertical">
              <button
                pButton
                type="button"
                size="small"
                [severity]="activeStatusFilter === 'ALL' ? 'contrast' : 'secondary'"
                label="Tous"
                (click)="setStatusFilter('ALL')"
              ></button>
              <button
                pButton
                type="button"
                size="small"
                [severity]="activeStatusFilter === 'EN_ATTENTE' ? 'info' : 'secondary'"
                label="En attente"
                (click)="setStatusFilter('EN_ATTENTE')"
              ></button>
              <button
                pButton
                type="button"
                size="small"
                [severity]="activeStatusFilter === 'ACCEPTEE' ? 'success' : 'secondary'"
                label="Acceptees"
                (click)="setStatusFilter('ACCEPTEE')"
              ></button>
              <button
                pButton
                type="button"
                size="small"
                [severity]="activeStatusFilter === 'REJETEE' ? 'danger' : 'secondary'"
                label="Rejetees"
                (click)="setStatusFilter('REJETEE')"
              ></button>
              <button
                pButton
                type="button"
                size="small"
                [severity]="activeStatusFilter === 'WITH_STAGE' ? 'info' : 'secondary'"
                label="Avec stage"
                (click)="setStatusFilter('WITH_STAGE')"
              ></button>
            </div>
          </article>

          <article class="summary-card">
            <span class="summary-label">Lecture rapide</span>
            <ul class="summary-list">
              <li>Analyse IA pour qualifier les profils rapidement.</li>
              <li>Suivi pour ouvrir la chronologie d'un dossier.</li>
              <li>Creation de stage activee seulement apres acceptation.</li>
            </ul>
          </article>
        </aside>

        <div class="card table-card">
          <div class="card-header">
            <div>
              <h3>Suivi des candidatures</h3>
              <p>Une table centrale pour trier, qualifier et faire avancer les dossiers.</p>
            </div>
            <span class="chip subtle">Vue principale RH</span>
          </div>
          <p-table
            #dt
            [value]="filteredCandidatures"
            [loading]="loading"
            [globalFilterFields]="['sujetPFE','etudiantEmail','statut']"
            [paginator]="true"
            [rows]="6"
            responsiveLayout="scroll"
          >
            <ng-template pTemplate="header">
              <tr>
                <th>ID</th>
                <th>Sujet</th>
                <th>Statut</th>
                <th>Score</th>
                <th>Reco IA</th>
                <th>Suivi</th>
                <th>CV</th>
                <th>Stage</th>
                <th>Actions</th>
              </tr>
            </ng-template>
            <ng-template pTemplate="body" let-row>
              <tr [class.row-linked]="highlightedCandidatureId === row.id">
                <td>{{ row.id }}</td>
                <td class="cell-title">
                  <div>{{ row.sujetPFE }}</div>
                  <small>{{ row.etudiantEmail }}</small>
                </td>
                <td>
                  <p-tag
                    [value]="row.statut"
                    [severity]="statusSeverity(row.statut)"
                  ></p-tag>
                </td>
                <td>{{ row.score ?? '-' }}</td>
                <td>
                  <div *ngIf="aiInsightFor(row.id) as insight; else noInsight" class="cell-title">
                    <p-tag
                      [value]="aiRecommendationLabel(insight.recommendation)"
                      [severity]="recommendationSeverity(insight.recommendation)"
                    ></p-tag>
                    <small>Confiance {{ asPercent(insight.confidence) }}</small>
                  </div>
                  <ng-template #noInsight>
                    <span class="muted-text">Analyse indisponible</span>
                  </ng-template>
                </td>
                <td>
                  <div class="followup-mini">
                    <span class="followup-badge" [class.done]="true">Depot</span>
                    <span class="followup-badge" [class.done]="isReviewDone(row)">Revue</span>
                    <span class="followup-badge" [class.done]="!!row.stage">Stage</span>
                  </div>
                  <small class="muted-text">{{ followupLabel(row) }}</small>
                </td>
                <td>
                  <div class="cv-cell">
                    <div *ngIf="cvFor(row.id) as cv; else noCv" class="cell-title">
                      <div>{{ cv.nom }}</div>
                      <small>{{ cv.dateUpload || 'CV charge' }}</small>
                    </div>
                    <ng-template #noCv>
                      <span class="muted-text">Aucun CV</span>
                    </ng-template>
                    <div class="cv-actions">
                      <button
                        *ngIf="cvFor(row.id) as cvLink"
                        pButton
                        type="button"
                        size="small"
                        severity="contrast"
                        icon="pi pi-download"
                        label="Telecharger"
                        [loading]="downloadingDocumentId === cvLink.id"
                        (click)="downloadCv(cvLink)"
                      ></button>
                      <input
                        #cvInput
                        type="file"
                        accept=".pdf,.doc,.docx"
                        class="hidden-file"
                        (change)="uploadCv(row.id, $event)"
                      />
                      <button
                        pButton
                        type="button"
                        size="small"
                        severity="secondary"
                        [label]="cvFor(row.id) ? 'Remplacer' : 'Importer CV'"
                        [loading]="isCvUploading(row.id)"
                        (click)="cvInput.click()"
                      ></button>
                    </div>
                  </div>
                </td>
                <td>
                  <div *ngIf="row.stage; else noStage" class="cell-title">
                    <div>Stage #{{ row.stage.id }}</div>
                    <small>{{ row.stage.typeStage || row.stage.statut || 'Lie a cette candidature' }}</small>
                  </div>
                  <ng-template #noStage>
                    <span class="muted-text">Pas encore cree</span>
                  </ng-template>
                </td>
                <td class="actions">
                  <button
                    pButton
                    type="button"
                    icon="pi pi-sparkles"
                    label="Analyse IA"
                    size="small"
                    severity="help"
                    (click)="openAiAnalysis(row)"
                  ></button>
                  <button
                    pButton
                    type="button"
                    icon="pi pi-eye"
                    label="Suivi"
                    size="small"
                    severity="info"
                    (click)="openFollowup(row)"
                  ></button>
                  <button
                    pButton
                    type="button"
                    icon="pi pi-check"
                    label="Accepter"
                    size="small"
                    (click)="changeStatut(row, 'ACCEPTEE')"
                  ></button>
                  <button
                    pButton
                    type="button"
                    icon="pi pi-times"
                    label="Rejeter"
                    size="small"
                    severity="danger"
                    (click)="changeStatut(row, 'REJETEE')"
                  ></button>
                  <button
                    pButton
                    type="button"
                    icon="pi pi-briefcase"
                    label="Creer stage"
                    size="small"
                    severity="secondary"
                    [disabled]="row.statut !== 'ACCEPTEE' || !!row.stage"
                    (click)="openStageDialog(row)"
                  ></button>
                  <button
                    *ngIf="row.stage"
                    pButton
                    type="button"
                    icon="pi pi-arrow-right"
                    label="Voir stage"
                    size="small"
                    severity="contrast"
                    (click)="goToStage(row)"
                  ></button>
                  <button
                    pButton
                    type="button"
                    icon="pi pi-list"
                    label="Taches"
                    size="small"
                    severity="info"
                    (click)="openTasks(row)"
                  ></button>
                </td>
              </tr>
            </ng-template>
            <ng-template pTemplate="emptymessage">
              <tr>
                <td colspan="9">
                  <div class="empty-state">
                    Aucune candidature pour le moment.
                  </div>
                </td>
              </tr>
            </ng-template>
          </p-table>
        </div>
      </div>

      <p-dialog
        header="Creer un stage"
        [(visible)]="stageDialogVisible"
        [modal]="true"
        [style]="{ width: '560px' }"
        (onHide)="resetStageDialog()"
      >
        <div class="dialog-hero">
          <span class="dialog-tag">Creation de stage</span>
          <h4>Completer les informations du stage avant validation.</h4>
          <p>
            Cette action transforme la candidature acceptee en stage suivi dans
            la plateforme.
          </p>
        </div>
        <div class="dialog-grid">
          <div class="form-col">
            <label class="form-label">Date debut</label>
            <input
              pInputText
              type="date"
              [(ngModel)]="stageForm.dateDebut"
              class="form-input"
            />
          </div>
          <div class="form-col">
            <label class="form-label">Date fin</label>
            <input
              pInputText
              type="date"
              [(ngModel)]="stageForm.dateFin"
              class="form-input"
            />
          </div>
          <div class="form-col-full">
            <label class="form-label">Sujet</label>
            <input
              pInputText
              type="text"
              [(ngModel)]="stageForm.sujet"
              class="form-input"
            />
          </div>
          <div class="form-col">
            <label class="form-label">Superviseur</label>
            <input
              pInputText
              type="text"
              [(ngModel)]="stageForm.superviseurNom"
              class="form-input"
            />
          </div>
          <div class="form-col">
            <label class="form-label">Email superviseur</label>
            <input
              pInputText
              type="email"
              [(ngModel)]="stageForm.superviseurEmail"
              class="form-input"
            />
          </div>
          <div class="form-col-full">
            <label class="form-label">Commentaires</label>
            <textarea
              pTextarea
              rows="3"
              [(ngModel)]="stageForm.commentaires"
              class="form-input"
            ></textarea>
          </div>
          <div class="form-col-full">
            <label class="form-label">Statut</label>
            <p-select
              [options]="stageStatusOptions"
              optionLabel="label"
              optionValue="value"
              [(ngModel)]="stageForm.statut"
              class="form-input"
            ></p-select>
          </div>
          <div class="form-col-full">
            <label class="form-label">Type de stage</label>
            <p-select
              [options]="stageTypeOptions"
              optionLabel="label"
              optionValue="value"
              [(ngModel)]="stageForm.typeStage"
              class="form-input"
            ></p-select>
          </div>
        </div>
        <div class="dialog-actions">
          <button
            pButton
            type="button"
            icon="pi pi-check"
            label="Creer"
            [disabled]="stageSaving"
            (click)="createStageFromCandidature()"
          ></button>
          <span class="form-error" *ngIf="stageError">{{ stageError }}</span>
        </div>
      </p-dialog>

      <p-dialog
        header="Taches Camunda"
        [(visible)]="taskDialogVisible"
        [modal]="true"
        [style]="{ width: '560px' }"
      >
        <div *ngIf="tasksLoading" class="task-status">Chargement...</div>
        <div *ngIf="tasksError" class="form-error">{{ tasksError }}</div>
        <div *ngIf="!tasksLoading && !tasksError && tasksForCandidature.length === 0" class="empty-state">
          Aucune tache en cours.
        </div>
        <div class="task-list" *ngIf="tasksForCandidature.length">
          <div class="task-item" *ngFor="let task of tasksForCandidature">
            <div>
              <strong>{{ task.name }}</strong>
              <small class="task-meta">{{ task.definitionKey }}</small>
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
                label="Marquer stage cree"
                size="small"
                severity="secondary"
                (click)="completeStageTask(task.id)"
              ></button>
            </div>
          </div>
        </div>
      </p-dialog>

      <p-dialog
        header="Analyse du modele IA"
        [(visible)]="aiDialogVisible"
        [modal]="true"
        [style]="{ width: '560px' }"
        (onHide)="resetAiDialog()"
      >
        <div *ngIf="aiLoading" class="task-status">Analyse en cours...</div>
        <div *ngIf="aiError" class="form-error">{{ aiError }}</div>
        <div *ngIf="!aiLoading && aiAnalysis" class="ai-panel">
          <div class="ai-summary">
            <div class="ai-metric">
              <span>Score</span>
              <strong>{{ aiAnalysis.score }}/100</strong>
            </div>
            <div class="ai-metric">
              <span>Confiance</span>
              <strong>{{ aiAnalysis.confidence }}</strong>
            </div>
            <div class="ai-metric">
              <span>Recommandation</span>
              <p-tag
                [value]="aiAnalysis.recommendation"
                [severity]="recommendationSeverity(aiAnalysis.recommendation)"
              ></p-tag>
            </div>
          </div>
          <div class="ai-block">
            <h4>Pourquoi ce score ?</h4>
            <ul class="ai-reasons">
              <li *ngFor="let reason of aiAnalysis.reasons">{{ reason }}</li>
            </ul>
          </div>
          <div class="ai-meta">
            <span>Source: {{ aiAnalysis.source }}</span>
            <span>Modele: {{ aiAnalysis.modelVersion }}</span>
          </div>
        </div>
      </p-dialog>

      <p-dialog
        header="Suivi de la candidature"
        [(visible)]="followupDialogVisible"
        [modal]="true"
        [style]="{ width: '620px' }"
        (onHide)="selectedFollowup = null"
      >
        <div *ngIf="selectedFollowup as row" class="followup-panel">
          <div class="followup-hero">
            <span class="dialog-tag">Dossier #{{ row.id }}</span>
            <h4>{{ row.sujetPFE }}</h4>
            <p>{{ row.etudiantEmail }}</p>
          </div>
          <div class="followup-timeline">
            <div class="timeline-step timeline-step-depot" [class.done]="true">
              <span class="timeline-dot"></span>
              <div>
                <strong>Candidature deposee</strong>
                <small>{{ row.dateDepot || 'Date non disponible' }}</small>
              </div>
            </div>
            <div
              class="timeline-step timeline-step-review"
              [class.done]="isReviewDone(row)"
              [class.rejected]="row.statut === 'REJETEE'"
            >
              <span class="timeline-dot"></span>
              <div>
                <strong>Decision RH</strong>
                <small>{{ reviewDateLabel(row) }}</small>
                <small *ngIf="row.commentaireRH">{{ row.commentaireRH }}</small>
              </div>
            </div>
            <div class="timeline-step timeline-step-stage" [class.done]="!!row.stage">
              <span class="timeline-dot"></span>
              <div>
                <strong>Stage cree</strong>
                <small *ngIf="row.stage; else noStageFollowup">
                  Stage #{{ row.stage.id }} - {{ row.stage.typeStage || row.stage.statut || 'En cours' }}
                </small>
                <ng-template #noStageFollowup>
                  <small>Pas encore cree</small>
                </ng-template>
              </div>
            </div>
          </div>
          <div class="followup-grid">
            <div class="followup-card">
              <span>Etat actuel</span>
              <strong>{{ followupLabel(row) }}</strong>
            </div>
            <div class="followup-card">
              <span>Analyse IA</span>
              <strong>{{ aiRecommendationLabel(aiInsightFor(row.id)?.recommendation) }}</strong>
            </div>
            <div class="followup-card">
              <span>Confiance IA</span>
              <strong>{{ asPercent(aiInsightFor(row.id)?.confidence) }}</strong>
            </div>
          </div>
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
        background: radial-gradient(circle at top, #f8fafc 0%, #eef2ff 45%, #fef3c7 100%);
      }

      .hero {
        display: flex;
        justify-content: space-between;
        align-items: flex-end;
        flex-wrap: wrap;
        gap: 1.5rem;
        padding: 1.5rem 1.8rem;
        border-radius: 24px;
        background: linear-gradient(120deg, #0f172a, #1e293b 45%, #312e81 100%);
        color: #f8fafc;
        box-shadow: 0 24px 60px rgba(15, 23, 42, 0.25);
      }

      .hero-text {
        max-width: 760px;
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
        justify-items: end;
      }

      .overview-strip {
        margin-top: 1.4rem;
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(170px, 1fr));
        gap: 0.85rem;
      }

      .overview-card {
        padding: 1rem 1.1rem;
        border-radius: 18px;
        background: rgba(255, 255, 255, 0.82);
        border: 1px solid rgba(148, 163, 184, 0.2);
        border-top-width: 4px;
        box-shadow: 0 16px 40px rgba(15, 23, 42, 0.06);
        display: flex;
        flex-direction: column;
        gap: 0.25rem;
      }

      .overview-card.success {
        border-top-color: #22c55e;
      }

      .overview-card.warning {
        border-top-color: #f59e0b;
      }

      .overview-card.danger {
        border-top-color: #ef4444;
      }

      .overview-card.info {
        border-top-color: #0ea5e9;
      }

      .overview-card span {
        font-size: 0.74rem;
        letter-spacing: 0.14em;
        text-transform: uppercase;
        color: #64748b;
      }

      .overview-card strong {
        font-size: 1.7rem;
      }

      .overview-card small {
        color: #64748b;
      }

      .workspace-grid {
        margin-top: 1.4rem;
        display: grid;
        grid-template-columns: minmax(260px, 320px) minmax(0, 1fr);
        gap: 1rem;
        align-items: start;
      }

      .summary-panel {
        display: grid;
        gap: 1rem;
        position: sticky;
        top: 1rem;
      }

      .summary-card {
        background: linear-gradient(145deg, rgba(255, 255, 255, 0.96), rgba(248, 250, 252, 0.92));
        border-radius: 22px;
        padding: 1.1rem;
        border: 1px solid rgba(148, 163, 184, 0.2);
        box-shadow: 0 18px 45px rgba(15, 23, 42, 0.08);
      }

      .summary-label {
        display: block;
        margin-bottom: 0.8rem;
        font-size: 0.78rem;
        letter-spacing: 0.16em;
        text-transform: uppercase;
        color: #64748b;
      }

      .hero-links {
        display: flex;
        flex-wrap: wrap;
        gap: 0.65rem;
      }

      .hero-link {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        min-height: 2.5rem;
        padding: 0 1rem;
        border-radius: 999px;
        text-decoration: none;
        color: #f8fafc;
        border: 1px solid rgba(248, 250, 252, 0.28);
        background: rgba(248, 250, 252, 0.08);
      }

      .hero-link.primary {
        background: rgba(56, 189, 248, 0.18);
        border-color: rgba(56, 189, 248, 0.4);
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

      .search-light {
        background: #f8fafc;
        border-color: rgba(148, 163, 184, 0.28);
      }

      .search-light input {
        color: #0f172a;
      }

      .search-light input::placeholder {
        color: #94a3b8;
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

      .stat-card.info {
        border-color: rgba(56, 189, 248, 0.7);
      }

      .grid {
        margin-top: 2rem;
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(320px, 1fr));
        gap: 1.5rem;
      }

      .single-grid {
        grid-template-columns: 1fr;
      }

      .card {
        background: #ffffff;
        border-radius: 22px;
        padding: 1.5rem;
        box-shadow: 0 18px 50px rgba(15, 23, 42, 0.08);
        border: 1px solid rgba(148, 163, 184, 0.2);
      }

      .table-card {
        overflow: hidden;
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

      .form-grid,
      .dialog-grid {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
        gap: 1rem;
      }

      .form-intro {
        display: grid;
        grid-template-columns: repeat(3, minmax(0, 1fr));
        gap: 0.75rem;
        margin-bottom: 1rem;
      }

      .intro-card {
        padding: 0.9rem 1rem;
        border-radius: 16px;
        background: linear-gradient(145deg, #eff6ff, #f8fafc);
        border: 1px solid rgba(148, 163, 184, 0.2);
        display: flex;
        flex-direction: column;
        gap: 0.25rem;
      }

      .intro-card span {
        font-size: 0.75rem;
        text-transform: uppercase;
        letter-spacing: 0.12em;
        color: #64748b;
      }

      .intro-card small {
        color: #64748b;
      }

      .smart-strip {
        display: grid;
        grid-template-columns: minmax(0, 1.2fr) minmax(0, 0.8fr);
        gap: 0.75rem;
        margin-bottom: 1rem;
      }

      .smart-card {
        padding: 0.95rem 1rem;
        border-radius: 18px;
        border: 1px solid rgba(148, 163, 184, 0.2);
        background: linear-gradient(145deg, #f8fafc, #eef2ff);
      }

      .smart-card.insight {
        background: linear-gradient(145deg, #ecfeff, #eff6ff);
      }

      .smart-label {
        display: block;
        margin-bottom: 0.55rem;
        color: #64748b;
        font-size: 0.8rem;
        text-transform: uppercase;
        letter-spacing: 0.12em;
      }

      .smart-card strong {
        display: block;
        margin-bottom: 0.3rem;
        font-size: 1.05rem;
      }

      .smart-card small {
        color: #64748b;
      }

      .smart-actions,
      .smart-inline-actions {
        display: flex;
        flex-wrap: wrap;
        gap: 0.5rem;
      }

      .smart-inline-actions {
        margin-top: 0.75rem;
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

      .field-card {
        background: #f8fafc;
        border: 1px solid rgba(148, 163, 184, 0.35);
        border-radius: 16px;
        padding: 0.75rem 0.9rem;
        box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.7);
      }

      .field-card .form-label {
        font-size: 0.95rem;
      }

      .checklist-card {
        background: linear-gradient(145deg, #fff7ed, #f8fafc);
        border: 1px solid rgba(251, 191, 36, 0.25);
        border-radius: 18px;
        padding: 1rem;
      }

      .checklist-head {
        display: flex;
        justify-content: space-between;
        gap: 1rem;
        margin-bottom: 0.85rem;
      }

      .checklist-head small {
        color: #64748b;
      }

      .checklist-grid {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
        gap: 0.65rem;
      }

      .check-item {
        display: flex;
        align-items: center;
        gap: 0.55rem;
        color: #475569;
      }

      .check-item.complete {
        color: #166534;
      }

      .dot {
        width: 10px;
        height: 10px;
        border-radius: 999px;
        background: #cbd5e1;
      }

      .check-item.complete .dot {
        background: #22c55e;
      }

      .form-hint {
        color: #64748b;
        font-size: 0.85rem;
      }

      .toggle {
        display: inline-flex;
        align-items: center;
        gap: 0.5rem;
        font-size: 0.9rem;
        color: #0f172a;
      }

      .toggle input {
        width: 16px;
        height: 16px;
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

      .actions {
        display: flex;
        flex-wrap: wrap;
        gap: 0.5rem;
      }

      .filter-strip {
        display: flex;
        flex-wrap: wrap;
        gap: 0.5rem;
        margin-bottom: 1rem;
      }

      .filter-strip.vertical {
        margin-bottom: 0;
      }

      .summary-list {
        margin: 0;
        padding-left: 1rem;
        color: #334155;
        display: grid;
        gap: 0.55rem;
      }

      .cell-title small {
        color: #64748b;
        display: block;
      }

      .muted-text {
        color: #94a3b8;
      }

      .cv-cell {
        display: flex;
        flex-direction: column;
        gap: 0.45rem;
        padding: 0.8rem;
        border-radius: 16px;
        background: linear-gradient(145deg, #f8fafc, #ffffff);
        border: 1px solid rgba(148, 163, 184, 0.18);
      }

      .cv-actions {
        display: flex;
        flex-wrap: wrap;
        gap: 0.5rem;
        align-items: center;
      }

      .inline-link {
        color: #2563eb;
        text-decoration: none;
        font-size: 0.85rem;
        font-weight: 600;
      }

      .hidden-file {
        display: none;
      }

      .row-linked {
        background: rgba(226, 232, 240, 0.45);
      }

      .empty-state {
        text-align: center;
        padding: 2rem;
        color: #94a3b8;
      }

      .dialog-actions {
        display: flex;
        align-items: center;
        gap: 0.75rem;
        margin-top: 1rem;
        padding-top: 1rem;
        border-top: 1px solid rgba(148, 163, 184, 0.18);
      }

      .task-list {
        display: flex;
        flex-direction: column;
        gap: 0.75rem;
      }

      .task-item {
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 1rem;
        padding: 0.75rem 1rem;
        border-radius: 14px;
        border: 1px solid rgba(148, 163, 184, 0.2);
        background: #f8fafc;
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
      }

      .task-status {
        color: #64748b;
        margin-bottom: 0.75rem;
      }

      .followup-mini {
        display: flex;
        flex-wrap: wrap;
        gap: 0.35rem;
        margin-bottom: 0.35rem;
      }

      .followup-badge {
        padding: 0.2rem 0.55rem;
        border-radius: 999px;
        background: #e2e8f0;
        color: #64748b;
        font-size: 0.72rem;
      }

      .followup-badge.done {
        background: #dcfce7;
        color: #166534;
      }

      .followup-panel {
        display: flex;
        flex-direction: column;
        gap: 1rem;
      }

      .followup-hero {
        padding: 1rem;
        border-radius: 18px;
        background: linear-gradient(145deg, #eff6ff, #eef2ff);
        border: 1px solid rgba(148, 163, 184, 0.2);
      }

      .followup-hero h4 {
        margin: 0.7rem 0 0.3rem;
      }

      .followup-hero p {
        margin: 0;
        color: #64748b;
      }

      .followup-timeline {
        display: flex;
        flex-direction: column;
        gap: 0.9rem;
      }

      .timeline-step {
        display: flex;
        gap: 0.75rem;
        align-items: flex-start;
        color: #64748b;
        padding: 0.8rem 0.9rem;
        border-radius: 16px;
        background: #f8fafc;
        border: 1px solid rgba(148, 163, 184, 0.18);
      }

      .timeline-step.done {
        color: #0f172a;
      }

      .timeline-step.rejected {
        background: #fff1f2;
        border-color: rgba(244, 63, 94, 0.2);
      }

      .timeline-step-depot.done {
        background: #eff6ff;
        border-color: rgba(59, 130, 246, 0.2);
      }

      .timeline-step-review.done {
        background: #fffbeb;
        border-color: rgba(245, 158, 11, 0.22);
      }

      .timeline-step-stage.done {
        background: #ecfdf5;
        border-color: rgba(34, 197, 94, 0.22);
      }

      .timeline-dot {
        width: 12px;
        height: 12px;
        border-radius: 999px;
        background: #cbd5e1;
        margin-top: 0.25rem;
      }

      .timeline-step.done .timeline-dot {
        background: #22c55e;
      }

      .followup-grid {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
        gap: 0.75rem;
      }

      .followup-card {
        padding: 0.9rem 1rem;
        border-radius: 16px;
        background: #f8fafc;
        border: 1px solid rgba(148, 163, 184, 0.2);
        display: flex;
        flex-direction: column;
        gap: 0.3rem;
      }

      .followup-card span {
        color: #64748b;
        font-size: 0.85rem;
      }

      .ai-panel {
        display: flex;
        flex-direction: column;
        gap: 1rem;
      }

      .ai-summary {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(140px, 1fr));
        gap: 0.75rem;
      }

      .ai-metric {
        padding: 0.9rem 1rem;
        border-radius: 16px;
        background: #f8fafc;
        border: 1px solid rgba(148, 163, 184, 0.2);
        display: flex;
        flex-direction: column;
        gap: 0.35rem;
      }

      .ai-metric span {
        color: #64748b;
        font-size: 0.85rem;
      }

      .ai-metric strong {
        font-size: 1.4rem;
      }

      .ai-block {
        padding: 1rem;
        border-radius: 18px;
        background: linear-gradient(145deg, #f8fafc, #eef2ff);
        border: 1px solid rgba(148, 163, 184, 0.2);
      }

      .ai-block h4 {
        margin: 0 0 0.75rem;
      }

      .ai-reasons {
        margin: 0;
        padding-left: 1.1rem;
        color: #334155;
      }

      .ai-meta {
        display: flex;
        flex-wrap: wrap;
        gap: 1rem;
        color: #64748b;
        font-size: 0.85rem;
      }

      .dialog-hero {
        margin-bottom: 1rem;
        padding: 1rem 1rem 1.05rem;
        border-radius: 18px;
        background: linear-gradient(145deg, #eff6ff, #fff7ed);
        border: 1px solid rgba(148, 163, 184, 0.2);
      }

      .dialog-tag {
        display: inline-flex;
        padding: 0.3rem 0.65rem;
        border-radius: 999px;
        background: #dbeafe;
        color: #1d4ed8;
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

        .form-intro {
          grid-template-columns: 1fr;
        }

        .smart-strip {
          grid-template-columns: 1fr;
        }

        .hero {
          padding: 1.25rem;
          align-items: stretch;
        }

        .card {
          padding: 1.25rem;
        }
      }

      @media (max-width: 1100px) {
        .workspace-grid {
          grid-template-columns: 1fr;
        }
      }
    `,
  ],
})
export class CandidaturesListComponent implements OnInit {
  candidatures: Candidature[] = [];
  aiInsights: Record<number, CandidatureAiAnalysis> = {};
  cvDocuments: Record<number, DocumentItem> = {};
  cvUploading: Record<number, boolean> = {};
  downloadingDocumentId: number | null = null;
  loading = false;
  highlightedCandidatureId: number | null = null;
  activeStatusFilter: 'ALL' | 'EN_ATTENTE' | 'ACCEPTEE' | 'REJETEE' | 'WITH_STAGE' = 'ALL';
  creating = false;
  errorMessage = '';
  newCandidature = {
    etudiantEmail: '',
    sujetPFE: '',
    description: '',
  };
  autoCreateStudent = true;
  newStudent: EtudiantRequest = {
    nom: '',
    prenom: '',
    email: '',
    telephone: '',
    ecole: '',
    niveau: '',
    moyenne: null,
    competences: '',
  };
  stageDialogVisible = false;
  stageSaving = false;
  stageError = '';
  aiDialogVisible = false;
  aiLoading = false;
  aiError = '';
  aiAnalysis: CandidatureAiAnalysis | null = null;
  followupDialogVisible = false;
  selectedFollowup: Candidature | null = null;
  taskDialogVisible = false;
  tasksForCandidature: CamundaTask[] = [];
  tasksLoading = false;
  tasksError = '';
  selectedCandidatureId: number | null = null;
  stageForm: (StageUpdateRequest & { candidatureId: number | null }) = {
    candidatureId: null,
    dateDebut: '',
    dateFin: '',
    sujet: '',
    typeStage: 'PFE',
    superviseurNom: '',
    superviseurEmail: '',
    commentaires: '',
    statut: 'EN_COURS',
  };
  readonly studyLevelOptions = [
    { label: 'L3', value: 'L3' },
    { label: 'M1', value: 'M1' },
    { label: 'M2', value: 'M2' },
    { label: 'Ingenierie', value: 'Ingenierie' },
  ];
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
    private candidatureService: CandidatureService,
    public documentService: DocumentService,
    private stageService: StageService,
    private workflowService: WorkflowService,
    private etudiantService: EtudiantService,
    private route: ActivatedRoute,
    private router: Router
  ) {}

  get totalCount(): number {
    return this.candidatures.length;
  }

  get acceptedCount(): number {
    return this.candidatures.filter((item) => item.statut === 'ACCEPTEE').length;
  }

  get rejectedCount(): number {
    return this.candidatures.filter((item) => item.statut === 'REJETEE').length;
  }

  get pendingCount(): number {
    return this.candidatures.filter(
      (item) => item.statut !== 'ACCEPTEE' && item.statut !== 'REJETEE'
    ).length;
  }

  get strongPotentialCount(): number {
    return Object.values(this.aiInsights).filter(
      (item) => item.recommendation === 'FORT_POTENTIEL'
    ).length;
  }

  get filteredCandidatures(): Candidature[] {
    switch (this.activeStatusFilter) {
      case 'EN_ATTENTE':
      case 'ACCEPTEE':
      case 'REJETEE':
        return this.candidatures.filter((item) => item.statut === this.activeStatusFilter);
      case 'WITH_STAGE':
        return this.candidatures.filter((item) => !!item.stage);
      default:
        return this.candidatures;
    }
  }

  get formReadinessLabel(): string {
    const completed = [
      !!this.newCandidature.etudiantEmail,
      !!this.newCandidature.sujetPFE,
      !this.autoCreateStudent || this.isStudentFormValid(),
      !this.autoCreateStudent || this.isStudentMoyenneValid(),
      this.hasUsefulDescription(),
    ].filter(Boolean).length;
    return `${completed}/5 verifications ok`;
  }

  get inferredStageType(): 'PFE' | 'OUVRIER' | 'TECHNICIEN' | 'ETE' {
    const subject = `${this.newCandidature.sujetPFE} ${this.newCandidature.description}`.toLowerCase();
    if (subject.includes('ouvrier')) {
      return 'OUVRIER';
    }
    if (subject.includes('technicien') || subject.includes('data')) {
      return 'TECHNICIEN';
    }
    if (subject.includes('ete') || subject.includes('été') || subject.includes('summer')) {
      return 'ETE';
    }
    return 'PFE';
  }

  get inferredStageTypeLabel(): string {
    switch (this.inferredStageType) {
      case 'OUVRIER':
        return 'Type suggere: stage ouvrier';
      case 'TECHNICIEN':
        return 'Type suggere: stage technicien';
      case 'ETE':
        return "Type suggere: stage d'ete";
      default:
        return 'Type suggere: stage PFE';
    }
  }

  get smartFormHint(): string {
    if (!this.newCandidature.sujetPFE && !this.newCandidature.description) {
      return 'Ajoutez un sujet ou une description pour obtenir une suggestion plus fine.';
    }
    if (!this.newStudent.competences) {
      return 'Ajoutez aussi les competences pour enrichir le score IA.';
    }
    return 'Le dossier est deja suffisamment renseigne pour un premier passage IA.';
  }

  statusSeverity(statut: string): 'success' | 'warning' | 'danger' | 'info' {
    switch (statut) {
      case 'ACCEPTEE':
        return 'success';
      case 'REJETEE':
        return 'danger';
      case 'EN_ATTENTE':
        return 'warning';
      default:
        return 'info';
    }
  }

  recommendationSeverity(
    recommendation?: string
  ): 'success' | 'warning' | 'danger' | 'info' {
    switch (recommendation) {
      case 'FORT_POTENTIEL':
        return 'success';
      case 'MOYEN_POTENTIEL':
        return 'warning';
      case 'A_REVOIR':
        return 'danger';
      default:
        return 'info';
    }
  }

  aiRecommendationLabel(recommendation?: string): string {
    switch (recommendation) {
      case 'FORT_POTENTIEL':
        return 'Fort potentiel';
      case 'MOYEN_POTENTIEL':
        return 'Potentiel moyen';
      case 'A_REVOIR':
        return 'A revoir';
      default:
        return 'Non evalue';
    }
  }

  aiInsightFor(candidatureId: number): CandidatureAiAnalysis | null {
    return this.aiInsights[candidatureId] ?? null;
  }

  cvFor(candidatureId: number): DocumentItem | null {
    return this.cvDocuments[candidatureId] ?? null;
  }

  isCvUploading(candidatureId: number): boolean {
    return !!this.cvUploading[candidatureId];
  }

  setStatusFilter(filter: 'ALL' | 'EN_ATTENTE' | 'ACCEPTEE' | 'REJETEE' | 'WITH_STAGE') {
    this.activeStatusFilter = filter;
  }

  asPercent(value?: number): string {
    if (value === null || value === undefined) {
      return '-';
    }
    return `${Math.round(value * 100)}%`;
  }

  hasUsefulDescription(): boolean {
    return (this.newCandidature.description || '').trim().length >= 20;
  }

  applySubjectTemplate(template: string) {
    this.newCandidature.sujetPFE = template;
    if (!this.newCandidature.description) {
      this.prefillDescription();
    }
  }

  prefillDescription() {
    const subject = this.newCandidature.sujetPFE || 'Projet de stage';
    const level = this.newStudent.niveau || 'niveau a confirmer';
    const school = this.newStudent.ecole || 'ecole a confirmer';
    const skills = this.newStudent.competences || 'competences a preciser';
    this.newCandidature.description =
      `Candidature pour ${subject}. ` +
      `Le dossier concerne un etudiant de ${level} issu de ${school}. ` +
      `Competences principales: ${skills}. ` +
      `Objectif: contribuer sur un sujet concret avec accompagnement RH et suivi de stage.`;
  }

  injectSkillsIntoDescription() {
    if (!this.newStudent.competences) {
      return;
    }
    const current = (this.newCandidature.description || '').trim();
    const addition = ` Technologies et competences declarees: ${this.newStudent.competences}.`;
    this.newCandidature.description = current ? `${current}${addition}` : addition.trim();
  }

  isReviewDone(row: Candidature): boolean {
    return row.statut === 'ACCEPTEE' || row.statut === 'REJETEE' || !!row.stage;
  }

  followupLabel(row: Candidature): string {
    if (row.stage) {
      return 'Stage planifie ou en cours';
    }
    if (row.statut === 'ACCEPTEE') {
      return 'En attente de creation du stage';
    }
    if (row.statut === 'REJETEE') {
      return 'Dossier cloture';
    }
    if (row.statut === 'EN_ATTENTE') {
      return 'En cours de revue RH';
    }
    return 'Dossier depose';
  }

  reviewDateLabel(row: Candidature): string {
    if (row.statut === 'REJETEE') {
      return row.dateValidation
        ? `Rejetee le ${row.dateValidation}`
        : 'Rejetee, date non disponible';
    }
    if (row.statut === 'ACCEPTEE' || row.stage) {
      return row.dateValidation
        ? `Validee le ${row.dateValidation}`
        : 'Validee, date non disponible';
    }
    if (row.statut === 'EN_ATTENTE') {
      return 'Revue RH en attente';
    }
    return 'Decision non prise';
  }

  ngOnInit(): void {
    this.route.queryParamMap.subscribe((params) => {
      const candidatureId = Number(params.get('candidatureId'));
      this.highlightedCandidatureId =
        Number.isFinite(candidatureId) && candidatureId > 0 ? candidatureId : null;
    });
    this.fetch();
  }

  fetch() {
    this.loading = true;
    this.candidatureService.list().subscribe({
      next: (data) => {
        this.candidatures = data;
        this.loadAiInsights(data);
        this.loadCvDocuments();
      },
      error: () => {
        this.aiInsights = {};
        this.cvDocuments = {};
        this.loading = false;
      },
    });
  }

  private loadCvDocuments() {
    this.documentService.search({ type: 'CV' }).subscribe({
      next: (documents) => {
        this.cvDocuments = documents.reduce<Record<number, DocumentItem>>((accumulator, document) => {
          accumulator[document.candidatureId] = document;
          return accumulator;
        }, {});
      },
      error: () => {
        this.cvDocuments = {};
      },
    });
  }

  private loadAiInsights(candidatures: Candidature[]) {
    if (!candidatures.length) {
      this.aiInsights = {};
      this.loading = false;
      return;
    }

    forkJoin(
      candidatures.map((candidature) =>
        this.candidatureService.getAiAnalysis(candidature.id).pipe(
          catchError(() => of(null))
        )
      )
    ).subscribe({
      next: (analyses) => {
        this.aiInsights = analyses.reduce<Record<number, CandidatureAiAnalysis>>(
          (accumulator, analysis, index) => {
            if (analysis) {
              accumulator[candidatures[index].id] = analysis;
            }
            return accumulator;
          },
          {}
        );
        this.loading = false;
      },
      error: () => {
        this.aiInsights = {};
        this.loading = false;
      },
    });
  }

  changeStatut(row: Candidature, statut: string) {
    this.loading = true;
    this.workflowService.listTasks(row.id).subscribe({
      next: (tasks) => {
        const reviewTask = tasks.find((task) => task.definitionKey === 'UserTask_Review');
        if (reviewTask) {
          this.workflowService
            .completeDecisionTask(reviewTask.id, statut as 'ACCEPTEE' | 'REJETEE')
            .subscribe({
              next: () => this.fetch(),
              error: () => {
                this.loading = false;
                this.errorMessage = 'Impossible de mettre a jour le statut.';
              },
            });
          return;
        }
        this.candidatureService.updateStatut(row.id, statut).subscribe({
          next: () => this.fetch(),
          error: () => {
            this.loading = false;
            this.errorMessage = 'Impossible de mettre a jour le statut.';
          },
        });
      },
      error: () => {
        this.candidatureService.updateStatut(row.id, statut).subscribe({
          next: () => this.fetch(),
          error: () => {
            this.loading = false;
            this.errorMessage = 'Impossible de mettre a jour le statut.';
          },
        });
      },
    });
  }

  create() {
    if (!this.newCandidature.etudiantEmail || !this.newCandidature.sujetPFE) {
      this.errorMessage = 'Email et sujet PFE sont obligatoires.';
      return;
    }
    if (!this.isValidEmail(this.newCandidature.etudiantEmail)) {
      this.errorMessage = 'Email invalide.';
      return;
    }
    if (this.autoCreateStudent && !this.isStudentFormValid()) {
      this.errorMessage = 'Veuillez completer les infos etudiant requises.';
      return;
    }
    if (this.autoCreateStudent && !this.isStudentMoyenneValid()) {
      this.errorMessage = 'Moyenne invalide (0 - 20).';
      return;
    }
    this.errorMessage = '';
    this.creating = true;
    const createCandidature = () => {
      this.candidatureService
        .create({
          etudiantEmail: this.newCandidature.etudiantEmail,
          sujetPFE: this.newCandidature.sujetPFE,
          description: this.newCandidature.description || undefined,
        })
        .subscribe({
          next: () => {
            this.creating = false;
            this.newCandidature = { etudiantEmail: '', sujetPFE: '', description: '' };
            this.newStudent = {
              nom: '',
              prenom: '',
              email: '',
              telephone: '',
              ecole: '',
              niveau: '',
              moyenne: null,
              competences: '',
            };
            this.fetch();
          },
          error: () => {
            this.creating = false;
            this.errorMessage = 'Impossible de creer la candidature.';
          },
        });
    };

    if (!this.autoCreateStudent) {
      createCandidature();
      return;
    }

    const studentPayload: EtudiantRequest = {
      ...this.newStudent,
      email: this.newCandidature.etudiantEmail,
    };

    this.etudiantService.create(studentPayload).subscribe({
      next: () => createCandidature(),
      error: (err) => {
        const message =
          (typeof err?.error === 'string' && err.error) ||
          err?.error?.message ||
          err?.message ||
          '';
        const alreadyExists =
          err?.status === 409 ||
          (err?.status === 400 && /deja|existe/i.test(message));
        if (alreadyExists) {
          createCandidature();
          return;
        }
        this.creating = false;
        this.errorMessage = message || "Impossible de creer l'etudiant.";
      },
    });
  }

  isStudentFormValid(): boolean {
    return (
      !!this.newStudent.nom &&
      !!this.newStudent.prenom &&
      !!this.newStudent.telephone &&
      !!this.newStudent.ecole &&
      !!this.newStudent.niveau &&
      this.newStudent.moyenne !== null &&
      this.newStudent.moyenne !== undefined &&
      this.newStudent.moyenne !== ('' as unknown as number)
    );
  }

  isStudentMoyenneValid(): boolean {
    const value = Number(this.newStudent.moyenne);
    return !Number.isNaN(value) && value >= 0 && value <= 20;
  }

  private isValidEmail(value: string): boolean {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
  }

  openStageDialog(row: Candidature) {
    this.stageError = '';
    this.stageForm = {
      candidatureId: row.id,
      dateDebut: '',
      dateFin: '',
      sujet: row.sujetPFE || '',
      typeStage: this.inferStageTypeFromText(row.sujetPFE, row.description),
      superviseurNom: '',
      superviseurEmail: '',
      commentaires: '',
      statut: 'EN_COURS',
    };
    this.stageDialogVisible = true;
  }

  resetStageDialog() {
    this.stageDialogVisible = false;
    this.stageSaving = false;
    this.stageError = '';
  }

  openAiAnalysis(row: Candidature) {
    this.aiDialogVisible = true;
    this.aiLoading = true;
    this.aiError = '';
    this.aiAnalysis = null;
    this.candidatureService.getAiAnalysis(row.id).subscribe({
      next: (analysis) => {
        this.aiAnalysis = analysis;
        this.aiLoading = false;
      },
      error: () => {
        this.aiLoading = false;
        this.aiError = "Impossible de charger l'analyse IA.";
      },
    });
  }

  resetAiDialog() {
    this.aiDialogVisible = false;
    this.aiLoading = false;
    this.aiError = '';
    this.aiAnalysis = null;
  }

  openFollowup(row: Candidature) {
    this.selectedFollowup = row;
    this.followupDialogVisible = true;
  }

  downloadCv(document: DocumentItem) {
    this.errorMessage = '';
    this.downloadingDocumentId = document.id;
    this.documentService.download(document.id).subscribe({
      next: (blob) => {
        this.downloadingDocumentId = null;
        this.openBlob(blob, document.nom || `cv-${document.id}`);
      },
      error: () => {
        this.downloadingDocumentId = null;
        this.errorMessage = "Impossible de telecharger le CV.";
      },
    });
  }

  uploadCv(candidatureId: number, event: Event) {
    const input = event.target as HTMLInputElement | null;
    const file = input?.files?.[0];
    if (!file) {
      return;
    }

    this.cvUploading[candidatureId] = true;
    this.documentService.upload(candidatureId, 'CV', file).subscribe({
      next: (document) => {
        this.cvDocuments[candidatureId] = document;
        this.cvUploading[candidatureId] = false;
        if (input) {
          input.value = '';
        }
      },
      error: () => {
        this.cvUploading[candidatureId] = false;
        this.errorMessage = "Impossible d'importer le CV.";
        if (input) {
          input.value = '';
        }
      },
    });
  }

  createStageFromCandidature() {
    if (!this.stageForm.candidatureId) {
      this.stageError = 'Candidature invalide.';
      return;
    }
    if (!this.stageForm.dateDebut || !this.stageForm.dateFin) {
      this.stageError = 'Dates de debut et fin obligatoires.';
      return;
    }
    this.stageSaving = true;
    const { candidatureId, ...payload } = this.stageForm;
    this.stageService.createFromCandidature(candidatureId, payload).subscribe({
      next: () => {
        this.stageSaving = false;
        this.stageDialogVisible = false;
        this.completeStageWorkflowTask(candidatureId, payload);
      },
      error: () => {
        this.stageSaving = false;
        this.stageError = 'Impossible de creer le stage.';
      },
    });
  }

  openTasks(row: Candidature) {
    this.selectedCandidatureId = row.id;
    this.taskDialogVisible = true;
    this.loadTasks(row.id);
  }

  loadTasks(candidatureId: number) {
    this.tasksLoading = true;
    this.tasksError = '';
    this.workflowService.listTasks(candidatureId).subscribe({
      next: (tasks) => {
        this.tasksForCandidature = tasks;
        this.tasksLoading = false;
      },
      error: () => {
        this.tasksLoading = false;
        this.tasksError = 'Impossible de charger les taches Camunda.';
      },
    });
  }

  completeDecisionTask(taskId: string, decision: 'ACCEPTEE' | 'REJETEE') {
    this.tasksLoading = true;
    this.workflowService.completeDecisionTask(taskId, decision).subscribe({
      next: () => {
        if (this.selectedCandidatureId) {
          this.loadTasks(this.selectedCandidatureId);
        }
        this.fetch();
      },
      error: () => {
        this.tasksLoading = false;
        this.tasksError = 'Impossible de completer la tache.';
      },
    });
  }

  completeStageTask(taskId: string) {
    const payload = this.buildStageTaskPayload();
    if (!payload) {
      this.tasksError = 'Veuillez d abord creer ou renseigner le stage avant de completer la tache.';
      return;
    }
    this.tasksLoading = true;
    this.workflowService.completeStageTask(taskId, payload).subscribe({
      next: () => {
        if (this.selectedCandidatureId) {
          this.loadTasks(this.selectedCandidatureId);
        }
        this.fetch();
      },
      error: () => {
        this.tasksLoading = false;
        this.tasksError = 'Impossible de completer la tache stage.';
      },
    });
  }

  private completeStageWorkflowTask(candidatureId: number, payload: StageUpdateRequest) {
    this.workflowService.listTasks(candidatureId).subscribe({
      next: (tasks) => {
        const stageTask = tasks.find((task) => task.definitionKey === 'UserTask_CreateStage');
        if (!stageTask) {
          this.fetch();
          return;
        }
        this.workflowService.completeStageTask(stageTask.id, payload).subscribe({
          next: () => this.fetch(),
          error: () => this.fetch(),
        });
      },
      error: () => this.fetch(),
    });
  }

  private buildStageTaskPayload(): StageUpdateRequest | null {
    if (!this.selectedCandidatureId) {
      return null;
    }

    const candidature = this.candidatures.find((item) => item.id === this.selectedCandidatureId);
    if (!candidature) {
      return null;
    }

    const dateDebut = new Date();
    const dateFin = new Date();
    dateFin.setMonth(dateFin.getMonth() + 4);

    return {
      dateDebut: this.toDateInput(dateDebut),
      dateFin: this.toDateInput(dateFin),
      sujet: candidature.sujetPFE || '',
      typeStage: this.inferStageTypeFromText(candidature.sujetPFE, candidature.description),
      superviseurNom: '',
      superviseurEmail: '',
      commentaires: candidature.description || '',
      statut: 'EN_COURS',
    };
  }

  private inferStageTypeFromText(
    sujet?: string,
    description?: string
  ): 'PFE' | 'OUVRIER' | 'TECHNICIEN' | 'ETE' {
    const text = `${sujet || ''} ${description || ''}`.toLowerCase();
    if (text.includes('ouvrier')) {
      return 'OUVRIER';
    }
    if (text.includes('technicien') || text.includes('data')) {
      return 'TECHNICIEN';
    }
    if (text.includes('ete') || text.includes('été') || text.includes('summer')) {
      return 'ETE';
    }
    return 'PFE';
  }

  private toDateInput(value: Date) {
    return value.toISOString().slice(0, 10);
  }

  goToStage(row: Candidature) {
    if (!row.stage?.id) {
      return;
    }
    this.router.navigate(['/stages'], {
      queryParams: {
        stageId: row.stage.id,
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


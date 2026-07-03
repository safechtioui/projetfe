import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { InputTextModule } from 'primeng/inputtext';
import { Textarea } from 'primeng/textarea';
import { ButtonModule } from 'primeng/button';
import { TableModule } from 'primeng/table';
import { TagModule } from 'primeng/tag';
import { SelectModule } from 'primeng/select';
import { CandidatureService } from '../../core/api/candidature.service';
import { StageService } from '../../core/api/stage.service';
import { AttestationService } from '../../core/api/attestation.service';
import { KeycloakService } from '../../core/auth/keycloak.service';
import { EtudiantProfile, EtudiantRequest, EtudiantService } from '../../core/api/etudiant.service';
import { Candidature } from '../../core/models/candidature';
import { NotificationService } from '../../core/api/notification.service';
import { DocumentService } from '../../core/api/document.service';
import { DocumentItem, DocumentType } from '../../core/models/document';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, FormsModule, InputTextModule, Textarea, ButtonModule, TableModule, TagModule, SelectModule],
  template: `
    <section class="page" *ngIf="isStudentRole(); else managementDashboard">
      <header class="student-hero">
        <div class="hero-copy">
          <span class="eyebrow">Espace etudiant</span>
          <h1>Creez votre compte et deposez ensuite votre candidature.</h1>
          <p>
            Le profil etudiant est maintenant la condition d'entree pour lier
            chaque candidature a son proprietaire.
          </p>
        </div>
        <div class="hero-kpi">
          <span>Mon email</span>
          <strong>{{ keycloak.getEmail() }}</strong>
          <small>Email recupere depuis Keycloak, non modifiable ici</small>
        </div>
      </header>

      <section class="student-grid">
        <article class="flow-card" [class.ready]="hasProfile">
          <div class="flow-step">Etape 1</div>
          <h2>Creer mon compte etudiant</h2>
          <p *ngIf="!hasProfile">
            Renseignez votre profil. Une fois cree, vous pourrez deposer votre
            candidature.
          </p>
          <p *ngIf="hasProfile">
            Profil cree pour {{ profile?.prenom }} {{ profile?.nom }}. Vous
            pouvez maintenant deposer une candidature.
          </p>

          <div class="profile-summary" *ngIf="hasProfile">
            <span>{{ profile?.ecole }}</span>
            <span>{{ profile?.niveau }}</span>
            <span>Moyenne: {{ profile?.moyenne }}</span>
          </div>

          <div class="form-grid" *ngIf="!hasProfile">
            <div class="form-col">
              <label class="form-label">Nom</label>
              <input pInputText [(ngModel)]="studentForm.nom" class="form-input" />
            </div>
            <div class="form-col">
              <label class="form-label">Prenom</label>
              <input pInputText [(ngModel)]="studentForm.prenom" class="form-input" />
            </div>
            <div class="form-col">
              <label class="form-label">Email</label>
              <input pInputText [ngModel]="studentForm.email" disabled class="form-input" />
            </div>
            <div class="form-col">
              <label class="form-label">Telephone</label>
              <input pInputText [(ngModel)]="studentForm.telephone" class="form-input" />
            </div>
            <div class="form-col">
              <label class="form-label">Ecole</label>
              <input pInputText [(ngModel)]="studentForm.ecole" class="form-input" />
            </div>
            <div class="form-col">
              <label class="form-label">Niveau</label>
              <select [(ngModel)]="studentForm.niveau" class="form-input">
                <option value="">Choisir un niveau</option>
                <option *ngFor="let level of studyLevelOptions" [value]="level">{{ level }}</option>
              </select>
            </div>
            <div class="form-col">
              <label class="form-label">Moyenne</label>
              <input pInputText type="number" min="0" max="20" step="0.1" [(ngModel)]="studentForm.moyenne" class="form-input" />
            </div>
            <div class="form-col-full">
              <label class="form-label">Competences</label>
              <textarea pTextarea rows="3" [(ngModel)]="studentForm.competences" class="form-input"></textarea>
            </div>
          </div>

          <div class="actions-row" *ngIf="!hasProfile">
            <button
              pButton
              type="button"
              label="Creer mon compte"
              icon="pi pi-user-plus"
              [disabled]="profileSaving"
              (click)="createStudentProfile()"
            ></button>
            <span class="form-error" *ngIf="profileError">{{ profileError }}</span>
          </div>
        </article>

        <article class="flow-card candidature-card" [class.locked]="!hasProfile">
          <div class="flow-step">Etape 2</div>
          <h2>Deposer ma candidature</h2>
          <p *ngIf="hasProfile; else lockedText">
            Votre candidature sera automatiquement reliee a votre compte
            etudiant.
          </p>
          <ng-template #lockedText>
            <p>La creation du compte etudiant est obligatoire avant le depot.</p>
          </ng-template>

          <div class="form-grid">
            <div class="form-col-full">
              <label class="form-label">Sujet PFE</label>
              <input pInputText [(ngModel)]="candidatureForm.sujetPFE" class="form-input" />
            </div>
            <div class="form-col-full">
              <label class="form-label">Description</label>
              <textarea pTextarea rows="5" [(ngModel)]="candidatureForm.description" class="form-input"></textarea>
            </div>
          </div>

          <div class="actions-row">
            <button
              pButton
              type="button"
              label="Deposer ma candidature"
              icon="pi pi-send"
              [disabled]="!hasProfile || candidatureSaving"
              (click)="submitMyCandidature()"
            ></button>
            <span class="form-error" *ngIf="candidatureError">{{ candidatureError }}</span>
          </div>
        </article>
      </section>

      <section class="history-card">
        <div class="section-head">
          <div>
            <span class="eyebrow">Historique</span>
            <h2 class="section-title">Mes candidatures</h2>
          </div>
        </div>

        <p-table [value]="myCandidatures" responsiveLayout="scroll">
          <ng-template pTemplate="header">
            <tr>
              <th>ID</th>
              <th>Sujet</th>
              <th>Statut</th>
              <th>Score</th>
              <th>Date depot</th>
            </tr>
          </ng-template>
          <ng-template pTemplate="body" let-row>
            <tr>
              <td>{{ row.id }}</td>
              <td>{{ row.sujetPFE }}</td>
              <td>
                <p-tag [value]="row.statut" [severity]="statusSeverity(row.statut)"></p-tag>
              </td>
              <td>{{ row.score ?? '-' }}</td>
              <td>{{ row.dateDepot ?? '-' }}</td>
            </tr>
          </ng-template>
          <ng-template pTemplate="emptymessage">
            <tr>
              <td colspan="5">
                <div class="empty-state">Aucune candidature deposee pour le moment.</div>
              </td>
            </tr>
          </ng-template>
        </p-table>
      </section>

      <section class="history-card" *ngIf="myCandidatures.length">
        <div class="section-head">
          <div>
            <span class="eyebrow">Documents</span>
            <h2 class="section-title">Mes pieces de candidature</h2>
          </div>
        </div>

        <div class="form-grid">
          <div class="form-col">
            <label class="form-label">Candidature</label>
            <p-select
              [options]="candidatureOptions"
              optionLabel="label"
              optionValue="value"
              [(ngModel)]="selectedCandidatureId"
              placeholder="Choisir une candidature"
              (onChange)="loadDocumentsForSelectedCandidature()"
            ></p-select>
          </div>
          <div class="form-col">
            <label class="form-label">Type document</label>
            <p-select
              [options]="documentTypeOptions"
              optionLabel="label"
              optionValue="value"
              [(ngModel)]="selectedDocumentType"
              placeholder="Choisir un type"
            ></p-select>
          </div>
          <div class="form-col-full">
            <label class="form-label">Fichier</label>
            <input type="file" (change)="onDocumentSelected($event)" />
          </div>
        </div>

        <div class="actions-row">
          <button
            pButton
            type="button"
            label="Deposer le document"
            icon="pi pi-upload"
            [disabled]="documentUploading || !selectedCandidatureId || !selectedDocumentType || !selectedFile"
            (click)="uploadDocument()"
          ></button>
          <span class="form-error" *ngIf="documentError">{{ documentError }}</span>
        </div>

        <p-table [value]="documents" responsiveLayout="scroll">
          <ng-template pTemplate="header">
            <tr>
              <th>Nom</th>
              <th>Type</th>
              <th>Date upload</th>
              <th>Action</th>
            </tr>
          </ng-template>
          <ng-template pTemplate="body" let-row>
            <tr>
              <td>{{ row.nom }}</td>
              <td>{{ row.type }}</td>
              <td>{{ row.dateUpload ?? '-' }}</td>
              <td>
                <button
                  pButton
                  type="button"
                  size="small"
                  severity="secondary"
                  icon="pi pi-download"
                  label="Telecharger"
                  [loading]="downloadingDocumentId === row.id"
                  (click)="downloadDocument(row.id, row.nom)"
                ></button>
              </td>
            </tr>
          </ng-template>
          <ng-template pTemplate="emptymessage">
            <tr>
              <td colspan="4">
                <div class="empty-state">Aucun document depose pour cette candidature.</div>
              </td>
            </tr>
          </ng-template>
        </p-table>
      </section>

      <section class="history-card" *ngIf="recentNotifications.length">
        <div class="section-head">
          <div>
            <span class="eyebrow">Temps reel</span>
            <h2 class="section-title">Mes notifications</h2>
          </div>
        </div>
        <div class="student-notes">
          <div class="student-note" *ngFor="let note of recentNotifications">
            <span class="student-note-type">{{ note.type }}</span>
            <strong>{{ note.message }}</strong>
          </div>
        </div>
      </section>
    </section>

    <ng-template #managementDashboard>
      <section class="page">
        <header class="hero">
          <div class="hero-copy">
            <span class="eyebrow">Overview</span>
            <h1>Vue d'ensemble fluide pour superviser toute l'activite.</h1>
            <p>
              Les indicateurs essentiels remontent en premier, dans une mise en
              page plus editoriale et moins mecanique.
            </p>
          </div>
          <div class="hero-kpi">
            <span>Taux d'acceptation</span>
            <strong>{{ acceptanceRate }}%</strong>
            <small>sur l'ensemble des dossiers traites</small>
          </div>
        </header>

        <section class="kpi-grid">
          <article class="kpi-card accent">
            <span class="kpi-label">Candidatures</span>
            <strong>{{ candidaturesTotal }}</strong>
            <small>Demandes deposees</small>
          </article>
          <article class="kpi-card">
            <span class="kpi-label">Stages</span>
            <strong>{{ stagesTotal }}</strong>
            <small>Parcours en cours et termines</small>
          </article>
          <article class="kpi-card">
            <span class="kpi-label">Attestations</span>
            <strong>{{ attestationsTotal }}</strong>
            <small>Pieces deja generees</small>
          </article>
        </section>

        <section class="story-grid">
          <article class="story-card dark">
            <span class="story-tag">Focus</span>
            <h2>Un tableau plus calme, mais plus lisible.</h2>
            <p>
              Le contraste est concentre sur les chiffres utiles. Le reste laisse
              respirer l'information au lieu d'accumuler des blocs identiques.
            </p>
          </article>
          <article class="story-card light">
            <span class="story-tag">Signal</span>
            <h2>{{ acceptanceRate }}% d'acceptation</h2>
            <p>
              Indicateur central pour suivre la qualite du pipeline et reagir
              vite sur les dossiers en attente.
            </p>
          </article>
        </section>
      </section>
    </ng-template>
  `,
  styles: [
    `
      :host {
        display: block;
        color: #0f172a;
      }

      .hero,
      .student-hero {
        display: grid;
        grid-template-columns: minmax(0, 1.2fr) minmax(240px, 0.8fr);
        gap: 1rem;
      }

      .eyebrow {
        text-transform: uppercase;
        letter-spacing: 0.18em;
        font-size: 0.7rem;
        color: var(--muted);
      }

      .hero-copy,
      .hero-kpi,
      .story-card,
      .flow-card,
      .history-card {
        border-radius: 24px;
        border: 1px solid rgba(148, 163, 184, 0.18);
        box-shadow: 0 20px 50px rgba(15, 23, 42, 0.08);
      }

      .hero-copy,
      .flow-card,
      .history-card {
        padding: 1.7rem;
        background: linear-gradient(145deg, rgba(255,255,255,0.92), rgba(255,255,255,0.68));
      }

      .hero h1,
      .student-hero h1 {
        font-size: clamp(2rem, 4vw, 3.3rem);
        margin: 0.35rem 0 0.5rem;
        line-height: 0.94;
        letter-spacing: -0.05em;
      }

      .hero-copy p,
      .story-card p,
      .flow-card p {
        margin: 0;
        color: var(--muted);
      }

      .hero-kpi {
        padding: 1.3rem;
        display: flex;
        flex-direction: column;
        justify-content: flex-end;
        gap: 0.5rem;
        background: linear-gradient(145deg, #0f172a, #1d4ed8 58%, #0f766e);
        color: #f8fafc;
      }

      .hero-kpi strong {
        font-size: 2.2rem;
        letter-spacing: -0.04em;
        word-break: break-word;
      }

      .hero-kpi small {
        color: rgba(248, 250, 252, 0.72);
      }

      .student-grid,
      .kpi-grid,
      .story-grid {
        margin-top: 1.2rem;
        display: grid;
        gap: 1rem;
      }

      .student-grid,
      .story-grid {
        grid-template-columns: repeat(2, minmax(0, 1fr));
      }

      .kpi-grid {
        grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
      }

      .kpi-card {
        background: rgba(255, 255, 255, 0.84);
        border-radius: 22px;
        padding: 1.25rem;
        border: 1px solid rgba(148, 163, 184, 0.18);
        box-shadow: 0 16px 40px rgba(15, 23, 42, 0.08);
        display: flex;
        flex-direction: column;
        gap: 0.35rem;
      }

      .kpi-card.accent {
        background: linear-gradient(145deg, rgba(37,71,208,0.92), rgba(15,118,110,0.82));
        color: #f8fafc;
      }

      .kpi-card.accent small {
        color: rgba(248, 250, 252, 0.74);
      }

      .kpi-label,
      .flow-step {
        text-transform: uppercase;
        letter-spacing: 0.16em;
        font-size: 0.72rem;
      }

      .flow-step {
        display: inline-flex;
        padding: 0.3rem 0.65rem;
        border-radius: 999px;
        background: #dbeafe;
        color: #1d4ed8;
        font-weight: 700;
      }

      .flow-card.ready .flow-step {
        background: #dcfce7;
        color: #166534;
      }

      .flow-card.locked {
        opacity: 0.75;
      }

      .flow-card h2,
      .story-card h2 {
        margin: 0.9rem 0 0.5rem;
        font-size: clamp(1.5rem, 3vw, 2.2rem);
        line-height: 1;
        letter-spacing: -0.05em;
      }

      .form-grid {
        margin-top: 1rem;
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
        gap: 0.85rem;
        flex-wrap: wrap;
        margin-top: 1rem;
      }

      .profile-summary {
        display: flex;
        flex-wrap: wrap;
        gap: 0.6rem;
        margin-top: 1rem;
      }

      .profile-summary span {
        padding: 0.45rem 0.8rem;
        border-radius: 999px;
        background: #eff6ff;
        color: #1d4ed8;
        font-size: 0.86rem;
        font-weight: 600;
      }

      .history-card {
        margin-top: 1.2rem;
      }

      .form-error {
        color: #dc2626;
      }

      .story-card {
        padding: 1.4rem;
      }

      .story-card.dark {
        background: linear-gradient(145deg, #101827, #1f2937);
        color: #f8fafc;
      }

      .story-card.dark p {
        color: rgba(248, 250, 252, 0.72);
      }

      .story-card.light {
        background: linear-gradient(145deg, rgba(255,255,255,0.92), rgba(255,248,237,0.8));
      }

      .story-tag {
        display: inline-flex;
        padding: 0.3rem 0.7rem;
        border-radius: 999px;
        background: rgba(255,255,255,0.12);
        font-size: 0.74rem;
        text-transform: uppercase;
        letter-spacing: 0.16em;
      }

      .story-card.light .story-tag {
        background: rgba(37, 71, 208, 0.08);
      }

      .student-notes {
        display: grid;
        gap: 0.75rem;
      }

      .student-note {
        padding: 0.9rem 1rem;
        border-radius: 16px;
        background: linear-gradient(145deg, #eff6ff, #f8fafc);
        border: 1px solid rgba(148, 163, 184, 0.18);
      }

      .student-note strong {
        display: block;
        margin-top: 0.2rem;
      }

      .student-note-type {
        font-size: 0.72rem;
        text-transform: uppercase;
        letter-spacing: 0.16em;
        color: #1d4ed8;
      }

      @media (max-width: 900px) {
        .hero,
        .student-hero,
        .student-grid,
        .story-grid {
          grid-template-columns: 1fr;
        }
      }
    `,
  ],
})
export class DashboardComponent implements OnInit {
  candidaturesTotal = 0;
  stagesTotal = 0;
  attestationsTotal = 0;
  acceptanceRate = 0;

  profile: EtudiantProfile | null = null;
  myCandidatures: Candidature[] = [];
  documents: DocumentItem[] = [];
  recentNotifications: Array<{ type: string; message: string }> = [];
  profileSaving = false;
  candidatureSaving = false;
  documentUploading = false;
  downloadingDocumentId: number | null = null;
  profileError = '';
  candidatureError = '';
  documentError = '';
  selectedCandidatureId: number | null = null;
  selectedDocumentType: DocumentType | null = 'CV';
  selectedFile: File | null = null;

  readonly documentTypeOptions: Array<{ label: string; value: DocumentType }> = [
    { label: 'CV', value: 'CV' },
    { label: 'Lettre motivation', value: 'LETTRE_MOTIVATION' },
    { label: 'Convention', value: 'CONVENTION' },
    { label: 'Rapport', value: 'RAPPORT' },
    { label: 'Presentation', value: 'PRESENTATION' },
    { label: 'Attestation', value: 'ATTESTATION' },
    { label: 'Autre', value: 'AUTRE' },
  ];
  readonly studyLevelOptions = ['L3', 'M1', 'M2', 'Ingenierie'];

  studentForm: EtudiantRequest = {
    nom: '',
    prenom: '',
    email: '',
    telephone: '',
    ecole: '',
    niveau: '',
    moyenne: null,
    competences: '',
  };

  candidatureForm = {
    sujetPFE: '',
    description: '',
  };

  constructor(
    private candidatures: CandidatureService,
    private stages: StageService,
    private attestations: AttestationService,
    public keycloak: KeycloakService,
    private etudiants: EtudiantService,
    private notifications: NotificationService,
    private documentsApi: DocumentService
  ) {}

  ngOnInit(): void {
    this.studentForm.email = this.keycloak.getEmail();

    if (this.isStudentRole()) {
      this.notifications.loadRecent();
      this.notifications.connect();
      this.notifications.notifications$.subscribe((items) => {
        this.recentNotifications = items.slice(0, 5).map((item) => ({
          type: item.type,
          message: item.message,
        }));
        this.loadMyCandidatures();
      });
      this.loadStudentProfile();
      this.loadMyCandidatures();
      return;
    }

    this.loadCandidaturesIfAllowed();
    this.loadStagesIfAllowed();
    this.loadAttestationsIfAllowed();
  }

  get hasProfile() {
    return !!this.profile;
  }

  get candidatureOptions() {
    return this.myCandidatures.map((item) => ({
      label: `#${item.id} - ${item.sujetPFE}`,
      value: item.id,
    }));
  }

  isStudentRole() {
    return this.keycloak.hasRole('ETUDIANT');
  }

  createStudentProfile() {
    this.studentForm.email = this.keycloak.getEmail();
    if (!this.studentForm.nom || !this.studentForm.prenom || !this.studentForm.telephone || !this.studentForm.ecole || !this.studentForm.niveau || this.studentForm.moyenne === null) {
      this.profileError = 'Veuillez remplir tous les champs obligatoires du compte etudiant.';
      return;
    }

    this.profileError = '';
    this.profileSaving = true;
    this.etudiants.createMe(this.studentForm).subscribe({
      next: (profile) => {
        this.profile = profile;
        this.profileSaving = false;
      },
      error: (err) => {
        this.profileSaving = false;
        this.profileError = err?.error?.message || err?.message || 'Impossible de creer le compte etudiant.';
      },
    });
  }

  submitMyCandidature() {
    if (!this.hasProfile) {
      this.candidatureError = "Vous devez d'abord creer votre compte etudiant.";
      return;
    }
    if (!this.candidatureForm.sujetPFE) {
      this.candidatureError = 'Le sujet PFE est obligatoire.';
      return;
    }

    this.candidatureError = '';
    this.candidatureSaving = true;
    this.candidatures
      .create({
        sujetPFE: this.candidatureForm.sujetPFE,
        description: this.candidatureForm.description || undefined,
      })
      .subscribe({
        next: () => {
          this.candidatureSaving = false;
          this.candidatureForm = { sujetPFE: '', description: '' };
          this.loadMyCandidatures();
        },
        error: (err) => {
          this.candidatureSaving = false;
          this.candidatureError =
            err?.error?.message || err?.message || 'Impossible de deposer la candidature.';
        },
      });
  }

  statusSeverity(statut: string): 'success' | 'warning' | 'danger' | 'info' {
    switch (statut) {
      case 'ACCEPTEE':
        return 'success';
      case 'REJETEE':
        return 'danger';
      case 'DEPOSEE':
      case 'EN_ATTENTE':
        return 'warning';
      default:
        return 'info';
    }
  }

  onDocumentSelected(event: Event) {
    const input = event.target as HTMLInputElement | null;
    this.selectedFile = input?.files?.[0] ?? null;
  }

  uploadDocument() {
    if (!this.selectedCandidatureId || !this.selectedDocumentType || !this.selectedFile) {
      this.documentError = 'Choisissez une candidature, un type et un fichier.';
      return;
    }

    this.documentUploading = true;
    this.documentError = '';
    this.documentsApi.upload(this.selectedCandidatureId, this.selectedDocumentType, this.selectedFile).subscribe({
      next: () => {
        this.documentUploading = false;
        this.selectedFile = null;
        this.loadDocumentsForSelectedCandidature();
      },
      error: (err) => {
        this.documentUploading = false;
        this.documentError = err?.error?.message || err?.message || 'Impossible de deposer le document.';
      },
    });
  }

  loadDocumentsForSelectedCandidature() {
    if (!this.selectedCandidatureId) {
      this.documents = [];
      return;
    }
    this.documentsApi.listByCandidature(this.selectedCandidatureId).subscribe({
      next: (items) => (this.documents = items),
      error: () => (this.documents = []),
    });
  }

  downloadDocument(documentId: number, fileName: string) {
    this.downloadingDocumentId = documentId;
    this.documentError = '';
    this.documentsApi.download(documentId).subscribe({
      next: (blob) => {
        this.downloadingDocumentId = null;
        this.openBlob(blob, fileName || `document-${documentId}`);
      },
      error: (err) => {
        this.downloadingDocumentId = null;
        this.documentError = err?.error?.message || err?.message || 'Impossible de telecharger le document.';
      },
    });
  }

  private loadStudentProfile() {
    this.etudiants.getMe().subscribe({
      next: (profile) => (this.profile = profile ?? null),
      error: () => (this.profile = null),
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

  private loadMyCandidatures() {
    this.candidatures.listMine().subscribe({
      next: (items) => {
        this.myCandidatures = items;
        if (!this.selectedCandidatureId && items.length) {
          this.selectedCandidatureId = items[0].id;
        }
        if (this.selectedCandidatureId && !items.some((item) => item.id === this.selectedCandidatureId)) {
          this.selectedCandidatureId = items[0]?.id ?? null;
        }
        this.loadDocumentsForSelectedCandidature();
      },
      error: () => {
        this.myCandidatures = [];
        this.selectedCandidatureId = null;
        this.documents = [];
      },
    });
  }

  private loadCandidaturesIfAllowed() {
    if (!this.canAccessCandidatures()) {
      return;
    }
    this.candidatures.list().subscribe({
      next: (items) => {
        this.candidaturesTotal = items.length;
        const accepted = items.filter((c) => c.statut === 'ACCEPTEE').length;
        this.acceptanceRate = items.length
          ? Math.round((accepted / items.length) * 100)
          : 0;
      },
    });
  }

  private loadStagesIfAllowed() {
    if (!this.canAccessStages()) {
      return;
    }
    this.stages.list().subscribe({
      next: (items) => (this.stagesTotal = items.length),
    });
  }

  private loadAttestationsIfAllowed() {
    if (!this.canAccessAttestations()) {
      return;
    }
    this.attestations.list().subscribe({
      next: (items) => (this.attestationsTotal = items.length),
    });
  }

  private canAccessCandidatures(): boolean {
    return this.keycloak.hasRole('ADMIN') || this.keycloak.hasRole('RH');
  }

  private canAccessStages(): boolean {
    return (
      this.keycloak.hasRole('ADMIN') ||
      this.keycloak.hasRole('RH') ||
      this.keycloak.hasRole('SUPERVISEUR')
    );
  }

  private canAccessAttestations(): boolean {
    return this.keycloak.hasRole('ADMIN') || this.keycloak.hasRole('RH');
  }
}

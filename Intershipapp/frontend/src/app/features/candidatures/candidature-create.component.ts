import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { Textarea } from 'primeng/textarea';
import { SelectModule } from 'primeng/select';
import { CandidatureService } from '../../core/api/candidature.service';
import { EtudiantService, EtudiantRequest } from '../../core/api/etudiant.service';

@Component({
  selector: 'app-candidature-create',
  standalone: true,
  imports: [CommonModule, RouterLink, FormsModule, ButtonModule, InputTextModule, Textarea, SelectModule],
  template: `
    <section class="page">
      <header class="hero">
        <div class="hero-copy">
          <span class="eyebrow">RH / Creation</span>
          <h2>Nouvelle candidature</h2>
          <p>
            Saisissez le dossier en trois blocs simples : l'etudiant, la candidature,
            puis la validation finale.
          </p>
        </div>
        <div class="hero-actions">
          <a routerLink="/candidatures" class="ghost-link">Retour au suivi</a>
          <button
            pButton
            type="button"
            icon="pi pi-check"
            label="Creer la candidature"
            [disabled]="creating"
            (click)="create()"
          ></button>
        </div>
      </header>

      <section class="status-strip">
        <article class="status-card">
          <span>Etape 1</span>
          <strong>Identifier l'etudiant</strong>
          <small>Email, profil et niveau.</small>
        </article>
        <article class="status-card">
          <span>Etape 2</span>
          <strong>Definir le sujet</strong>
          <small>Un titre clair et une description utile.</small>
        </article>
        <article class="status-card highlight">
          <span>Controle</span>
          <strong>{{ formReadinessLabel }}</strong>
          <small>Etat de preparation du dossier.</small>
        </article>
      </section>

      <div class="content-grid">
        <section class="form-shell">
          <article class="section-card">
            <div class="section-head">
              <div>
                <span class="section-step">Bloc 1</span>
                <h3>Informations etudiant</h3>
              </div>
              <label class="toggle">
                <input type="checkbox" [(ngModel)]="autoCreateStudent" />
                <span>Creer l'etudiant si absent</span>
              </label>
            </div>

            <div class="form-grid compact">
              <div class="form-col">
                <label class="form-label">Email etudiant</label>
                <input
                  pInputText
                  type="email"
                  [(ngModel)]="newCandidature.etudiantEmail"
                  placeholder="etudiant@siga.tn"
                  class="form-input"
                />
                <small class="form-hint">
                  Cette adresse servira a lier le dossier a l'etudiant.
                </small>
              </div>
            </div>

            <div class="form-grid" *ngIf="autoCreateStudent">
              <div class="form-col">
                <label class="form-label">Nom</label>
                <input pInputText type="text" [(ngModel)]="newStudent.nom" placeholder="Nom" class="form-input" />
              </div>
              <div class="form-col">
                <label class="form-label">Prenom</label>
                <input pInputText type="text" [(ngModel)]="newStudent.prenom" placeholder="Prenom" class="form-input" />
              </div>
              <div class="form-col">
                <label class="form-label">Telephone</label>
                <input pInputText type="text" [(ngModel)]="newStudent.telephone" placeholder="0600000000" class="form-input" />
              </div>
              <div class="form-col">
                <label class="form-label">Ecole</label>
                <input pInputText type="text" [(ngModel)]="newStudent.ecole" placeholder="Ecole" class="form-input" />
              </div>
              <div class="form-col">
                <label class="form-label">Niveau</label>
                <p-select
                  [options]="studyLevelOptions"
                  optionLabel="label"
                  optionValue="value"
                  [(ngModel)]="newStudent.niveau"
                  class="form-input"
                  placeholder="Choisir un niveau"
                ></p-select>
              </div>
              <div class="form-col">
                <label class="form-label">Moyenne</label>
                <input
                  pInputText
                  type="number"
                  min="0"
                  max="20"
                  step="0.1"
                  [(ngModel)]="newStudent.moyenne"
                  placeholder="14.5"
                  class="form-input"
                />
              </div>
              <div class="form-col-full">
                <label class="form-label">Competences</label>
                <input
                  pInputText
                  type="text"
                  [(ngModel)]="newStudent.competences"
                  placeholder="Java, Spring, Angular"
                  class="form-input"
                />
                <small class="form-hint">Separez les competences par virgule.</small>
              </div>
            </div>
          </article>

          <article class="section-card">
            <div class="section-head">
              <div>
                <span class="section-step">Bloc 2</span>
                <h3>Informations candidature</h3>
              </div>
            </div>

            <div class="quick-actions">
              <button
                pButton
                type="button"
                size="small"
                severity="secondary"
                label="PFE Angular/Spring"
                (click)="applySubjectTemplate('PFE Angular/Spring')"
              ></button>
              <button
                pButton
                type="button"
                size="small"
                severity="secondary"
                label="Stage technicien Data"
                (click)="applySubjectTemplate('Stage technicien Data')"
              ></button>
              <button
                pButton
                type="button"
                size="small"
                severity="secondary"
                label="Stage ete DevOps"
                (click)="applySubjectTemplate('Stage ete DevOps')"
              ></button>
            </div>

            <div class="form-grid">
              <div class="form-col-full">
                <label class="form-label">Sujet PFE</label>
                <input
                  pInputText
                  type="text"
                  [(ngModel)]="newCandidature.sujetPFE"
                  placeholder="Sujet du projet"
                  class="form-input"
                />
                <small class="form-hint">Choisissez un intitule simple, clair et exploitable.</small>
              </div>

              <div class="form-col-full">
                <label class="form-label">Description</label>
                <textarea
                  pTextarea
                  rows="6"
                  [(ngModel)]="newCandidature.description"
                  placeholder="Description du besoin, du contexte et des technologies attendues"
                  class="form-input"
                ></textarea>
                <div class="smart-inline-actions">
                  <button
                    pButton
                    type="button"
                    size="small"
                    severity="help"
                    label="Generer une base"
                    (click)="prefillDescription()"
                  ></button>
                  <button
                    pButton
                    type="button"
                    size="small"
                    severity="contrast"
                    label="Inserer competences"
                    [disabled]="!newStudent.competences"
                    (click)="injectSkillsIntoDescription()"
                  ></button>
                </div>
              </div>
            </div>
          </article>

          <article class="section-card final-card">
            <div class="section-head">
              <div>
                <span class="section-step">Bloc 3</span>
                <h3>Validation</h3>
              </div>
            </div>

            <div class="checklist-grid">
              <div class="check-item" [class.complete]="!!newCandidature.etudiantEmail">
                <span class="dot"></span><span>Email etudiant renseigne</span>
              </div>
              <div class="check-item" [class.complete]="!!newCandidature.sujetPFE">
                <span class="dot"></span><span>Sujet PFE defini</span>
              </div>
              <div class="check-item" [class.complete]="!autoCreateStudent || isStudentFormValid()">
                <span class="dot"></span><span>Profil etudiant complet</span>
              </div>
              <div class="check-item" [class.complete]="!autoCreateStudent || isStudentMoyenneValid()">
                <span class="dot"></span><span>Moyenne coherente</span>
              </div>
              <div class="check-item" [class.complete]="hasUsefulDescription()">
                <span class="dot"></span><span>Description exploitable</span>
              </div>
            </div>

            <div class="actions-row strong">
              <button
                pButton
                type="button"
                icon="pi pi-plus"
                label="Creer la candidature"
                [disabled]="creating"
                (click)="create()"
              ></button>
              <a routerLink="/candidatures" class="ghost-link subtle">Retour au suivi</a>
              <span class="form-error" *ngIf="errorMessage">{{ errorMessage }}</span>
            </div>
          </article>
        </section>

        <aside class="side-panel">
          <article class="side-card insight">
            <span class="smart-label">Lecture intelligente</span>
            <strong>{{ inferredStageTypeLabel }}</strong>
            <small>{{ smartFormHint }}</small>
          </article>

          <article class="side-card">
            <span class="smart-label">Conseils de saisie</span>
            <ul class="tip-list">
              <li>Commencez par l'email etudiant.</li>
              <li>Donnez un sujet specifique plutot qu'un titre vague.</li>
              <li>Ajoutez une description suffisamment detaillee.</li>
              <li>Renseignez les competences pour enrichir l'analyse IA.</li>
            </ul>
          </article>

          <article class="side-card">
            <span class="smart-label">Apres creation</span>
            <small>
              La page de suivi s'ouvrira automatiquement sur la candidature creee
              pour que vous puissiez continuer le traitement RH.
            </small>
          </article>
        </aside>
      </div>
    </section>
  `,
  styles: [`
    :host { display:block; color:#0f172a; }
    .page { min-height:100vh; padding:2.5rem 3vw 3rem; background:radial-gradient(circle at top, #f8fafc 0%, #eef2ff 45%, #fef3c7 100%); }
    .hero { display:flex; justify-content:space-between; align-items:flex-end; flex-wrap:wrap; gap:1.5rem; padding:1.5rem 1.8rem; border-radius:24px; background:linear-gradient(120deg, #0f172a, #1e293b 45%, #312e81 100%); color:#f8fafc; box-shadow:0 24px 60px rgba(15, 23, 42, 0.25); }
    .hero-copy { max-width:720px; }
    .eyebrow { text-transform:uppercase; letter-spacing:0.18em; font-size:0.7rem; color:rgba(248, 250, 252, 0.7); }
    .hero h2 { font-size:clamp(1.8rem, 2.6vw, 2.6rem); margin:0.35rem 0 0.5rem; }
    .hero p { margin:0; max-width:620px; }
    .hero-actions, .smart-inline-actions, .actions-row, .quick-actions { display:flex; flex-wrap:wrap; gap:0.5rem; }
    .ghost-link { display:inline-flex; align-items:center; justify-content:center; min-height:2.5rem; padding:0 1rem; border-radius:999px; text-decoration:none; border:1px solid rgba(248,250,252,0.35); color:#f8fafc; }
    .ghost-link.subtle { border-color:rgba(148,163,184,0.35); color:#0f172a; }
    .status-strip { margin-top:1.35rem; display:grid; grid-template-columns:repeat(3, minmax(0,1fr)); gap:0.85rem; }
    .status-card { padding:1rem 1.1rem; border-radius:18px; background:rgba(255,255,255,0.72); border:1px solid rgba(148,163,184,0.2); border-top-width:4px; box-shadow:0 16px 40px rgba(15,23,42,0.06); display:flex; flex-direction:column; gap:0.25rem; }
    .status-card:nth-child(1) { border-top-color:#0ea5e9; }
    .status-card:nth-child(2) { border-top-color:#6366f1; }
    .status-card:nth-child(3) { border-top-color:#22c55e; }
    .status-card span, .smart-label, .section-step { font-size:0.75rem; text-transform:uppercase; letter-spacing:0.12em; color:#64748b; }
    .status-card strong { font-size:1.05rem; }
    .status-card small, .side-card small, .form-hint { color:#64748b; }
    .status-card.highlight { background:linear-gradient(145deg,#ecfeff,#eef2ff); }
    .content-grid { margin-top:1.35rem; display:grid; grid-template-columns:minmax(0,1.35fr) minmax(280px,0.65fr); gap:1rem; align-items:start; }
    .form-shell { display:grid; gap:1rem; }
    .section-card, .side-card { background:#fff; border-radius:22px; padding:1.25rem; box-shadow:0 18px 50px rgba(15, 23, 42, 0.08); border:1px solid rgba(148, 163, 184, 0.2); }
    .section-card { position:relative; overflow:hidden; }
    .section-card::before { content:''; position:absolute; inset:0 auto 0 0; width:5px; background:linear-gradient(180deg,#0ea5e9,#6366f1,#22c55e); }
    .section-head { display:flex; justify-content:space-between; align-items:flex-start; gap:1rem; margin-bottom:1rem; padding-left:.35rem; }
    .section-head h3 { margin:0.35rem 0 0; font-size:1.2rem; }
    .form-grid { display:grid; grid-template-columns:repeat(auto-fit,minmax(220px,1fr)); gap:1rem; }
    .form-grid.compact { grid-template-columns:minmax(0,1fr); }
    .form-col, .form-col-full { display:flex; flex-direction:column; gap:0.4rem; }
    .form-col-full { grid-column:1 / -1; }
    .form-label { font-weight:600; }
    .form-input { width:100%; }
    .toggle { display:inline-flex; align-items:center; gap:0.5rem; min-height:2.5rem; padding:0.55rem 0.8rem; border-radius:14px; background:#f8fafc; border:1px solid rgba(148,163,184,0.25); }
    .checklist-grid { display:grid; grid-template-columns:repeat(auto-fit,minmax(180px,1fr)); gap:0.65rem; }
    .check-item { display:flex; align-items:center; gap:0.55rem; color:#475569; }
    .check-item.complete { color:#166534; }
    .dot { width:10px; height:10px; border-radius:999px; background:#cbd5e1; }
    .check-item.complete .dot { background:#22c55e; }
    .side-panel { display:grid; gap:1rem; position:sticky; top:1rem; }
    .side-card.insight { background:linear-gradient(145deg,#ecfeff,#eff6ff); }
    .side-card strong { display:block; margin:.35rem 0; font-size:1.05rem; }
    .tip-list { margin:0; padding-left:1rem; color:#334155; display:grid; gap:.5rem; }
    .final-card { background:linear-gradient(145deg,#fff7ed,#ffffff); }
    .actions-row.strong { margin-top:1rem; align-items:center; }
    .form-error { color:#dc2626; }
    @media (max-width:900px) {
      .hero, .status-strip, .content-grid { grid-template-columns:1fr; flex-direction:column; }
    }
    @media (max-width:720px) {
      .page { padding:2rem 1.25rem 2.5rem; }
      .section-card, .side-card { padding:1.1rem; }
    }
  `],
})
export class CandidatureCreateComponent {
  creating = false;
  errorMessage = '';
  autoCreateStudent = true;
  newCandidature = { etudiantEmail: '', sujetPFE: '', description: '' };
  newStudent: EtudiantRequest = {
    nom: '', prenom: '', email: '', telephone: '', ecole: '', niveau: '', moyenne: null, competences: '',
  };

  readonly studyLevelOptions = [
    { label: 'L3', value: 'L3' },
    { label: 'M1', value: 'M1' },
    { label: 'M2', value: 'M2' },
    { label: 'Ingenierie', value: 'Ingenierie' },
  ];

  constructor(
    private candidatureService: CandidatureService,
    private etudiantService: EtudiantService,
    private router: Router
  ) {}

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
    if (subject.includes('ouvrier')) return 'OUVRIER';
    if (subject.includes('technicien') || subject.includes('data')) return 'TECHNICIEN';
    if (subject.includes('ete') || subject.includes('été') || subject.includes('summer')) return 'ETE';
    return 'PFE';
  }

  get inferredStageTypeLabel(): string {
    switch (this.inferredStageType) {
      case 'OUVRIER': return 'Type suggere: stage ouvrier';
      case 'TECHNICIEN': return 'Type suggere: stage technicien';
      case 'ETE': return "Type suggere: stage d'ete";
      default: return 'Type suggere: stage PFE';
    }
  }

  get smartFormHint(): string {
    if (!this.newCandidature.sujetPFE && !this.newCandidature.description) return 'Ajoutez un sujet ou une description pour obtenir une suggestion plus fine.';
    if (!this.newStudent.competences) return 'Ajoutez aussi les competences pour enrichir le score IA.';
    return 'Le dossier est deja suffisamment renseigne pour un premier passage IA.';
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
      this.candidatureService.create({
        etudiantEmail: this.newCandidature.etudiantEmail,
        sujetPFE: this.newCandidature.sujetPFE,
        description: this.newCandidature.description || undefined,
      }).subscribe({
        next: (created) => {
          this.creating = false;
          this.router.navigate(['/candidatures'], { queryParams: { candidatureId: created.id } });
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

    const studentPayload: EtudiantRequest = { ...this.newStudent, email: this.newCandidature.etudiantEmail };
    this.etudiantService.create(studentPayload).subscribe({
      next: () => createCandidature(),
      error: (err) => {
        const message = (typeof err?.error === 'string' && err.error) || err?.error?.message || err?.message || '';
        const alreadyExists = err?.status === 409 || (err?.status === 400 && /deja|existe/i.test(message));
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
    return !!this.newStudent.nom &&
      !!this.newStudent.prenom &&
      !!this.newStudent.telephone &&
      !!this.newStudent.ecole &&
      !!this.newStudent.niveau &&
      this.newStudent.moyenne !== null &&
      this.newStudent.moyenne !== undefined &&
      this.newStudent.moyenne !== ('' as unknown as number);
  }

  isStudentMoyenneValid(): boolean {
    const value = Number(this.newStudent.moyenne);
    return !Number.isNaN(value) && value >= 0 && value <= 20;
  }

  hasUsefulDescription(): boolean {
    return (this.newCandidature.description || '').trim().length >= 20;
  }

  applySubjectTemplate(template: string) {
    this.newCandidature.sujetPFE = template;
    if (!this.newCandidature.description) this.prefillDescription();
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
    if (!this.newStudent.competences) return;
    const current = (this.newCandidature.description || '').trim();
    const addition = ` Technologies et competences declarees: ${this.newStudent.competences}.`;
    this.newCandidature.description = current ? `${current}${addition}` : addition.trim();
  }

  private isValidEmail(value: string): boolean {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
  }
}

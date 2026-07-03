import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-forbidden',
  standalone: true,
  imports: [CommonModule, RouterLink],
  template: `
    <section class="page">
      <div class="card">
        <span class="badge">Acces refuse</span>
        <h1>Vous n'avez pas les droits.</h1>
        <p>
          Cette section est reservee. Contactez un administrateur si vous pensez
          qu'il s'agit d'une erreur.
        </p>
        <div class="actions">
          <a routerLink="/" class="btn-solid">Retour a l'accueil</a>
          <a routerLink="/dashboard" class="btn-outline">Aller au dashboard</a>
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
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 2rem;
        background: radial-gradient(circle at top, #fee2e2 0%, #fef3c7 45%, #e0e7ff 100%);
      }

      .card {
        background: #ffffff;
        border-radius: 24px;
        padding: 2rem;
        max-width: 520px;
        text-align: center;
        border: 1px solid rgba(148, 163, 184, 0.25);
        box-shadow: 0 24px 60px rgba(15, 23, 42, 0.12);
      }

      h1 {\r\n        margin: 0.8rem 0 0.6rem;
      }

      p {
        color: #64748b;
        margin: 0;
      }

      .badge {
        display: inline-flex;
        padding: 0.35rem 0.8rem;
        border-radius: 999px;
        background: #fee2e2;
        color: #991b1b;
        font-size: 0.75rem;
        font-weight: 600;
        letter-spacing: 0.08em;
        text-transform: uppercase;
      }

      .actions {
        margin-top: 1.5rem;
        display: flex;
        justify-content: center;
        flex-wrap: wrap;
        gap: 0.75rem;
      }

      .btn-solid,
      .btn-outline {
        padding: 0.6rem 1.2rem;
        border-radius: 999px;
        text-decoration: none;
        font-weight: 600;
      }

      .btn-solid {
        background: #1f2937;
        color: #ffffff;
      }

      .btn-outline {
        border: 1px solid #1f2937;
        color: #1f2937;
      }
    `,
  ],
})
export class ForbiddenComponent {}


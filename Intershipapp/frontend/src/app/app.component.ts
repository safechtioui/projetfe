import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink, RouterOutlet } from '@angular/router';
import { KeycloakService } from './core/auth/keycloak.service';
import { NotificationEvent, NotificationService } from './core/api/notification.service';

@Component({
  selector: 'app-root',
  imports: [CommonModule, RouterLink, RouterOutlet],
  templateUrl: './app.component.html',
  styleUrl: './app.component.scss'
})
export class AppComponent implements OnInit {
  title = 'frontend';
  role = '';
  navLinks: Array<{ label: string; path: string }> = [];
  notifications: NotificationEvent[] = [];

  constructor(
    private keycloak: KeycloakService,
    private notificationService: NotificationService
  ) {}

  ngOnInit(): void {
    this.refreshSession();
    if (this.isAuthenticated) {
      this.notificationService.loadRecent();
      this.notificationService.connect();
      this.notificationService.notifications$.subscribe((items) => {
        this.notifications = items.slice(0, 5);
      });
    }
  }

  get userEmail() {
    return this.keycloak.getEmail();
  }

  get isAuthenticated() {
    return this.keycloak.isAuthenticated();
  }

  logout() {
    this.keycloak.logout();
  }

  private buildNavLinks(role: string) {
    if (role === 'RH') {
      return [
        { label: 'Pilotage RH', path: '/rh' },
        { label: 'Nouvelle candidature', path: '/candidatures/nouvelle' },
        { label: 'Suivi candidatures', path: '/candidatures' },
        { label: 'Stages', path: '/stages' },
        { label: 'Documents', path: '/documents' },
        { label: 'Attestations', path: '/attestations' },
      ];
    }
    if (role === 'SUPERVISEUR') {
      return [
        { label: 'Espace Superviseur', path: '/dashboard' },
        { label: 'Stages', path: '/stages' },
      ];
    }
    if (role === 'ETUDIANT') {
      return [{ label: 'Espace Etudiant', path: '/dashboard' }];
    }
    return [
      { label: 'Dashboard Admin', path: '/dashboard' },
      { label: 'Nouvelle candidature', path: '/candidatures/nouvelle' },
      { label: 'Suivi candidatures', path: '/candidatures' },
      { label: 'Stages', path: '/stages' },
      { label: 'Documents', path: '/documents' },
      { label: 'Attestations', path: '/attestations' },
    ];
  }

  private refreshSession() {
    this.role = this.keycloak.getPrimaryRole();
    this.applyTheme(this.role);
    this.navLinks = this.buildNavLinks(this.role);
  }

  private applyTheme(role: string) {
    const body = document.body;
    body.classList.remove('theme-rh', 'theme-admin', 'theme-etudiant', 'theme-superviseur');
    if (role === 'RH') body.classList.add('theme-rh');
    else if (role === 'SUPERVISEUR') body.classList.add('theme-superviseur');
    else if (role === 'ETUDIANT') body.classList.add('theme-etudiant');
    else body.classList.add('theme-admin');
  }
}



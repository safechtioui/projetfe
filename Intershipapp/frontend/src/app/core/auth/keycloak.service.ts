import { Injectable } from '@angular/core';
import Keycloak, { KeycloakInstance } from 'keycloak-js';
import { catchError, from, map, of, switchMap, timeout } from 'rxjs';

@Injectable({ providedIn: 'root' })
export class KeycloakService {
  private kc!: KeycloakInstance;

  init() {
    const { protocol, hostname, origin } = window.location;
    const keycloakUrl = `${protocol}//${hostname}:8082`;

    this.kc = new Keycloak({
      url: keycloakUrl,
      realm: 'internshipflow',
      clientId: 'frontend',
    });

    return from(
      this.kc.init({
        onLoad: 'login-required',
        pkceMethod: 'S256',
        checkLoginIframe: false,
        redirectUri: `${origin}/`,
      })
    ).pipe(
      timeout({ first: 8000 }),
      catchError(() => of(false))
    );
  }

  token$() {
    if (!this.kc?.authenticated) {
      return of('');
    }

    return of(this.kc).pipe(
      switchMap((kc) => from(kc.updateToken(30)).pipe(map(() => kc.token ?? '')))
    );
  }

  isAuthenticated() {
    return this.kc?.authenticated ?? false;
  }

  getEmail() {
    const token = this.kc?.tokenParsed as
      | { email?: string; preferred_username?: string }
      | undefined;
    return token?.email || token?.preferred_username || '';
  }

  logout() {
    return this.kc.logout({ redirectUri: `${window.location.origin}/` });
  }

  hasRole(role: string) {
    return this.kc?.realmAccess?.roles.includes(role) ?? false;
  }

  getPrimaryRole(): 'ADMIN' | 'RH' | 'SUPERVISEUR' | 'ETUDIANT' | '' {
    const roles = this.kc?.realmAccess?.roles ?? [];
    if (roles.includes('ADMIN')) return 'ADMIN';
    if (roles.includes('RH')) return 'RH';
    if (roles.includes('SUPERVISEUR')) return 'SUPERVISEUR';
    if (roles.includes('ETUDIANT')) return 'ETUDIANT';
    return '';
  }
}

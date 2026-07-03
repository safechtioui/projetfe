import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { KeycloakService } from './keycloak.service';

export const roleGuard = (roles: string[]): CanActivateFn => () => {
  const auth = inject(KeycloakService);
  const router = inject(Router);

  if (!auth.isAuthenticated()) {
    return router.parseUrl('/');
  }

  return roles.some((role) => auth.hasRole(role))
    ? true
    : router.parseUrl('/forbidden');
};




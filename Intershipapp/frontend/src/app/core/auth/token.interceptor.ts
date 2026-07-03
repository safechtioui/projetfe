import { inject } from '@angular/core';
import { HttpInterceptorFn } from '@angular/common/http';
import { switchMap } from 'rxjs/operators';
import { KeycloakService } from './keycloak.service';

export const tokenInterceptor: HttpInterceptorFn = (req, next) => {
  const kc = inject(KeycloakService);
  if (!req.url.includes('/api')) {
    return next(req);
  }
  return kc.token$().pipe(
    switchMap((token) => {
      if (!token) {
        return next(req);
      }
      return next(req.clone({ setHeaders: { Authorization: `Bearer ${token}` } }));
    })
  );
};





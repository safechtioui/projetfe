import { Routes } from '@angular/router';
import { DashboardComponent } from './features/dashboard/dashboard.component';
import { CandidatureCreateComponent } from './features/candidatures/candidature-create.component';
import { CandidaturesListComponent } from './features/candidatures/candidatures-list.component';
import { StagesListComponent } from './features/stages/stages-list.component';
import { AttestationsListComponent } from './features/attestations/attestations-list.component';
import { ForbiddenComponent } from './features/forbidden/forbidden.component';
import { roleGuard } from './core/auth/role.guard';
import { RoleHomeComponent } from './core/layout/role-home.component';
import { RhDashboardComponent } from './features/rh/rh-dashboard.component';
import { DocumentsListComponent } from './features/documents/documents-list.component';

export const routes: Routes = [
  { path: '', component: RoleHomeComponent },
  {
    path: 'rh',
    component: RhDashboardComponent,
    canActivate: [roleGuard(['ADMIN', 'RH'])],
  },
  {
    path: 'dashboard',
    component: DashboardComponent,
    canActivate: [roleGuard(['ADMIN', 'RH', 'SUPERVISEUR', 'ETUDIANT'])],
  },
  {
    path: 'candidatures/nouvelle',
    component: CandidatureCreateComponent,
    canActivate: [roleGuard(['ADMIN', 'RH'])],
  },
  {
    path: 'candidatures',
    component: CandidaturesListComponent,
    canActivate: [roleGuard(['ADMIN', 'RH'])],
  },
  {
    path: 'stages',
    component: StagesListComponent,
    canActivate: [roleGuard(['ADMIN', 'RH', 'SUPERVISEUR'])],
  },
  {
    path: 'attestations',
    component: AttestationsListComponent,
    canActivate: [roleGuard(['ADMIN', 'RH'])],
  },
  {
    path: 'documents',
    component: DocumentsListComponent,
    canActivate: [roleGuard(['ADMIN', 'RH'])],
  },
  { path: 'forbidden', component: ForbiddenComponent },
  { path: '**', redirectTo: 'dashboard' },
];


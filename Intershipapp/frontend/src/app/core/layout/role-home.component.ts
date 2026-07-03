import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { KeycloakService } from '../auth/keycloak.service';

@Component({
  selector: 'app-role-home',
  standalone: true,
  template: ``,
})
export class RoleHomeComponent implements OnInit {
  constructor(private keycloak: KeycloakService, private router: Router) {}

  ngOnInit(): void {
    const role = this.keycloak.getPrimaryRole();
    if (role === 'RH') {
      this.router.navigateByUrl('/rh');
      return;
    }
    this.router.navigateByUrl('/dashboard');
  }
}

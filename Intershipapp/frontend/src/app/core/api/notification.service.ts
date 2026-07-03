import { Injectable, NgZone } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Client } from '@stomp/stompjs';
import SockJS from 'sockjs-client';
import { BehaviorSubject } from 'rxjs';
import { KeycloakService } from '../auth/keycloak.service';

export type NotificationEvent = {
  id?: number | null;
  destinataire?: string | null;
  message: string;
  type: string;
  candidatureId?: number | null;
  date?: string | null;
};

@Injectable({ providedIn: 'root' })
export class NotificationService {
  private client?: Client;
  private connecting = false;
  private readonly notificationsSubject = new BehaviorSubject<NotificationEvent[]>([]);
  notifications$ = this.notificationsSubject.asObservable();

  constructor(
    private zone: NgZone,
    private http: HttpClient,
    private keycloak: KeycloakService
  ) {}

  connect() {
    if (this.client?.active || this.connecting) {
      return;
    }
    this.connecting = true;
    this.client = new Client({
      webSocketFactory: () =>
        new SockJS('/api/ws', undefined, {
          transports: ['xhr-streaming', 'xhr-polling'],
        }),
      reconnectDelay: 5000,
      onConnect: () => {
        this.connecting = false;
        this.subscribeDestinations();
      },
      onWebSocketClose: () => {
        this.connecting = false;
      },
      onStompError: () => {
        this.connecting = false;
      },
    });

    this.client.activate();
  }

  loadRecent() {
    this.http.get<NotificationEvent[]>('/api/notifications/me').subscribe({
      next: (items) => this.notificationsSubject.next(items),
      error: () => this.notificationsSubject.next([]),
    });
  }

  disconnect() {
    this.connecting = false;
    this.client?.deactivate();
  }

  private subscribeDestinations() {
    const destinations = new Set<string>();
    const role = this.keycloak.getPrimaryRole();
    const email = this.keycloak.getEmail();

    if (role) {
      destinations.add(`/topic/notifications/${this.toTopicKey(role)}`);
    }
    if (email) {
      destinations.add(`/topic/notifications/${this.toTopicKey(email)}`);
    }

    destinations.forEach((destination) => {
      this.client?.subscribe(destination, (message) => {
        this.zone.run(() => {
          const payload = JSON.parse(message.body) as NotificationEvent;
          const current = this.notificationsSubject.getValue();
          const next = [payload, ...current.filter((item) => item.id !== payload.id)].slice(0, 20);
          this.notificationsSubject.next(next);
        });
      });
    });
  }

  private toTopicKey(value: string) {
    return value.replace(/[^a-zA-Z0-9_-]/g, '_');
  }
}

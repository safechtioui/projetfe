import { bootstrapApplication } from '@angular/platform-browser';
import { appConfig } from './app/app.config';
import { AppComponent } from './app/app.component';

// SockJS/Stomp expects a Node-like global in some builds.
const globalRef = globalThis as unknown as { global?: typeof globalThis };
if (!globalRef.global) {
  globalRef.global = globalThis;
}

bootstrapApplication(AppComponent, appConfig)
  .catch((err) => console.error(err));

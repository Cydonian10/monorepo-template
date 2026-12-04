import { Component, inject } from '@angular/core';
import { AuthService } from '../auth/services/auth.service';

@Component({
  selector: 'app-panel-home',
  template: `<h1 class="text-2xl font-semibold">Bienvenido a tu panel</h1>
    <p class="mt-3 text-base-content/65">Selecciona una opción del menú para comenzar.</p>`,
})
export class PanelHome {}
@Component({
  selector: 'app-panel-profile',
  template: `<h1 class="text-2xl font-semibold">Mi perfil</h1>
    @if (auth.user(); as user) {
      <div class="mt-6 rounded-2xl border border-base-content/10 bg-base-100 p-6">
        <p>{{ user.name }}</p>
        <p class="mt-2 text-sm text-base-content/65">{{ user.email }}</p>
      </div>
    }`,
})
export class PanelProfile {
  readonly auth = inject(AuthService);
}

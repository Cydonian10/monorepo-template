import { Component, inject } from '@angular/core';
import { Router, RouterOutlet } from '@angular/router';
import { AuthService } from '../auth/services/auth.service';
import { Sidebar, type SidebarSection } from '../shared/components/sidebar/sidebar';
import { Button } from '../shared/components/button/button';

@Component({
  selector: 'app-panel',
  imports: [Sidebar, RouterOutlet, Button],
  template: ` <app-sidebar
      [sections]="sections"
      [userName]="auth.user()?.name ?? ''"
      [userRole]="auth.user()?.role ?? ''"
    />
    <main class="min-h-screen bg-base-200 px-6 py-20 text-base-content md:ml-59 md:px-10 md:py-10">
      <header class="mb-8 flex items-center justify-between gap-4">
        <span class="text-sm text-base-content/65">{{ auth.user()?.name }}</span
        ><button appButton variant="outline" type="button" (click)="logout()">Cerrar sesión</button>
      </header>
      <router-outlet />
    </main>`,
})
export class Panel {
  readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  readonly sections: SidebarSection[] = [
    {
      label: 'Mi cuenta',
      items: [
        { label: 'Inicio', route: '/panel' },
        { label: 'Mi perfil', route: '/panel/perfil' },
      ],
    },
  ];
  logout() {
    this.auth.logout().subscribe({ next: () => void this.router.navigateByUrl('/auth/login') });
  }
}

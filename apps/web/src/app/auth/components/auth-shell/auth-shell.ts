import { Component } from '@angular/core';

@Component({
  selector: 'app-auth-shell',
  template: `<main
    class="relative flex min-h-screen items-center justify-center overflow-hidden bg-base-100 px-5 py-12 text-base-content before:pointer-events-none before:absolute before:inset-0 before:bg-[radial-gradient(circle,var(--color-base-content)_0.7px,transparent_0.8px)] before:bg-size-[24px_24px] before:opacity-15"
  >
    <div
      class="pointer-events-none absolute inset-x-0 top-0 h-96 bg-[radial-gradient(ellipse_at_top,color-mix(in_srgb,var(--color-primary)_12%,transparent),transparent_70%)]"
    ></div>
    <div class="relative w-full max-w-md">
      <div class="mb-8 flex items-center justify-center gap-3" aria-label="Tienda Vasquez">
        <span
          aria-hidden="true"
          class="flex size-11 items-center justify-center rounded-xl border border-primary/30 bg-primary/10 text-xl font-semibold text-secondary"
          >v.</span
        ><span class="text-sm">tienda <strong>vasquez</strong></span>
      </div>
      <section
        class="rounded-3xl border border-base-content/10 bg-base-200 px-6 py-10 shadow-xl sm:px-10"
      >
        <ng-content />
      </section>
      <footer class="mt-8 text-center text-xs text-base-content/55">
        © 2026 Tienda Vasquez · Hecho para seguir creciendo.
      </footer>
    </div>
  </main>`,
})
export class AuthShell {}

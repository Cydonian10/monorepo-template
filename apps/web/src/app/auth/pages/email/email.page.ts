import { Component, inject, signal } from '@angular/core';
import { email, form, FormField, minLength, required } from '@angular/forms/signals';
import { Input } from '../../../shared/components/input/input';
import { AuthShell } from '../../components/auth-shell/auth-shell';
import { Button } from '../../../shared/components/button/button';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-email-page',
  imports: [FormField, RouterLink, Input, Button, AuthShell],
  template: `<app-auth-shell>
    <h1 id="email-title" class="text-center text-2xl font-semibold tracking-tight">
      {{
        mode === 'forgot'
          ? 'Recuperar contraseña'
          : mode === 'reset'
            ? 'Crea una nueva contraseña'
            : 'Verificar correo'
      }}
    </h1>
    <p class="mt-3 text-center text-sm text-base-content/65">
      {{
        mode === 'forgot'
          ? 'Te enviaremos un enlace para recuperar tu cuenta.'
          : mode === 'reset'
            ? 'Elige una contraseña de al menos 8 caracteres.'
            : 'Confirma tu correo para completar tu cuenta.'
      }}
    </p>
    <form class="mt-10 grid gap-5" novalidate (submit)="submit($event)">
      @if (mode === 'forgot') {
        <app-input
          label="Correo electrónico"
          inputId="reset-email"
          type="email"
          autocomplete="email"
          placeholder="nombre@ejemplo.com"
          [formField]="emailForm.email"
          [submitted]="attempted()"
        />
      }
      @if (mode === 'reset') {
        <app-input
          label="Nueva contraseña"
          inputId="new-password"
          type="password"
          autocomplete="new-password"
          placeholder="Tu nueva contraseña"
          [formField]="emailForm.password"
          [submitted]="attempted()"
        />
      }
      <button
        appButton
        class="h-12 w-full"
        type="submit"
        [disabled]="submitting() || (mode !== 'forgot' && !token)"
      >
        {{
          submitting()
            ? 'Espera un momento…'
            : mode === 'forgot'
              ? 'Enviar enlace'
              : mode === 'reset'
                ? 'Cambiar contraseña'
                : 'Verificar correo'
        }}
      </button>
    </form>
    @if (mode !== 'forgot' && !token) {
      <p class="mt-3 text-center text-sm text-error" role="alert">
        El enlace no contiene un token válido.
      </p>
    }
    @if (message()) {
      <p class="mt-3 text-center text-sm text-success" role="status">{{ message() }}</p>
    }
    @if (error()) {
      <p class="mt-3 text-center text-sm text-error" role="alert">{{ error() }}</p>
    }
    <p class="mt-6 text-center text-sm leading-5 text-base-content/65">
      <a routerLink="/auth/login">Volver al ingreso</a>
    </p>
  </app-auth-shell>`,
})
export class EmailPage {
  private readonly route = inject(ActivatedRoute);
  private readonly auth = inject(AuthService);
  readonly mode = this.route.snapshot.data['mode'] as 'forgot' | 'reset' | 'verify';
  readonly token = this.route.snapshot.queryParamMap.get('token') ?? '';
  readonly message = signal('');
  readonly error = signal('');
  readonly submitting = signal(false);
  readonly attempted = signal(false);
  private readonly model = signal({ email: '', password: '' });
  readonly emailForm = form(this.model, (schema) => {
    required(schema.email, { message: 'Ingresa tu correo electrónico.' });
    email(schema.email, { message: 'Ingresa un correo electrónico válido.' });
    required(schema.password, { message: 'Ingresa una contraseña.' });
    minLength(schema.password, 8, { message: 'Usa al menos 8 caracteres.' });
  });
  submit(event: Event) {
    event.preventDefault();
    this.attempted.set(true);
    if (
      (this.mode === 'forgot' && this.emailForm.email().invalid()) ||
      (this.mode === 'reset' && this.emailForm.password().invalid())
    )
      return;
    if (this.submitting() || (this.mode !== 'forgot' && !this.token)) return;
    this.error.set('');
    this.message.set('');
    this.submitting.set(true);
    const request =
      this.mode === 'forgot'
        ? this.auth.forgot(this.model().email.trim())
        : this.mode === 'reset'
          ? this.auth.reset(this.token, this.model().password)
          : this.auth.verifyEmail(this.token);
    request.pipe(finalize(() => this.submitting.set(false))).subscribe({
      next: () =>
        this.message.set(
          this.mode === 'forgot'
            ? 'Si el correo está registrado recibirás un enlace.'
            : this.mode === 'reset'
              ? 'Contraseña actualizada.'
              : 'Correo verificado.',
        ),
      error: () =>
        this.error.set('No se pudo completar la solicitud. Revisa el enlace e inténtalo de nuevo.'),
    });
  }
}

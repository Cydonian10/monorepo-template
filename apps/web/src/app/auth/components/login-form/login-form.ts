import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { email, form, FormField, required } from '@angular/forms/signals';
import { RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { AuthService } from '../../services/auth.service';
import { AuthShell } from '../auth-shell/auth-shell';
import { Input } from '../../../shared/components/input/input';
import { Button } from '../../../shared/components/button/button';

@Component({
  selector: 'app-login-form',
  imports: [FormField, RouterLink, Input, Button, AuthShell],
  templateUrl: './login-form.html',
})
export class LoginForm {
  readonly auth = inject(AuthService);
  readonly registering = signal(false);
  readonly submitting = signal(false);
  readonly attempted = signal(false);
  readonly error = signal('');
  readonly message = signal('');
  readonly name = signal('');
  private readonly model = signal({ email: '', password: '' });
  readonly loginForm = form(this.model, (schema) => {
    required(schema.email, { message: 'Ingresa tu correo electrónico.' });
    email(schema.email, { message: 'Ingresa un correo electrónico válido.' });
    required(schema.password, { message: 'Ingresa tu contraseña.' });
  });
  toggleMode() {
    this.registering.update((value) => !value);
    this.attempted.set(false);
    this.error.set('');
    this.message.set('');
  }
  submit(event: Event) {
    event.preventDefault();
    this.attempted.set(true);
    if (this.submitting() || this.loginForm().invalid()) return;
    if (this.registering() && (!this.name().trim() || this.model().password.length < 8)) {
      this.error.set('Ingresa tu nombre y una contraseña de al menos 8 caracteres.');
      return;
    }
    this.error.set('');
    this.message.set('');
    this.submitting.set(true);
    const { email: address, password } = this.model();
    const request = this.registering()
      ? this.auth.register(this.name().trim(), address.trim(), password)
      : this.auth.login(address.trim(), password);
    request.pipe(finalize(() => this.submitting.set(false))).subscribe({
      next: () => {
        if (this.registering()) {
          this.registering.set(false);
          this.message.set('Cuenta creada. Revisa tu correo para verificarla e inicia sesión.');
        }
      },
      error: (error: unknown) =>
        this.error.set(
          error instanceof HttpErrorResponse && error.status === 401
            ? 'Correo o contraseña incorrectos.'
            : this.registering()
              ? 'No se pudo crear la cuenta. Revisa los datos o el correo.'
              : 'No se pudo iniciar sesión. Inténtalo de nuevo.',
        ),
    });
  }
  resend() {
    this.error.set('');
    this.message.set('');
    this.auth
      .resendVerification()
      .subscribe({
        next: () => this.message.set('Te enviamos un enlace de verificación.'),
        error: () => this.error.set('No se pudo enviar el enlace. Inténtalo de nuevo.'),
      });
  }
}

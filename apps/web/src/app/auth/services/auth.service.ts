import { HttpClient } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { catchError, of, tap } from 'rxjs';
import { AuthUser } from '../interfaces/auth-user';

const API = 'http://localhost:3000/auth';
@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  readonly user = signal<AuthUser | null>(null);
  readonly loading = signal(true);
  readonly googleStatus = signal<'loading' | 'enabled' | 'disabled' | 'error'>('loading');
  constructor() {
    this.refresh();
    this.checkGoogle();
  }
  checkGoogle() {
    this.googleStatus.set('loading');
    this.http
      .get<{ enabled: boolean }>(`${API}/oidc/google/config`)
      .subscribe({
        next: (result) => this.googleStatus.set(result.enabled ? 'enabled' : 'disabled'),
        error: () => this.googleStatus.set('error'),
      });
  }
  refresh() {
    this.http
      .get<AuthUser>(`${API}/me`, { withCredentials: true })
      .pipe(catchError(() => of(null)))
      .subscribe((user) => {
        this.user.set(user);
        this.loading.set(false);
      });
  }
  login(email: string, password: string) {
    return this.http
      .post<AuthUser>(`${API}/login`, { email, password }, { withCredentials: true })
      .pipe(tap((user) => this.user.set(user)));
  }
  register(name: string, email: string, password: string) {
    return this.http.post<AuthUser>(
      `${API}/register`,
      { name, email, password },
      { withCredentials: true },
    );
  }
  logout() {
    return this.http
      .post(`${API}/logout`, {}, { withCredentials: true })
      .pipe(tap(() => this.user.set(null)));
  }
  forgot(email: string) {
    return this.http.post(`${API}/password/forgot`, { email }, { withCredentials: true });
  }
  reset(token: string, password: string) {
    return this.http.post(`${API}/password/reset`, { token, password }, { withCredentials: true });
  }
  verifyEmail(token: string) {
    return this.http.post(`${API}/email/verify`, { token }, { withCredentials: true });
  }
  resendVerification() {
    return this.http.post(`${API}/email/verification`, {}, { withCredentials: true });
  }
  google() {
    window.location.assign(`${API}/oidc/google/login`);
  }
}

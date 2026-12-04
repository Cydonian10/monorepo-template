import { provideRouter } from '@angular/router';
import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting, HttpTestingController } from '@angular/common/http/testing';
import { LoginForm } from './auth/components/login-form/login-form';

describe('LoginForm', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports:[LoginForm], providers:[provideRouter([]),provideHttpClient(),provideHttpClientTesting()] }).compileComponents();
  });
  it('muestra el ingreso cuando no hay sesión', () => {
    const fixture=TestBed.createComponent(LoginForm);
    const http = TestBed.inject(HttpTestingController);
    http.expectOne('http://localhost:3000/auth/me').flush({}, {status:401,statusText:'Unauthorized'});
    http.expectOne('http://localhost:3000/auth/oidc/google/config').flush({enabled:true});
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Iniciar sesión');
  });
});

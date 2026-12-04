import { describe, expect, it, vi } from 'vitest';
import { BadRequestException, ForbiddenException } from '@nestjs/common';
import type {
  EmailVerificationService,
  PasswordResetService,
} from '@nestjs/authentication';
import type { AuthService } from './auth.service.js';
import { EmailController } from './email.controller.js';

describe('EmailController', () => {
  const verification = { verify: vi.fn(), send: vi.fn() };
  const reset = { request: vi.fn(), reset: vi.fn() };
  const auth = { authenticate: vi.fn() };
  const controller = new EmailController(
    verification as unknown as EmailVerificationService,
    reset as unknown as PasswordResetService,
    auth as unknown as AuthService,
  );
  const request = { headers: { origin: 'http://localhost:4200' }, cookies: {} };
  it('acepta un token de verificación válido y rechaza uno inválido', async () => {
    verification.verify
      .mockResolvedValueOnce({ email: 'ana@example.com' })
      .mockResolvedValueOnce(null);
    await expect(
      controller.verify(request, { token: 'valid' }),
    ).resolves.toEqual({ email: 'ana@example.com', emailVerified: true });
    await expect(
      controller.verify(request, { token: 'bad' }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });
  it('contesta igual al solicitar recuperación y rechaza otro origen', () => {
    expect(
      controller.forgot(request, { email: 'ana@example.com' }).message,
    ).toContain('Si el correo');
    expect(reset.request).toHaveBeenCalledWith('ana@example.com');
    expect(() =>
      controller.forgot(
        { headers: { origin: 'https://otro.test' }, cookies: {} },
        { email: 'ana@example.com' },
      ),
    ).toThrow(ForbiddenException);
  });
  it('rechaza contraseñas cortas antes de consumir el token', async () => {
    await expect(
      controller.reset(request, { token: 'valid', password: 'x' }),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(reset.reset).not.toHaveBeenCalled();
  });
});

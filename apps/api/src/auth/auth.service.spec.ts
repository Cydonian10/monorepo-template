import { describe, expect, it, vi } from 'vitest';
import { PasswordHasher } from '@nestjs/authentication';
import { JwtService } from '@nestjs/jwt';
import { UnauthorizedException } from '@nestjs/common';
import type { DataSource, Repository } from 'typeorm';
import { AuthService } from './auth.service.js';
import type { User } from './entities/user.entity.js';

const secret = 'un-secreto-de-prueba-de-al-menos-32-caracteres';
describe('AuthService con contraseñas y JWT reales', () => {
  it('autentica credenciales correctas y rechaza contraseñas y sesiones inválidas', async () => {
    const hasher = new PasswordHasher({ logN: 10 });
    const user = {
      id: '1',
      email: 'ana@example.com',
      passwordHash: await hasher.hash('clave-segura'),
      isActive: true,
      sessionVersion: 0,
      person: {
        id: '2',
        name: 'Ana',
        lastName: null,
        phone: null,
        document: null,
        birthDate: null,
        residence: null,
      },
    } as User;
    const query = {
      leftJoinAndSelect: vi.fn().mockReturnThis(),
      addSelect: vi.fn().mockReturnThis(),
      where: vi.fn().mockReturnThis(),
      getOne: vi.fn().mockResolvedValue(user),
    };
    const repo = {
      createQueryBuilder: () => query,
      findOneBy: vi.fn().mockResolvedValue(user),
    };
    const jwt = new JwtService({ secret, signOptions: { expiresIn: '1h' } });
    const auth = new AuthService(
      {} as DataSource,
      repo as unknown as Repository<User>,
      hasher,
      jwt,
    );
    const result = await auth.login('ANA@example.com', 'clave-segura');
    expect(result.user.email).toBe('ana@example.com');
    expect(query.where).toHaveBeenCalledWith('user.email = :email', {
      email: 'ana@example.com',
    });
    expect((await auth.authenticate(result.token)).id).toBe('1');
    await expect(
      auth.login('ana@example.com', 'incorrecta'),
    ).rejects.toBeInstanceOf(UnauthorizedException);
    await expect(auth.authenticate('token-invalido')).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
    user.sessionVersion = 1;
    await expect(auth.authenticate(result.token)).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
    user.sessionVersion = 0;
    user.isActive = false;
    await expect(auth.authenticate(result.token)).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
  });
});

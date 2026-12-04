import {
  Injectable,
  UnauthorizedException,
  ConflictException,
} from '@nestjs/common';
import { PasswordHasher } from '@nestjs/authentication';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { randomUUID } from 'node:crypto';
import { User } from './entities/user.entity.js';
import { Person } from '../users/entities/person.entity.js';
import { PublicUser } from './dtos/public-user.dto.js';

@Injectable()
export class AuthService {
  constructor(
    private readonly db: DataSource,
    @InjectRepository(User) private readonly users: Repository<User>,
    private readonly hasher: PasswordHasher,
    private readonly jwt: JwtService,
  ) {}
  async register(data: { name: string; email: string; password: string }) {
    const email = data.email.trim().normalize('NFC').toLowerCase();
    const hash = await this.hasher.hash(data.password);
    try {
      const id = randomUUID();
      await this.db.transaction(async (m) => {
        await m.insert(User, { id, email, passwordHash: hash });
        await m.insert(Person, {
          id: randomUUID(),
          userId: id,
          name: data.name.trim(),
        });
      });
      return PublicUser.toDto(await this.users.findOneByOrFail({ id }));
    } catch (e) {
      if ((e as { code?: string }).code === '23505')
        throw new ConflictException('Correo ya registrado');
      throw e;
    }
  }
  async login(email: string, password: string) {
    const user = await this.users
      .createQueryBuilder('user')
      .leftJoinAndSelect('user.person', 'person')
      .addSelect('user.passwordHash')
      .where('user.email = :email', {
        email: email.trim().normalize('NFC').toLowerCase(),
      })
      .getOne();
    const valid = await this.hasher.verify(password, user?.passwordHash);
    if (!user || !user.isActive || !valid)
      throw new UnauthorizedException('Correo o contraseña incorrectos');
    return this.session(user);
  }
  async session(user: User) {
    return {
      token: await this.jwt.signAsync({
        sub: user.id,
        sv: user.sessionVersion,
      }),
      user: PublicUser.toDto(user),
    };
  }
  async authenticate(token?: string) {
    try {
      const claims = await this.jwt.verifyAsync<{ sub: string; sv: number }>(
        token ?? '',
      );
      const user = await this.users.findOneBy({ id: claims.sub });
      if (!user?.isActive || user.sessionVersion !== claims.sv)
        throw new Error();
      return user;
    } catch {
      throw new UnauthorizedException();
    }
  }
  async byId(id: string) {
    const user = await this.users.findOneBy({ id });
    if (!user?.isActive) throw new UnauthorizedException();
    return user;
  }
}

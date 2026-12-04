import {
  BadRequestException,
  Body,
  ConflictException,
  Controller,
  ForbiddenException,
  HttpCode,
  Post,
  Req,
} from '@nestjs/common';
import {
  EmailVerificationService,
  PasswordResetService,
} from '@nestjs/authentication';
import { z } from 'zod';
import { AuthService } from './auth.service.js';

type Request = {
  headers: { origin?: string };
  cookies: Record<string, string | undefined>;
};
function parse<T>(schema: z.ZodType<T>, data: unknown): T {
  const result = schema.safeParse(data);
  if (!result.success) throw new BadRequestException('Datos inválidos');
  return result.data;
}
@Controller('auth')
export class EmailController {
  constructor(
    private readonly verification: EmailVerificationService,
    private readonly resetService: PasswordResetService,
    private readonly auth: AuthService,
  ) {}
  private origin(req: Request) {
    if (req.headers.origin !== (process.env.APP_URL ?? 'http://localhost:4200'))
      throw new ForbiddenException('Origen inválido');
  }
  @Post('email/verify') @HttpCode(200) async verify(
    @Req() req: Request,
    @Body() body: unknown,
  ) {
    this.origin(req);
    const data = parse(z.object({ token: z.string().min(1).max(256) }), body);
    const result = await this.verification.verify(data.token);
    if (!result)
      throw new BadRequestException('El enlace es inválido o ha caducado');
    return { email: result.email, emailVerified: true };
  }
  @Post('email/verification') @HttpCode(202) async resend(@Req() req: Request) {
    this.origin(req);
    const user = await this.auth.authenticate(req.cookies.session);
    if (user.emailVerified)
      throw new ConflictException('El correo ya está verificado');
    await this.verification.send(user);
    return { message: 'Se ha enviado un enlace de verificación' };
  }
  @Post('password/forgot') @HttpCode(202) forgot(
    @Req() req: Request,
    @Body() body: unknown,
  ) {
    this.origin(req);
    const data = parse(z.object({ email: z.email().max(254) }), body);
    this.resetService.request(data.email.trim().toLowerCase());
    return {
      message:
        'Si el correo está registrado, recibirás un enlace de recuperación.',
    };
  }
  @Post('password/reset') @HttpCode(200) async reset(
    @Req() req: Request,
    @Body() body: unknown,
  ) {
    this.origin(req);
    const data = parse(
      z.object({
        token: z.string().min(1).max(256),
        password: z.string().min(8).max(128),
      }),
      body,
    );
    const result = await this.resetService.reset(data.token, data.password);
    if (!result)
      throw new BadRequestException('El enlace es inválido o ha caducado');
    return { message: 'Contraseña actualizada' };
  }
}

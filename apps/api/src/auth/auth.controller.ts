import { EmailVerificationService } from '@nestjs/authentication';
import { Logger } from '@nestjs/common';
import {
  Body,
  Controller,
  Get,
  Post,
  Req,
  Res,
  Query,
  UnauthorizedException,
  ForbiddenException,
  BadRequestException,
  HttpCode,
} from '@nestjs/common';
type FastifyRequest = {
  headers: { origin?: string };
  cookies: Record<string, string | undefined>;
};
type FastifyReply = {
  setCookie(name: string, value: string, options: object): FastifyReply;
  clearCookie(name: string, options: object): FastifyReply;
  header(name: string, value: string): FastifyReply;
  status(code: number): FastifyReply;
  redirect(url: string): void;
};
import { createHash, randomBytes } from 'node:crypto';
import { z } from 'zod';
import { AuthService } from './auth.service.js';
import { GoogleOidcClient } from './providers/google-oidc.client.js';
import { GoogleAccountResolver } from './providers/google-account.resolver.js';
import { OidcFlowStore } from './services/oidc-flow.store.js';
import { PublicUser } from './dtos/public-user.dto.js';

const digest = (value: string) =>
  createHash('sha256').update(value).digest('hex');
const login = z.object({
  email: z.email().max(254),
  password: z.string().min(1).max(128),
});
const register = login.extend({
  name: z.string().trim().min(1).max(120),
  password: z.string().min(8).max(128),
});
const parse = <T>(schema: z.ZodType<T>, value: unknown): T => {
  const result = schema.safeParse(value);
  if (!result.success) throw new BadRequestException('Datos inválidos');
  return result.data;
};
@Controller(['auth', 'api/v1/auth'])
export class AuthController {
  constructor(
    private readonly auth: AuthService,
    private readonly google: GoogleOidcClient,
    private readonly accounts: GoogleAccountResolver,
    private readonly flows: OidcFlowStore,
    private readonly verification: EmailVerificationService,
  ) {}
  private get options() {
    return {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax' as const,
      path: '/',
    };
  }
  private checkOrigin(req: FastifyRequest) {
    if (req.headers.origin !== (process.env.APP_URL ?? 'http://localhost:4200'))
      throw new ForbiddenException('Origen inválido');
  }
  private cookie(reply: FastifyReply, token: string) {
    reply.setCookie('session', token, { ...this.options, maxAge: 3600 });
  }
  @Post('register') async register(
    @Req() req: FastifyRequest,
    @Body() data: unknown,
  ) {
    this.checkOrigin(req);
    const user = await this.auth.register(parse(register, data));
    try {
      await this.verification.send(user);
    } catch (error) {
      new Logger(AuthController.name).error(
        'No se pudo enviar la verificación',
        error instanceof Error ? error.message : undefined,
      );
    }
    return user;
  }
  @Post('login') @HttpCode(200) async login(
    @Req() req: FastifyRequest,
    @Res({ passthrough: true }) res: FastifyReply,
    @Body() body: unknown,
  ) {
    this.checkOrigin(req);
    const data = parse(login, body);
    const result = await this.auth.login(data.email, data.password);
    this.cookie(res, result.token);
    return result.user;
  }
  @Get('me') async me(@Req() req: FastifyRequest) {
    return PublicUser.toDto(await this.auth.authenticate(req.cookies.session));
  }
  @Post('logout') @HttpCode(200) logout(
    @Req() req: FastifyRequest,
    @Res({ passthrough: true }) res: FastifyReply,
  ) {
    this.checkOrigin(req);
    res.clearCookie('session', this.options);
    return { ok: true };
  }
  @Get('oidc/google/config') config() {
    return {
      enabled:
        !!process.env.GOOGLE_CLIENT_ID && !!process.env.GOOGLE_CLIENT_SECRET,
    };
  }
  @Get('oidc/google/login') async start(@Res() res: FastifyReply) {
    const binding = randomBytes(32).toString('base64url');
    const state = digest(binding);
    const started = await this.google.start(state);
    await this.flows.put(
      state,
      'login',
      { browserHash: state, verifier: started.verifier, nonce: started.nonce },
      600000,
    );
    res.setCookie('google_login', binding, { ...this.options, maxAge: 600 });
    return res
      .header('Cache-Control', 'no-store')
      .status(302)
      .redirect(started.url);
  }
  @Get('oidc/google/callback') async callback(
    @Query() query: unknown,
    @Req() req: FastifyRequest,
    @Res() res: FastifyReply,
  ) {
    const data = parse(
      z.object({
        code: z.string().min(1),
        state: z.string().min(1),
        iss: z.string().optional(),
      }),
      query,
    );
    const binding = req.cookies.google_login;
    if (!binding || digest(binding) !== data.state)
      throw new UnauthorizedException();
    const flow = await this.flows.take(data.state, 'login', digest(binding));
    const profile = await this.google.finish(data, flow.verifier, flow.nonce);
    const id = await this.accounts.resolve(profile);
    const user = await this.auth.byId(id);
    const session = await this.auth.session(user);
    this.cookie(res, session.token);
    res.clearCookie('google_login', this.options);
    return res
      .header('Cache-Control', 'no-store')
      .header('Referrer-Policy', 'no-referrer')
      .status(302)
      .redirect(process.env.APP_URL ?? 'http://localhost:4200');
  }
}

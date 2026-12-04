import { Module } from '@nestjs/common';
import { databaseOptions } from './database/database.options.js';
import { ConfigModule } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { JwtModule } from '@nestjs/jwt';
import { AuthenticationModule } from '@nestjs/authentication';
import { User } from './auth/entities/user.entity.js';
import { Person } from './users/entities/person.entity.js';
import { ExternalIdentity } from './auth/entities/external-identity.entity.js';
import { OidcFlow } from './auth/entities/oidc-flow.entity.js';
import { GoogleOidcClient } from './auth/providers/google-oidc.client.js';
import { GoogleAccountResolver } from './auth/providers/google-account.resolver.js';
import { OidcFlowStore } from './auth/services/oidc-flow.store.js';
import { MailConfigModule } from './config/mail-config.module.js';
import { RestaurantEmailVerificationHandler } from './auth/providers/email-verification.handler.js';
import { RestaurantPasswordResetHandler } from './auth/providers/password-reset.handler.js';
import { EmailController } from './auth/email.controller.js';
import { AuthController } from './auth/auth.controller.js';
import { RolesGuard } from './auth/guards/roles.guard.js';
import { AuthService } from './auth/auth.service.js';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';

@Module({
 imports: [ConfigModule.forRoot({isGlobal:true}), TypeOrmModule.forRoot(databaseOptions()), TypeOrmModule.forFeature([User]), JwtModule.register({global:true, secret:process.env.JWT_SECRET, signOptions:{expiresIn:'1h'}}), MailConfigModule, AuthenticationModule.forRoot({globalGuard:false,accessToken:{key:process.env.JWT_SECRET ?? '',ttl:'1h'},refreshToken:false,emailVerification:{url:`${process.env.APP_URL ?? 'http://localhost:4200'}/verify-email`},passwordReset:{url:`${process.env.APP_URL ?? 'http://localhost:4200'}/reset-password`}})],
 controllers:[AppController,AuthController,EmailController], providers:[AppService,AuthService,RolesGuard,RestaurantEmailVerificationHandler,RestaurantPasswordResetHandler,GoogleOidcClient,GoogleAccountResolver,OidcFlowStore],
})
export class AppModule {}

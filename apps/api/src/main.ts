import { NestFactory } from '@nestjs/core';
import { FastifyAdapter, type NestFastifyApplication } from '@nestjs/platform-fastify';
import cookie from '@fastify/cookie';
import { AppModule } from './app.module.js';

async function bootstrap() {
 if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) throw new Error('JWT_SECRET debe tener al menos 32 caracteres');
 const app=await NestFactory.create<NestFastifyApplication>(AppModule,new FastifyAdapter());
 await app.register(cookie);
 app.enableCors({origin:process.env.APP_URL ?? 'http://localhost:4200',credentials:true});
 await app.listen(process.env.PORT ?? 3000,'0.0.0.0');
}
await bootstrap();

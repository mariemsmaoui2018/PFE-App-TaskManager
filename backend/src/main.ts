import { config } from 'dotenv';
import { existsSync, readFileSync } from 'fs';
const envPath = 'C:\\Users\\ms\\backend\\.env';
if (existsSync(envPath)) {
  const envContent = readFileSync(envPath, 'utf8').trim();
  console.log('Does .env exist?', true);
  console.log('Env file content:', envContent);
  const result = config({ path: envPath });
  console.log('dotenv config result:', result);
} else {
  console.log('Error: .env file not found');
}
console.log('MONGODB_URI:', process.env.MONGODB_URI);

import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  app.enableCors({
    origin: 'http://localhost:3001',
    methods: 'GET,HEAD,POST,PUT,PATCH,DELETE',
    credentials: true,
    allowedHeaders: 'Content-Type, Authorization',
  });
  await app.listen(3000);
}
bootstrap();
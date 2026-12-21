import { NestFactory } from '@nestjs/core';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import { AppModule } from './app.module.js';
import { ValidationPipe } from '@nestjs/common';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  app.enableCors();
  app.setGlobalPrefix('api/v1');
  app.useGlobalPipes(
  new ValidationPipe({
    whitelist: true,
    forbidNonWhitelisted: true,
    transform: true,
  }),
);

  const config = new DocumentBuilder()
    .setTitle('SpendPilot AI API')
    .setDescription(
      'REST API for personal finance, monthly budgets, LLM expense tracking, and WhatsApp bill/card due alerts',
    )
    .setVersion('1.0')
    .addTag('transactions')
    .addTag('budgets')
    .addTag('bills')
    .addTag('whatsapp')
    .build();

  const documentFactory = () => SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('docs', app, documentFactory);

  const port = process.env.PORT ?? 3000;
  await app.listen(port);
  console.log(`SpendPilot AI API: http://localhost:${port}/api/v1`);
  console.log(`Swagger UI: http://localhost:${port}/docs`);
}
bootstrap();
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { NestExpressApplication } from '@nestjs/platform-express';
import helmet from 'helmet';

import { ValidationPipe } from '@nestjs/common';
import { Logger } from '@nestjs/common';
// @ts-ignore - Using require for better compatibility with cookie-parser
const cookieParser = require('cookie-parser');
import { ConfigService } from '@nestjs/config';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  const configService = app.get(ConfigService);
  app.use(helmet());
  app.use((req: any, res: any, next: any) => {
    // Skip API key validation for Swagger documentation routes
    if (
      req.path.startsWith('/api/docs') ||
      req.path.includes('swagger') ||
      req.path.includes('api-docs')
    ) {
      return next();
    }

    const apiKey = req.headers['x-api-key'];
    const expectedKey = configService.get('API_KEY');
    console.log('Header:', apiKey, 'Expected:', expectedKey);
    if (apiKey !== expectedKey) {
      return res.status(401).send('Unauthorized');
    }
    next();
  });

  app.useGlobalPipes(new ValidationPipe());
  app.setGlobalPrefix('api');
  app.useGlobalPipes(new ValidationPipe());
  app.setViewEngine('hbs');
  app.enableCors({
    origin: true, // Allow all origins with credentials
    methods: 'GET,HEAD,PUT,PATCH,POST,DELETE',
    preflightContinue: false,
    optionsSuccessStatus: 204,
    credentials: true,
    allowedHeaders: ['Content-Type', 'Authorization', 'x-api-key'],
  });
  // app.useStaticAssets(join(__dirname, '..', 'uploads'), {
  //   prefix: '/uploads/',
  // });
  app.use(cookieParser()); // Using cookie-parser middleware
  app.useGlobalPipes(
    new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true }),
  );

  // Swagger Configuration
  const config = new DocumentBuilder()
    .setTitle('Esheva API')
    .setDescription(
      `The Esheva API documentation - A marketplace platform for buying and selling products
      
## Authentication Methods

### 1. Traditional Authentication
- **Sign up**: Create account with phone number and password
- **Sign in**: Login with phone number and password
- **JWT Tokens**: Access and refresh tokens stored in HTTP-only cookies

### 2. OAuth Authentication (Social Login)
Supports authentication via:
- **Google**: Sign in with Google account
- **Microsoft**: Sign in with Microsoft/Azure AD account  
- **Apple**: Sign in with Apple ID

#### OAuth Flow:
1. User clicks OAuth login button in frontend
2. Frontend redirects to: \`/api/auth/{provider}\` (google/microsoft/apple)
3. User authenticates with OAuth provider
4. Provider redirects to callback URL
5. Backend creates/links user account and sets JWT tokens
6. User is redirected to frontend success page

#### OAuth Features:
- Auto-creates user account if email doesn't exist
- Links OAuth account to existing user if email matches
- No password required for OAuth users
- OAuth users are auto-approved

### API Key
All endpoints (except Swagger docs) require an API key in the \`x-api-key\` header.
      `,
    )
    .setVersion('1.0')
    .addTag('auth', 'Authentication endpoints - Traditional and OAuth (Google, Microsoft, Apple)')
    .addTag('users', 'User management endpoints')
    .addTag('posts', 'Product/Post management endpoints')
    .addBearerAuth(
      {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
        name: 'JWT',
        description: 'Enter JWT token',
        in: 'header',
      },
      'JWT-auth',
    )
    .addCookieAuth('jwt', {
      type: 'apiKey',
      in: 'cookie',
      name: 'jwt',
      description: 'JWT token in cookie',
    })
    .addApiKey(
      {
        type: 'apiKey',
        name: 'x-api-key',
        in: 'header',
        description: 'API Key for request authentication',
      },
      'api-key',
    )
    .build();

  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('api/docs', app, document, {
    swaggerOptions: {
      persistAuthorization: true,
    },
  });

  const logger = new Logger('Main');

  await app.listen(8090);

  logger.log(`Application is running on: ${await app.getUrl()}`);
}

bootstrap();

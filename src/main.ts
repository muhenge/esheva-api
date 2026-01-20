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
      
## 🚀 Quick Start Registration

### Individual Account (4 fields)
Perfect for personal sellers:
- firstName, lastName, phoneNumber, password

### Shop Account (3 fields only!)
Perfect for businesses:
- shopName, shopPhone, password

## Authentication Methods

### 1. Traditional Registration & Login
- **Individual**: Create personal seller account with name and phone
- **Shop**: Create business account with shop name and phone (simplified!)
- **Login**: Use phone number and password
- **JWT Tokens**: Secure access via HTTP-only cookies

### 2. OAuth Authentication (Social Login)
Supports one-click authentication via:
- **Google**: Sign in with Google account
- **Microsoft**: Sign in with Microsoft/Azure AD account  
- **Apple**: Sign in with Apple ID

#### OAuth Features:
- Auto-creates user account if email doesn't exist
- Links OAuth account to existing user if email matches
- No password required for OAuth users
- OAuth users are auto-approved

### API Security
All endpoints require an API key in the \`x-api-key\` header (except Swagger docs).

### Mobile App Ready
Optimized for mobile applications with minimal required fields and simple JSON structure.
      `,
    )
    .setVersion('1.0')
    .addTag('auth', 'Authentication - Registration (Individual/Shop), Login, OAuth (Google/Microsoft/Apple)')
    .addTag('users', 'User management and profiles')
    .addTag('posts', 'Product/Post management for marketplace')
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
      description: 'JWT token in cookie (automatically set after login)',
    })
    .addApiKey(
      {
        type: 'apiKey',
        name: 'x-api-key',
        in: 'header',
        description: 'API Key for request authentication (required for all endpoints)',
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

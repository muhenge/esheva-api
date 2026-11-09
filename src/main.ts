import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { NestExpressApplication } from '@nestjs/platform-express';
import helmet from 'helmet';

import { ValidationPipe, Logger } from '@nestjs/common';
// @ts-ignore - Using require for better compatibility with cookie-parser
const cookieParser = require('cookie-parser');
import { ConfigService } from '@nestjs/config';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import type { INestApplication } from '@nestjs/common';
import type { Request, Response } from 'express';
import { join } from 'path';
import { configureCloudinary } from './config/storage.config';

async function bootstrap() {
  const logger = new Logger('Main');
  const app = await NestFactory.create<NestExpressApplication>(AppModule, {
    bodyParser: true,
  });
  const configService = app.get(ConfigService);

  // Configure storage (Cloudinary or local based on env)
  configureCloudinary();

  // Serve static files from uploads directory (for local storage mode)
  app.useStaticAssets(join(process.cwd(), 'uploads'), {
    prefix: '/uploads/',
  });

  // Request logging middleware
  app.use((req: Request, res: Response, next: () => void) => {
    const start = Date.now();
    (req as any)._startTime = start; // Track start time for error handlers

    // Set timeouts - 30 seconds for uploads (should be enough)
    req.setTimeout(30000);
    res.setTimeout(30000);

    req.on('timeout', () => {
      logger.warn(`⏰ Request timeout after ${Date.now() - start}ms for ${req.method} ${req.path}`);
    });

    res.on('finish', () => {
      const duration = Date.now() - start;
      logger.log(`${req.method} ${req.path} - ${res.statusCode} (${duration}ms)`);
    });

    next();
  });

  // Multer error handler middleware (must be before other middleware)
  app.use((err: any, req: Request, res: Response, next: (err?: any) => void) => {
    if (!err) {
      return next();
    }
    const startTime = (req as any)._startTime || Date.now();
    const duration = Date.now() - startTime;

    if (err.code === 'LIMIT_FILE_SIZE') {
      logger.error(`❌ File size limit exceeded after ${duration}ms: ${err.message}`);
      return res.status(400).json({
        statusCode: 400,
        message: 'File size too large. Maximum size is 10MB per file.',
        error: 'Bad Request',
      });
    }
    if (err.message && err.message.includes('image')) {
      logger.error(`❌ File type error after ${duration}ms: ${err.message}`);
      return res.status(400).json({
        statusCode: 400,
        message: err.message,
        error: 'Bad Request',
      });
    }
    if (err.code === 'LIMIT_UNEXPECTED_FILE') {
      logger.error(`❌ Unexpected file after ${duration}ms: ${err.message}`);
      return res.status(400).json({
        statusCode: 400,
        message: 'Too many files uploaded. Maximum is 10 files.',
        error: 'Bad Request',
      });
    }
    if (err.code === 'LIMIT_FILE_COUNT') {
      logger.error(`❌ File count limit exceeded after ${duration}ms: ${err.message}`);
      return res.status(400).json({
        statusCode: 400,
        message: 'Too many files. Maximum is 10 files.',
        error: 'Bad Request',
      });
    }
    // Log multer errors but don't handle them here
    if (err.name === 'MulterError') {
      logger.error(`❌ Multer error after ${duration}ms: ${err.code} - ${err.message}`);
      return res.status(400).json({
        statusCode: 400,
        message: `Upload error: ${err.message}`,
        error: 'Bad Request',
      });
    }
    next(err);
  });

  const isProduction = process.env.NODE_ENV === 'production';
  const isSwaggerEnabled =
    !isProduction || configService.get('ENABLE_SWAGGER') === 'true';

  app.use(helmet());
  app.use((req: any, res: any, next: any) => {
    // Redirect root URL in browser to Swagger documentation when Swagger is enabled
    if (
      isSwaggerEnabled &&
      (req.method === 'GET' || req.method === 'HEAD') &&
      req.path === '/'
    ) {
      return res.redirect('/api/docs');
    }

    // Skip API key validation for browser static/diagnostic routes and Swagger documentation when enabled
    if (
      req.path === '/favicon.ico' ||
      req.path.startsWith('/uploads/') ||
      (isSwaggerEnabled &&
        (req.path.startsWith('/api/docs') ||
          req.path === '/api/posts/test-cloudinary' ||
          req.path.includes('swagger') ||
          req.path.includes('api-docs')))
    ) {
      return next();
    }

    const rawHeaderKey = req.headers['x-api-key'];
    const apiKey = (
      Array.isArray(rawHeaderKey)
        ? rawHeaderKey[0]
        : typeof rawHeaderKey === 'string'
          ? rawHeaderKey.split(',')[0]
          : ''
    )
      ?.trim()
      .replace(/^["']|["']$/g, '');
    const expectedKey = String(configService.get('API_KEY') ?? '')
      .trim()
      .replace(/^["']|["']$/g, '');

    if (!expectedKey || apiKey !== expectedKey) {
      const mask = (val: string) =>
        val.length > 10
          ? `${val.slice(0, 6)}...${val.slice(-4)} (len=${val.length})`
          : `(len=${val.length})`;
      const mismatchDetail = apiKey
        ? `x-api-key mismatch [received=${mask(apiKey)} vs expected=${mask(expectedKey)}]`
        : 'missing x-api-key header';
      logger.warn(`Unauthorized ${req.method} ${req.path}: ${mismatchDetail}`);
      return res.status(401).send('Unauthorized');
    }
    next();
  });

  app.setGlobalPrefix('api');
  app.setViewEngine('hbs');

  // CORS configured for Flutter mobile app and trusted web frontends
  const frontendUrl = configService.get<string>('FRONTEND_URL');
  const allowedWebOrigins = frontendUrl
    ? frontendUrl.split(',').map((url) => url.trim())
    : [];

  app.enableCors({
    origin: (origin, callback) => {
      // Native mobile apps (iOS/Android), curl, and server-to-server calls don't send Origin header
      if (!origin) return callback(null, true);
      // In development, allow all origins
      if (!isProduction) return callback(null, true);
      // In production, allow trusted web frontend origins
      if (allowedWebOrigins.includes(origin)) {
        return callback(null, true);
      }
      return callback(new Error('Blocked by CORS'));
    },
    methods: 'GET,HEAD,PUT,PATCH,POST,DELETE',
    preflightContinue: false,
    optionsSuccessStatus: 204,
    credentials: true,
    allowedHeaders: ['Content-Type', 'Authorization', 'x-api-key'],
  });

  app.use(cookieParser()); // Using cookie-parser middleware
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: false, // Don't reject unknown properties - let the DTO handle validation
      transform: true,
      transformOptions: {
        enableImplicitConversion: true,
      },
    }),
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

    if (isSwaggerEnabled) {
      const document = SwaggerModule.createDocument(app, config);
      SwaggerModule.setup('api/docs', app, document, {
        swaggerOptions: {
          persistAuthorization: true,
        },
      });
    }

    app.enableShutdownHooks();

    const port = configService.get<number>('PORT') || 8090;
    const server = await app.listen(port, '0.0.0.0');

  // Set server-level timeouts
  server.timeout = 180000; // 3 minutes
  server.headersTimeout = 180000; // 3 minutes

  // Ensure watch-mode restarts close active keep-alive sockets immediately to avoid EADDRINUSE
  const shutdown = () => {
    server.closeAllConnections?.();
    server.close();
  };
  process.once('SIGTERM', shutdown);
  process.once('SIGINT', shutdown);

  logger.log(`Application API is running on: http://localhost:${port}/api`);
  if (isSwaggerEnabled) {
    logger.log(`Swagger documentation is available at: http://localhost:${port}/api/docs`);
  }
}

bootstrap();

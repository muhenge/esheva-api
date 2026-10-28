import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import * as request from 'supertest';
import { AppModule } from './../src/app.module';
import { ConfigService } from '@nestjs/config';
import * as cookieParser from 'cookie-parser';

describe('Security & Production Guards (e2e)', () => {
  let app: INestApplication;
  let configService: ConfigService;
  const validApiKey = 'test_api_key';

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    configService = app.get(ConfigService);

    // Apply the exact security pipeline from main.ts
    const isProduction = process.env.NODE_ENV === 'production';
    const isSwaggerEnabled =
      !isProduction || configService.get('ENABLE_SWAGGER') === 'true';

    app.use((req: any, res: any, next: any) => {
      if (
        isSwaggerEnabled &&
        (req.path.startsWith('/api/docs') ||
          req.path.includes('swagger') ||
          req.path.includes('api-docs'))
      ) {
        return next();
      }

      const apiKey = req.headers['x-api-key'];
      const expectedKey = configService.get('API_KEY') || validApiKey;

      if (!expectedKey || apiKey !== expectedKey) {
        return res.status(401).send('Unauthorized');
      }
      next();
    });

    app.setGlobalPrefix('api');

    const frontendUrl = configService.get<string>('FRONTEND_URL');
    const allowedWebOrigins = frontendUrl
      ? frontendUrl.split(',').map((url) => url.trim())
      : ['https://esheva.rw'];

    app.enableCors({
      origin: (origin, callback) => {
        // Native mobile apps (iOS/Android) send no Origin header
        if (!origin) return callback(null, true);
        if (allowedWebOrigins.includes(origin)) {
          return callback(null, true);
        }
        return callback(new Error('Blocked by CORS'));
      },
      credentials: true,
    });

    app.use(cookieParser());
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        transform: true,
      }),
    );

    await app.init();
  });

  afterAll(async () => {
    if (app) {
      await app.close();
    }
  });

  describe('API Key Authentication', () => {
    it('should reject requests without x-api-key with 401 Unauthorized', async () => {
      await request(app.getHttpServer())
        .get('/api')
        .expect(401);
    });

    it('should reject requests with invalid x-api-key with 401 Unauthorized', async () => {
      await request(app.getHttpServer())
        .get('/api')
        .set('x-api-key', 'wrong_fake_key')
        .expect(401);
    });

    it('should allow requests with valid x-api-key', async () => {
      const response = await request(app.getHttpServer())
        .get('/api')
        .set('x-api-key', validApiKey);

      expect(response.status).toBe(200);
      expect(response.text).toBe('Hello World!');
    });
  });

  describe('Protected JWT Routes', () => {
    it('should reject unauthenticated access to /api/auth/profile with 401', async () => {
      await request(app.getHttpServer())
        .get('/api/auth/profile')
        .set('x-api-key', validApiKey)
        .expect(401);
    });
  });

  describe('CORS Isolation (Flutter Mobile vs Browsers)', () => {
    it('should allow Flutter mobile apps (no Origin header)', async () => {
      await request(app.getHttpServer())
        .get('/api')
        .set('x-api-key', validApiKey)
        .expect(200);
    });

    it('should allow trusted frontend web origin', async () => {
      const res = await request(app.getHttpServer())
        .get('/api')
        .set('x-api-key', validApiKey)
        .set('Origin', 'https://esheva.rw');

      expect(res.headers['access-control-allow-origin']).toBe('https://esheva.rw');
    });

    it('should block untrusted third-party browser origin', async () => {
      await request(app.getHttpServer())
        .get('/api')
        .set('x-api-key', validApiKey)
        .set('Origin', 'https://malicious-phishing-site.com')
        .expect(500); // Express CORS middleware triggers error on disallowed origin
    });
  });
});

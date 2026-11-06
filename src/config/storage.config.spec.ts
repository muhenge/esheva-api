import {
  BadGatewayException,
  BadRequestException,
  InternalServerErrorException,
} from '@nestjs/common';
import { PassThrough } from 'stream';
import { v2 as cloudinary } from 'cloudinary';
import {
  imageFileFilter,
  ALLOWED_IMAGE_FORMATS,
  MAX_FILE_SIZE,
  MAX_FILES_COUNT,
  getImageUrl,
  cleanEnvValue,
  resolveCloudinaryCredentials,
  normalizeCloudinaryUploadError,
  CloudinaryMulterStorage,
} from './storage.config';

describe('StorageConfig', () => {
  const originalEnv = process.env;

  beforeEach(() => {
    process.env = { ...originalEnv };
    jest.restoreAllMocks();
  });

  afterAll(() => {
    process.env = originalEnv;
  });

  describe('Constants', () => {
    it('should include heic and heif in allowed formats', () => {
      expect(ALLOWED_IMAGE_FORMATS).toContain('heic');
      expect(ALLOWED_IMAGE_FORMATS).toContain('heif');
      expect(ALLOWED_IMAGE_FORMATS).toContain('webp');
      expect(ALLOWED_IMAGE_FORMATS).toContain('jpg');
      expect(ALLOWED_IMAGE_FORMATS).toContain('png');
    });

    it('should set appropriate file size and count limits', () => {
      expect(MAX_FILE_SIZE).toBe(10 * 1024 * 1024);
      expect(MAX_FILES_COUNT).toBe(10);
    });
  });

  describe('cleanEnvValue & resolveCloudinaryCredentials', () => {
    it('should strip surrounding quotes and whitespace from env values', () => {
      expect(cleanEnvValue('  "esheva_cloud"  ')).toBe('esheva_cloud');
      expect(cleanEnvValue(" '123456' ")).toBe('123456');
    });

    it('should resolve valid sanitized credentials and normalize uppercase cloud_name', () => {
      const creds = resolveCloudinaryCredentials({
        USE_CLOUDINARY: ' "true" ',
        CLOUDINARY_CLOUD_NAME: ' "Esheva-Prod" ',
        CLOUDINARY_API_KEY: '"123456789"',
        CLOUDINARY_API_SECRET: "'super_secret'",
      });

      expect(creds.enabled).toBe(true);
      expect(creds.valid).toBe(true);
      expect(creds.cloudName).toBe('esheva-prod');
      expect(creds.apiKey).toBe('123456789');
      expect(creds.apiSecret).toBe('super_secret');
      expect(creds.warnings.length).toBeGreaterThan(0);
    });

    it('should auto-extract cloud_name if a full cloudinary:// URI is pasted into CLOUDINARY_CLOUD_NAME', () => {
      const creds = resolveCloudinaryCredentials({
        USE_CLOUDINARY: 'true',
        CLOUDINARY_CLOUD_NAME: 'cloudinary://999888:sec_xyz@my-coolify-cloud',
      });

      expect(creds.enabled).toBe(true);
      expect(creds.valid).toBe(true);
      expect(creds.cloudName).toBe('my-coolify-cloud');
      expect(creds.apiKey).toBe('999888');
      expect(creds.apiSecret).toBe('sec_xyz');
    });

    it('should support CLOUDINARY_URL fallback when individual variables are omitted', () => {
      const creds = resolveCloudinaryCredentials({
        USE_CLOUDINARY: 'true',
        CLOUDINARY_URL: 'cloudinary://111222:secret_abc@fallback-cloud',
      });

      expect(creds.valid).toBe(true);
      expect(creds.cloudName).toBe('fallback-cloud');
      expect(creds.apiKey).toBe('111222');
      expect(creds.apiSecret).toBe('secret_abc');
    });

    it('should mark placeholder or malformed cloud_name values as invalid', () => {
      const placeholder = resolveCloudinaryCredentials({
        USE_CLOUDINARY: 'true',
        CLOUDINARY_CLOUD_NAME: 'your_cloudinary_cloud_name',
        CLOUDINARY_API_KEY: '123',
        CLOUDINARY_API_SECRET: '456',
      });
      expect(placeholder.valid).toBe(false);
      expect(placeholder.invalidReason).toContain('CLOUDINARY_CLOUD_NAME');

      const badChars = resolveCloudinaryCredentials({
        USE_CLOUDINARY: 'true',
        CLOUDINARY_CLOUD_NAME: 'my cloud with spaces',
        CLOUDINARY_API_KEY: '123',
        CLOUDINARY_API_SECRET: '456',
      });
      expect(badChars.valid).toBe(false);
      expect(badChars.invalidReason).toContain('invalid characters');
    });
  });

  describe('normalizeCloudinaryUploadError', () => {
    it('should convert raw Cloudinary 403 plain object into BadGatewayException with actionable message', () => {
      const rawCloudinary403 = {
        message: 'Server returned unexpected status code - 403',
        http_code: 403,
        name: 'UnexpectedResponse',
      };

      const exception = normalizeCloudinaryUploadError(
        rawCloudinary403,
        'esheva-prod',
        'dress.jpg',
      );

      expect(exception).toBeInstanceOf(BadGatewayException);
      expect(exception.getStatus()).toBe(502);
      expect(exception.message).toContain('Cloudinary HTTP 403');
      expect(exception.message).toContain('esheva-prod');
    });

    it('should convert HTTP 400 Cloudinary errors into BadRequestException', () => {
      const rawCloudinary400 = {
        message: 'Invalid image file',
        http_code: 400,
      };

      const exception = normalizeCloudinaryUploadError(rawCloudinary400, 'esheva-prod');
      expect(exception).toBeInstanceOf(BadRequestException);
      expect(exception.getStatus()).toBe(400);
    });
  });

  describe('CloudinaryMulterStorage', () => {
    it('should stream uploaded file to Cloudinary and return secure_url metadata', (done) => {
      process.env.USE_CLOUDINARY = 'true';
      process.env.CLOUDINARY_CLOUD_NAME = 'esheva-prod';
      process.env.CLOUDINARY_API_KEY = '123456';
      process.env.CLOUDINARY_API_SECRET = 'secret';

      jest
        .spyOn(cloudinary.uploader, 'upload_stream')
        .mockImplementation(((...args: any[]) => {
          const cb = args[args.length - 1];
          const writable = new PassThrough();
          writable.on('finish', () => {
            cb(null, {
              secure_url: 'https://res.cloudinary.com/esheva-prod/image/upload/v1/dress.webp',
              bytes: 2048,
              public_id: 'esheva-products/dress',
            });
          });
          return writable as any;
        }) as any);

      const engine = new CloudinaryMulterStorage();
      const inputStream = new PassThrough();
      const mockFile = {
        originalname: 'dress.jpg',
        mimetype: 'image/jpeg',
        stream: inputStream,
      } as unknown as Express.Multer.File;

      engine._handleFile({} as any, mockFile, (err, info) => {
        expect(err).toBeUndefined();
        expect(info).toEqual({
          path: 'https://res.cloudinary.com/esheva-prod/image/upload/v1/dress.webp',
          size: 2048,
          filename: 'esheva-products/dress',
        });
        done();
      });

      inputStream.end(Buffer.from('fake-image-bytes'));
    });

    it('should pass BadGatewayException to Multer callback when Cloudinary responds with 403', (done) => {
      process.env.USE_CLOUDINARY = 'true';
      process.env.CLOUDINARY_CLOUD_NAME = 'esheva-prod';
      process.env.CLOUDINARY_API_KEY = '123456';
      process.env.CLOUDINARY_API_SECRET = 'secret';

      jest
        .spyOn(cloudinary.uploader, 'upload_stream')
        .mockImplementation(((...args: any[]) => {
          const cb = args[args.length - 1];
          const writable = new PassThrough();
          writable.on('finish', () => {
            cb({
              message: 'Server returned unexpected status code - 403',
              http_code: 403,
              name: 'UnexpectedResponse',
            });
          });
          return writable as any;
        }) as any);

      const engine = new CloudinaryMulterStorage();
      const inputStream = new PassThrough();
      const mockFile = {
        originalname: 'dress.jpg',
        mimetype: 'image/jpeg',
        stream: inputStream,
      } as unknown as Express.Multer.File;

      engine._handleFile({} as any, mockFile, (err) => {
        expect(err).toBeInstanceOf(BadGatewayException);
        expect(err.message).toContain('Cloudinary HTTP 403');
        done();
      });

      inputStream.end(Buffer.from('fake-image-bytes'));
    });

    it('should fail fast with InternalServerErrorException if USE_CLOUDINARY=true with missing credentials', (done) => {
      process.env.USE_CLOUDINARY = 'true';
      delete process.env.CLOUDINARY_CLOUD_NAME;
      delete process.env.CLOUDINARY_API_KEY;
      delete process.env.CLOUDINARY_API_SECRET;
      delete process.env.CLOUDINARY_URL;

      const engine = new CloudinaryMulterStorage();
      const mockFile = {
        originalname: 'dress.jpg',
        mimetype: 'image/jpeg',
        stream: new PassThrough(),
      } as unknown as Express.Multer.File;

      engine._handleFile({} as any, mockFile, (err) => {
        expect(err).toBeInstanceOf(InternalServerErrorException);
        expect(err.message).toContain('USE_CLOUDINARY=true');
        done();
      });
    });
  });

  describe('imageFileFilter', () => {
    let mockCallback: jest.Mock;

    beforeEach(() => {
      mockCallback = jest.fn();
    });

    it('should accept standard image formats (JPEG, PNG, WebP)', () => {
      const files = [
        { originalname: 'photo.jpg', mimetype: 'image/jpeg' },
        { originalname: 'image.PNG', mimetype: 'image/png' },
        { originalname: 'graphic.webp', mimetype: 'image/webp' },
      ];

      for (const file of files) {
        imageFileFilter({} as any, file, mockCallback);
        expect(mockCallback).toHaveBeenCalledWith(null, true);
        mockCallback.mockClear();
      }
    });

    it('should accept iPhone HEIC and HEIF photos', () => {
      const heicFiles = [
        { originalname: 'IMG_1234.heic', mimetype: 'image/heic' },
        { originalname: 'IMG_5678.HEIC', mimetype: 'image/heic' },
        { originalname: 'photo.heif', mimetype: 'image/heif' },
        { originalname: 'IMG_9999.heic', mimetype: 'application/octet-stream' },
      ];

      for (const file of heicFiles) {
        imageFileFilter({} as any, file, mockCallback);
        expect(mockCallback).toHaveBeenCalledWith(null, true);
        mockCallback.mockClear();
      }
    });

    it('should reject non-image files with BadRequestException', () => {
      const invalidFiles = [
        { originalname: 'document.pdf', mimetype: 'application/pdf' },
        { originalname: 'malware.exe', mimetype: 'application/x-msdownload' },
        { originalname: 'script.js', mimetype: 'application/javascript' },
        { originalname: 'archive.zip', mimetype: 'application/zip' },
      ];

      for (const file of invalidFiles) {
        imageFileFilter({} as any, file, mockCallback);
        expect(mockCallback).toHaveBeenCalledWith(
          expect.any(BadRequestException),
          false,
        );
        const error = mockCallback.mock.calls[0][0];
        expect(error.message).toContain('Only image files are allowed');
        mockCallback.mockClear();
      }
    });
  });

  describe('getImageUrl', () => {
    it('should return Cloudinary secure URL when file.path starts with http', () => {
      const mockFile = {
        path: 'https://res.cloudinary.com/esheva/image/upload/v1/item.webp',
        filename: 'esheva-products/item',
      } as any;

      expect(getImageUrl(mockFile)).toBe(
        'https://res.cloudinary.com/esheva/image/upload/v1/item.webp',
      );
    });

    it('should return local upload path when Cloudinary URL is not present', () => {
      const mockFile = {
        filename: 'test-uuid.webp',
      } as any;

      expect(getImageUrl(mockFile)).toBe('/uploads/test-uuid.webp');
    });
  });
});

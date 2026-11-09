import {
  BadGatewayException,
  BadRequestException,
  HttpException,
  InternalServerErrorException,
  Logger,
} from '@nestjs/common';
import { v2 as cloudinary } from 'cloudinary';
import type { UploadApiOptions, UploadApiResponse } from 'cloudinary';
import type { Request } from 'express';
import type { StorageEngine } from 'multer';
import { diskStorage } from 'multer';
import * as fs from 'fs';
import * as path from 'path';
import { extname } from 'path';
import { randomUUID } from 'crypto';

// eslint-disable-next-line @typescript-eslint/no-require-imports
const multer = require('multer');

const logger = new Logger('StorageConfig');

// ============ CONSTANTS & ALLOWED FORMATS ============
export const ALLOWED_IMAGE_FORMATS = ['jpg', 'jpeg', 'png', 'webp', 'heic', 'heif'];
export const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB max to accommodate modern camera photos
export const MAX_FILES_COUNT = 10;

const PLACEHOLDER_VALUES = new Set([
  'your_cloudinary_cloud_name',
  'your_cloudinary_api_key',
  'your_cloudinary_api_secret',
]);

export interface ResolvedCloudinaryCredentials {
  enabled: boolean;
  valid: boolean;
  cloudName: string;
  apiKey: string;
  apiSecret: string;
  warnings: string[];
  invalidReason?: string;
}

/**
 * Strips leading/trailing whitespace and accidental surrounding single/double quotes
 * that commonly sneak into container environment variables (e.g. Coolify / Docker .env).
 */
export const cleanEnvValue = (raw?: string): string => {
  if (!raw) return '';
  let value = raw.trim();
  if (
    (value.startsWith('"') && value.endsWith('"') && value.length >= 2) ||
    (value.startsWith("'") && value.endsWith("'") && value.length >= 2)
  ) {
    value = value.slice(1, -1).trim();
  }
  return value;
};

/**
 * Resolves, sanitizes, and validates Cloudinary credentials from environment variables.
 * Supports both explicit CLOUDINARY_CLOUD_NAME / API_KEY / API_SECRET and CLOUDINARY_URL.
 */
export const resolveCloudinaryCredentials = (
  env: NodeJS.ProcessEnv = process.env,
): ResolvedCloudinaryCredentials => {
  const warnings: string[] = [];
  const enabled = cleanEnvValue(env.USE_CLOUDINARY).toLowerCase() === 'true';

  let cloudName = cleanEnvValue(env.CLOUDINARY_CLOUD_NAME);
  let apiKey = cleanEnvValue(env.CLOUDINARY_API_KEY);
  let apiSecret = cleanEnvValue(env.CLOUDINARY_API_SECRET);
  const cloudinaryUrl = cleanEnvValue(env.CLOUDINARY_URL);

  // Parse CLOUDINARY_URL (cloudinary://api_key:api_secret@cloud_name) if provided as fallback
  const parseCloudinaryUri = (uri: string) => {
    try {
      const parsed = new URL(uri);
      if (parsed.protocol === 'cloudinary:') {
        return {
          cloudName: decodeURIComponent(parsed.hostname || ''),
          apiKey: decodeURIComponent(parsed.username || ''),
          apiSecret: decodeURIComponent(parsed.password || ''),
        };
      }
    } catch {
      // Ignore malformed URI here; validation below will report clearly
    }
    return null;
  };

  // Auto-recover if a full cloudinary:// or https://cloudinary.com URL was pasted into CLOUDINARY_CLOUD_NAME
  if (cloudName.startsWith('cloudinary://')) {
    const extracted = parseCloudinaryUri(cloudName);
    if (extracted?.cloudName) {
      warnings.push(
        'CLOUDINARY_CLOUD_NAME contained a full cloudinary:// URI; extracted cloud_name slug automatically.',
      );
      cloudName = extracted.cloudName;
      if (!apiKey && extracted.apiKey) apiKey = extracted.apiKey;
      if (!apiSecret && extracted.apiSecret) apiSecret = extracted.apiSecret;
    }
  } else if (/^https?:\/\//i.test(cloudName)) {
    try {
      const parsed = new URL(cloudName);
      const segments = parsed.pathname.split('/').filter(Boolean);
      // Matches https://res.cloudinary.com/<cloud_name>/... or https://api.cloudinary.com/v1_1/<cloud_name>/...
      const candidate =
        segments[0] === 'v1_1' && segments[1] ? segments[1] : segments[0];
      if (candidate) {
        warnings.push(
          `CLOUDINARY_CLOUD_NAME contained a URL; extracted cloud_name "${candidate.toLowerCase()}" automatically.`,
        );
        cloudName = candidate;
      }
    } catch {
      // Handled by slug validation below
    }
  }

  // Fallback to CLOUDINARY_URL if individual variables were omitted
  if ((!cloudName || !apiKey || !apiSecret) && cloudinaryUrl.startsWith('cloudinary://')) {
    const extracted = parseCloudinaryUri(cloudinaryUrl);
    if (extracted) {
      if (!cloudName) cloudName = extracted.cloudName;
      if (!apiKey) apiKey = extracted.apiKey;
      if (!apiSecret) apiSecret = extracted.apiSecret;
    }
  }

  // Cloudinary cloud_name slugs are strictly lowercase; uppercase characters cause 401/403 from CloudFront/Cloudinary
  if (cloudName && cloudName !== cloudName.toLowerCase()) {
    warnings.push(
      `Normalized CLOUDINARY_CLOUD_NAME "${cloudName}" to lowercase "${cloudName.toLowerCase()}".`,
    );
    cloudName = cloudName.toLowerCase();
  }

  if (
    !cloudName ||
    !apiKey ||
    !apiSecret ||
    PLACEHOLDER_VALUES.has(cloudName) ||
    PLACEHOLDER_VALUES.has(apiKey) ||
    PLACEHOLDER_VALUES.has(apiSecret)
  ) {
    const missing: string[] = [];
    if (!cloudName || PLACEHOLDER_VALUES.has(cloudName)) missing.push('CLOUDINARY_CLOUD_NAME');
    if (!apiKey || PLACEHOLDER_VALUES.has(apiKey)) missing.push('CLOUDINARY_API_KEY');
    if (!apiSecret || PLACEHOLDER_VALUES.has(apiSecret)) missing.push('CLOUDINARY_API_SECRET');

    return {
      enabled,
      valid: false,
      cloudName,
      apiKey,
      apiSecret,
      warnings,
      invalidReason: `Missing or placeholder Cloudinary variable(s): ${missing.join(', ')}`,
    };
  }

  if (!/^[a-z0-9_-]+$/.test(cloudName)) {
    return {
      enabled,
      valid: false,
      cloudName,
      apiKey,
      apiSecret,
      warnings,
      invalidReason: `CLOUDINARY_CLOUD_NAME "${cloudName}" contains invalid characters (expected lowercase letters, numbers, "-" or "_").`,
    };
  }

  return {
    enabled,
    valid: true,
    cloudName,
    apiKey,
    apiSecret,
    warnings,
  };
};

export const isUsingCloudinary = (): boolean => {
  const creds = resolveCloudinaryCredentials();
  return creds.enabled && creds.valid;
};

// Reusable Multer file filter supporting iPhone HEIC/HEIF
export const imageFileFilter = (req: any, file: any, cb: any) => {
  const allowedExtensions = /\.(jpeg|jpg|png|webp|heic|heif)$/i;
  const isExtensionValid = allowedExtensions.test(file.originalname);

  const allowedMimeTypes =
    /^(image\/(jpeg|jpg|png|webp|heic|heif|heic-sequence|heif-sequence)|application\/octet-stream)$/i;
  const isMimeValid = allowedMimeTypes.test(file.mimetype);

  if (isExtensionValid || isMimeValid) {
    return cb(null, true);
  }

  return cb(
    new BadRequestException(
      'Only image files are allowed (jpeg, jpg, png, webp, heic, heif)',
    ),
    false,
  );
};

// ============ CLOUDINARY CONFIGURATION ============
export const configureCloudinary = (): ResolvedCloudinaryCredentials => {
  const creds = resolveCloudinaryCredentials();

  for (const warning of creds.warnings) {
    logger.warn(warning);
  }

  if (creds.enabled && creds.valid) {
    // Prevent a malformed process.env.CLOUDINARY_URL from overriding explicit sanitized config
    if (process.env.CLOUDINARY_URL && !process.env.CLOUDINARY_URL.trim().startsWith('cloudinary://')) {
      delete process.env.CLOUDINARY_URL;
    }

    cloudinary.config({
      cloud_name: creds.cloudName,
      api_key: creds.apiKey,
      api_secret: creds.apiSecret,
      secure: true,
      timeout: 60000,
    });
    logger.log(
      `Using Cloudinary (cloud_name="${creds.cloudName}") for image uploads (WebP auto-transcode & HEIC enabled)`,
    );
  } else if (creds.enabled && !creds.valid) {
    logger.error(
      `USE_CLOUDINARY is set to "true", but configuration is invalid: ${creds.invalidReason}`,
    );
  } else {
    logger.log('Using local disk storage for image uploads');
  }

  return creds;
};

/**
 * Because the Cloudinary Node SDK's uploader.js only reads the response body for
 * status codes [200, 400, 401, 404, 420, 429, 500], it discards the `x-cld-error`
 * header and JSON body on HTTP 403. This helper performs a lightweight signed probe
 * when a 403 occurs to retrieve the exact `x-cld-error` reason from Cloudinary.
 */
export const probeSignedCloudinaryError = async (
  creds: ResolvedCloudinaryCredentials,
): Promise<string | null> => {
  try {
    const timestamp = Math.round(Date.now() / 1000);
    const folder = 'esheva-products';
    const signature = cloudinary.utils.api_sign_request(
      { folder, timestamp },
      creds.apiSecret,
    );
    const body = new URLSearchParams({
      file: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
      api_key: creds.apiKey,
      timestamp: String(timestamp),
      folder,
      signature,
    });
    const probe = await fetch(
      `https://api.cloudinary.com/v1_1/${creds.cloudName}/image/upload`,
      {
        method: 'POST',
        body,
      },
    );
    const cldHeader = probe.headers.get('x-cld-error');
    if (cldHeader) return cldHeader;
    const text = await probe.text();
    try {
      const parsed = JSON.parse(text);
      if (parsed?.error?.message) return parsed.error.message;
    } catch {
      // Not JSON (e.g. CloudFront/WAF HTML)
    }
    return text ? `HTTP ${probe.status}: ${text.slice(0, 160).replace(/\s+/g, ' ').trim()}` : null;
  } catch {
    return null;
  }
};

/**
 * Converts raw Cloudinary SDK error objects (e.g. { message, http_code: 403, name: 'UnexpectedResponse' })
 * into descriptive NestJS HttpExceptions instead of opaque 500 Object(4) errors.
 */
export const normalizeCloudinaryUploadError = (
  err: any,
  cloudName?: string,
  fileName?: string,
  cldErrorDetail?: string | null,
): HttpException => {
  if (err instanceof HttpException) {
    return err;
  }

  const nested = err?.error && typeof err.error === 'object' ? err.error : err;
  const httpCode = Number(
    nested?.http_code || err?.http_code || nested?.statusCode || err?.statusCode || 0,
  );
  const baseMessage =
    nested?.message ||
    err?.message ||
    (typeof err === 'string' ? err : 'Unknown Cloudinary upload error');
  const rawMessage = cldErrorDetail
    ? `${baseMessage} [x-cld-error: ${cldErrorDetail}]`
    : baseMessage;
  const errorName = nested?.name || err?.name || 'CloudinaryError';

  logger.error(
    `Cloudinary upload failed [${errorName}${httpCode ? ` HTTP ${httpCode}` : ''}] ` +
      `(cloud_name="${cloudName || 'unknown'}"${fileName ? `, file="${fileName}"` : ''}): ${rawMessage}`,
  );

  if (httpCode === 400) {
    return new BadRequestException(`Image upload rejected: ${rawMessage}`);
  }

  if (httpCode === 401 || httpCode === 403) {
    return new BadGatewayException(
      `Image storage rejected the upload (Cloudinary HTTP ${httpCode}: ${rawMessage}). ` +
        `Check CLOUDINARY_CLOUD_NAME ("${cloudName || 'unset'}"), API key/secret, and that the Cloudinary account is verified and active.`,
    );
  }

  return new BadGatewayException(
    `Image upload to Cloudinary failed${httpCode ? ` (HTTP ${httpCode})` : ''}: ${rawMessage}`,
  );
};

// ============ FIRST-PARTY CLOUDINARY MULTER STORAGE ENGINE ============
export class CloudinaryMulterStorage implements StorageEngine {
  constructor(
    private readonly getUploadOptions: (
      req: Request,
      file: Express.Multer.File,
    ) => Promise<UploadApiOptions> | UploadApiOptions = () => ({
      folder: 'esheva-products',
      resource_type: 'image',
      allowed_formats: ALLOWED_IMAGE_FORMATS,
      format: 'webp',
      transformation: [
        { width: 1600, height: 1600, crop: 'limit' },
        { quality: 'auto:good' },
      ],
    }),
  ) {}

  _handleFile(
    req: Request,
    file: Express.Multer.File,
    callback: (error?: any, info?: Partial<Express.Multer.File>) => void,
  ): void {
    const creds = resolveCloudinaryCredentials();
    if (!creds.valid) {
      callback(
        new InternalServerErrorException(
          `Cloudinary storage is enabled (USE_CLOUDINARY=true), but credentials are invalid: ${creds.invalidReason}`,
        ),
      );
      return;
    }

    cloudinary.config({
      cloud_name: creds.cloudName,
      api_key: creds.apiKey,
      api_secret: creds.apiSecret,
      secure: true,
      timeout: 60000,
    });

    let settled = false;
    const done = (err?: any, info?: Partial<Express.Multer.File>) => {
      if (settled) return;
      settled = true;
      callback(err, info);
    };

    Promise.resolve(this.getUploadOptions(req, file))
      .then((options) => {
        const uploadStream = cloudinary.uploader.upload_stream(
          options,
          async (err: any, result?: UploadApiResponse) => {
            if (err || !result) {
              const nested = err?.error && typeof err.error === 'object' ? err.error : err;
              const httpCode = Number(nested?.http_code || err?.http_code || 0);
              const cldErrorDetail =
                httpCode === 403 ? await probeSignedCloudinaryError(creds) : null;
              return done(
                normalizeCloudinaryUploadError(
                  err || new Error('Empty response from Cloudinary'),
                  creds.cloudName,
                  file.originalname,
                  cldErrorDetail,
                ),
              );
            }

            return done(undefined, {
              path: result.secure_url,
              size: result.bytes,
              filename: result.public_id,
            });
          },
        );

        file.stream.on('error', (streamErr) => {
          uploadStream.destroy(streamErr);
          done(
            new BadRequestException(
              `Failed while reading uploaded image stream: ${streamErr.message}`,
            ),
          );
        });

        file.stream.pipe(uploadStream);
      })
      .catch((err) => {
        done(normalizeCloudinaryUploadError(err, creds.cloudName, file.originalname));
      });
  }

  _removeFile(
    _req: Request,
    file: Express.Multer.File,
    callback: (error: Error | null) => void,
  ): void {
    if (!file.filename) {
      callback(null);
      return;
    }
    cloudinary.uploader.destroy(file.filename, { invalidate: true }, (err) => {
      callback(err ? new Error(err.message || 'Failed to remove Cloudinary file') : null);
    });
  }
}

// ============ LOCAL STORAGE CONFIGURATION ============
const UPLOADS_DIR = path.join(process.cwd(), 'uploads');

if (!fs.existsSync(UPLOADS_DIR)) {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

const localDiskStorage = diskStorage({
  destination: (_req, file, cb) => {
    logger.debug(`Saving local upload: ${file.originalname}`);
    cb(null, UPLOADS_DIR);
  },
  filename: (_req, file, cb) => {
    const uniqueSuffix = randomUUID();
    const ext = extname(file.originalname).toLowerCase();
    cb(null, `${uniqueSuffix}${ext}`);
  },
});

const cloudinaryMulterStorage = new CloudinaryMulterStorage();

// Dynamic StorageEngine so env var order at import time never causes stale storage selection
export const storage: StorageEngine = {
  _handleFile(req, file, cb) {
    const creds = resolveCloudinaryCredentials();
    if (creds.enabled) {
      cloudinaryMulterStorage._handleFile(req, file, cb);
      return;
    }
    localDiskStorage._handleFile(req, file, cb);
  },
  _removeFile(req, file, cb) {
    const creds = resolveCloudinaryCredentials();
    if (creds.enabled) {
      cloudinaryMulterStorage._removeFile(req, file, cb);
      return;
    }
    localDiskStorage._removeFile(req, file, cb);
  },
};

export const imageUploadOptions = {
  storage,
  limits: {
    fileSize: MAX_FILE_SIZE,
    files: MAX_FILES_COUNT,
  },
  fileFilter: imageFileFilter,
};

export const upload = multer(imageUploadOptions);

// ============ HELPER FUNCTIONS ============
export const getImageUrl = (file: Express.Multer.File): string => {
  if ((file as any).path?.startsWith('http')) {
    return (file as any).path; // Cloudinary secure_url
  }
  const filename =
    (file as any).filename || (file as any).path || (file as any).originalname;
  return `/uploads/${filename}`; // Local URL
};

export const deleteImage = async (imageUrl: string): Promise<void> => {
  if (isUsingCloudinary() && imageUrl.startsWith('http')) {
    const urlParts = imageUrl.split('/');
    const fileName = urlParts[urlParts.length - 1];
    const publicId = fileName.split('.')[0];
    try {
      await cloudinary.uploader.destroy(`esheva-products/${publicId}`);
    } catch (error: any) {
      logger.error(`Error deleting from Cloudinary: ${error?.message || error}`);
    }
  } else {
    const urlParts = imageUrl.split('/');
    const fileName = urlParts[urlParts.length - 1];
    const filePath = path.join(UPLOADS_DIR, fileName);
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }
  }
};

export const deleteMultipleImages = async (imageUrls: string[]): Promise<void> => {
  if (isUsingCloudinary()) {
    const cloudinaryUrls = imageUrls.filter((url) => url.startsWith('http'));
    if (cloudinaryUrls.length === 0) return;

    const publicIds = cloudinaryUrls.map((url) => {
      const urlParts = url.split('/');
      const fileName = urlParts[urlParts.length - 1];
      return `esheva-products/${fileName.split('.')[0]}`;
    });
    try {
      await cloudinary.api.delete_resources(publicIds);
    } catch (error: any) {
      logger.error(`Error deleting multiple images from Cloudinary: ${error?.message || error}`);
    }
  } else {
    for (const url of imageUrls) {
      await deleteImage(url);
    }
  }
};

/**
 * Runs an active diagnostic check against Cloudinary, returning sanitized config details
 * and probing the upload endpoint's `x-cld-error` header if a 403/error occurs.
 */
export const testCloudinaryConnection = async (): Promise<{
  success: boolean;
  useCloudinary: boolean;
  cloudName: string;
  warnings: string[];
  message: string;
  url?: string;
  httpCode?: number;
  cldErrorHeader?: string | null;
  error?: string;
}> => {
  const creds = configureCloudinary();
  if (!creds.enabled || !creds.valid) {
    return {
      success: false,
      useCloudinary: creds.enabled,
      cloudName: creds.cloudName || '(unset)',
      warnings: creds.warnings,
      message: creds.enabled
        ? `Cloudinary is enabled but misconfigured: ${creds.invalidReason}`
        : 'USE_CLOUDINARY is not set to "true"',
    };
  }

  try {
    const result = await cloudinary.uploader.upload(
      'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
      { folder: 'esheva-products-test' },
    );
    // Clean up the 1x1 test image immediately so test checks leave no clutter
    if (result.public_id) {
      await cloudinary.uploader.destroy(result.public_id).catch(() => undefined);
    }
    return {
      success: true,
      useCloudinary: true,
      cloudName: creds.cloudName,
      warnings: creds.warnings,
      message: 'Cloudinary connection and upload succeeded',
      url: result.secure_url,
    };
  } catch (err: any) {
    const nested = err?.error && typeof err.error === 'object' ? err.error : err;
    const httpCode = Number(nested?.http_code || err?.http_code || 0) || undefined;
    const rawMessage = nested?.message || err?.message || String(err);

    // Probe the upload endpoint with signed params to read Cloudinary's `x-cld-error` header on 403
    const cldErrorHeader = await probeSignedCloudinaryError(creds);

    return {
      success: false,
      useCloudinary: true,
      cloudName: creds.cloudName,
      warnings: creds.warnings,
      message: 'Cloudinary upload check failed',
      httpCode,
      cldErrorHeader,
      error: rawMessage,
    };
  }
};

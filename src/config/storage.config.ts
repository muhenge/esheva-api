import { v2 as cloudinary } from 'cloudinary';
import type { UploadApiResponse } from 'cloudinary';
import { CloudinaryStorage } from 'multer-storage-cloudinary';
// eslint-disable-next-line @typescript-eslint/no-require-imports
const multer = require('multer');
import { diskStorage } from 'multer';
import { extname } from 'path';
import * as fs from 'fs';
import * as path from 'path';
import { randomUUID } from 'crypto';


// Check if we should use Cloudinary (production) or local storage (development)
const USE_CLOUDINARY =
  process.env.USE_CLOUDINARY === 'true' &&
  Boolean(
    process.env.CLOUDINARY_CLOUD_NAME &&
      process.env.CLOUDINARY_API_KEY &&
      process.env.CLOUDINARY_API_SECRET &&
      process.env.CLOUDINARY_CLOUD_NAME !== 'your_cloudinary_cloud_name',
  );

// ============ CONSTANTS & ALLOWED FORMATS ============
export const ALLOWED_IMAGE_FORMATS = ['jpg', 'jpeg', 'png', 'webp', 'heic', 'heif'];
export const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB max to accommodate modern camera photos
export const MAX_FILES_COUNT = 10;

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
    new Error('Only image files are allowed (jpeg, jpg, png, webp, heic, heif)'),
    false,
  );
};

// ============ CLOUDINARY CONFIGURATION ============
export const configureCloudinary = (): void => {
  if (USE_CLOUDINARY) {
    cloudinary.config({
      cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
      api_key: process.env.CLOUDINARY_API_KEY,
      api_secret: process.env.CLOUDINARY_API_SECRET,
      secure: true,
      timeout: 60000,
    });
    console.log('[Storage] Using Cloudinary for image uploads (WebP auto-transcode & HEIC enabled)');
  } else {
    console.log('[Storage] Using local storage for image uploads');
  }
};

// ============ LOCAL STORAGE CONFIGURATION ============
const UPLOADS_DIR = path.join(process.cwd(), 'uploads');

if (!fs.existsSync(UPLOADS_DIR)) {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

const getLocalStorage = () => diskStorage({
  destination: (req, file, cb) => {
    console.log(`[LocalStorage] Destination request for file: ${file.originalname}`);
    cb(null, UPLOADS_DIR);
  },
  filename: (req, file, cb) => {
    console.log(`[LocalStorage] Generating filename for: ${file.originalname}, mimetype: ${file.mimetype}`);
    const uniqueSuffix = randomUUID();
    const ext = extname(file.originalname).toLowerCase();
    const filename = `${uniqueSuffix}${ext}`;
    console.log(`[LocalStorage] Generated filename: ${filename}`);
    cb(null, filename);
  },
});

// ============ EXPORT STORAGE BASED ON CONFIG ============
export const storage = USE_CLOUDINARY
  ? new CloudinaryStorage({
      cloudinary,
      params: async (req, file) => ({
        folder: 'esheva-products',
        resource_type: 'image',
        allowed_formats: ALLOWED_IMAGE_FORMATS,
        format: 'webp', // Auto-transcode iPhone HEIC and all images to efficient WebP
        transformation: [
          { width: 1600, height: 1600, crop: 'limit' }, // Cap dimensions at 1600px for mobile/web display
          { quality: 'auto:good' }, // Smart perceptual compression
        ],
      }),
    })
  : getLocalStorage();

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
  if (USE_CLOUDINARY && (file as any).path?.startsWith('http')) {
    return (file as any).path; // Cloudinary URL
  } else {
    const filename = (file as any).filename || (file as any).path || (file as any).originalname;
    return `/uploads/${filename}`; // Local URL
  }
};

export const deleteImage = async (imageUrl: string): Promise<void> => {
  if (USE_CLOUDINARY) {
    const urlParts = imageUrl.split('/');
    const fileName = urlParts[urlParts.length - 1];
    const publicId = fileName.split('.')[0];
    try {
      await cloudinary.uploader.destroy(`esheva-products/${publicId}`);
    } catch (error: any) {
      console.error('Error deleting from Cloudinary:', error.message);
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
  if (USE_CLOUDINARY) {
    const publicIds = imageUrls.map(url => {
      const urlParts = url.split('/');
      const fileName = urlParts[urlParts.length - 1];
      return `esheva-products/${fileName.split('.')[0]}`;
    });
    try {
      await cloudinary.api.delete_resources(publicIds);
    } catch (error: any) {
      console.error('Error deleting from Cloudinary:', error.message);
    }
  } else {
    for (const url of imageUrls) {
      await deleteImage(url);
    }
  }
};

export const isUsingCloudinary = (): boolean => !!USE_CLOUDINARY;

import { v2 as cloudinary } from 'cloudinary';
import type { UploadApiResponse } from 'cloudinary';
import { CloudinaryStorage } from 'multer-storage-cloudinary';
// eslint-disable-next-line @typescript-eslint/no-require-imports
const multer = require('multer');
import { diskStorage } from 'multer';
import { v4 as uuidv4 } from 'uuid';
import { extname } from 'path';
import * as fs from 'fs';
import * as path from 'path';

// Check if we should use Cloudinary (production) or local storage (development)
const USE_CLOUDINARY = process.env.USE_CLOUDINARY === 'true' || 
  (process.env.CLOUDINARY_CLOUD_NAME && 
   process.env.CLOUDINARY_API_KEY && 
   process.env.CLOUDINARY_API_SECRET);

// ============ CLOUDINARY CONFIGURATION ============
const cloudinaryUploadOptions = {
  folder: 'esheva-products',
  allowed_formats: ['jpg', 'jpeg', 'png', 'webp'],
};

export const configureCloudinary = (): void => {
  if (USE_CLOUDINARY) {
    cloudinary.config({
      cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
      api_key: process.env.CLOUDINARY_API_KEY,
      api_secret: process.env.CLOUDINARY_API_SECRET,
      secure: true,
      timeout: 60000,
    });
    console.log('[Storage] Using Cloudinary for image uploads');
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
    const uniqueSuffix = uuidv4();
    const ext = extname(file.originalname);
    const filename = `${uniqueSuffix}${ext}`;
    console.log(`[LocalStorage] Generated filename: ${filename}`);
    cb(null, filename);
  },
});

// ============ EXPORT STORAGE BASED ON CONFIG ============
// Use getter to avoid initialization order issues
export const storage = USE_CLOUDINARY
  ? new CloudinaryStorage({
      cloudinary,
      params: async (req, file) => ({
        folder: cloudinaryUploadOptions.folder,
        allowed_formats: cloudinaryUploadOptions.allowed_formats,
      }),
    })
  : getLocalStorage();

export const upload = multer({
  storage: storage,
  limits: {
    fileSize: 2 * 1024 * 1024, // 2MB max per file (reduced for emulator)
    files: 10, // max 10 files
  },
  fileFilter: (req: any, file: any, cb: any) => {
    const allowedTypes = /jpeg|jpg|png|webp/;
    const fileExt = allowedTypes.test(extname(file.originalname).toLowerCase());
    const mimetype = allowedTypes.test(file.mimetype);
    
    if (fileExt && mimetype) {
      return cb(null, true);
    } else {
      cb(new Error('Only image files are allowed (jpeg, jpg, png, webp)'));
    }
  },
});

// ============ HELPER FUNCTIONS ============
export const getImageUrl = (file: Express.Multer.File): string => {
  if (USE_CLOUDINARY) {
    return (file as any).path; // Cloudinary URL
  } else {
    const filename = (file as any).filename;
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

import { v2 as cloudinary } from 'cloudinary';
import type { UploadApiResponse } from 'cloudinary';
import { CloudinaryStorage } from 'multer-storage-cloudinary';
// eslint-disable-next-line @typescript-eslint/no-require-imports
const multer = require('multer');

type CloudinaryUploadOptions = {
  folder: string;
  allowed_formats: string[];
  format: string;
  transformation: Array<Record<string, unknown>>;
  quality_analysis: boolean;
  responsive_breakpoints: {
    create_derived: boolean;
    bytes_step: number;
    min_width: number;
    max_width: number;
    max_images: number;
  };
};

export const configureCloudinary = (): void => {
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
    secure: true,
  });
};
const cloudinaryUploadOptions: CloudinaryUploadOptions = {
  folder: 'esheva-products',
  allowed_formats: ['jpg', 'jpeg', 'png', 'webp'],
  format: 'webp',
  transformation: [
    {
      width: 2000,
      height: 2000,
      crop: 'limit',
      quality: 'auto:best',
      dpr: 'auto',
      fetch_format: 'auto',
      flags: 'progressive',
      effect: 'sharpen:100',
    },
  ],
  quality_analysis: true,
  responsive_breakpoints: {
    create_derived: true,
    bytes_step: 20000,
    min_width: 200,
    max_width: 2000,
    max_images: 4,
  },
};

export const storage = new CloudinaryStorage({
  cloudinary,
  params: cloudinaryUploadOptions,
});

export const upload = multer({
  storage: storage,
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB
  },
});

export const deleteFromCloudinary = async (
  publicId: string,
): Promise<UploadApiResponse> => {
  try {
    const result = await cloudinary.uploader.destroy(publicId);
    return result as UploadApiResponse;
  } catch (error: unknown) {
    if (error instanceof Error) {
      console.error('Error deleting from Cloudinary:', error.message);
    } else {
      console.error('An unknown error occurred while deleting from Cloudinary');
    }
    throw error;
  }
};

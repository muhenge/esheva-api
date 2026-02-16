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
    console.log(`Successfully deleted image from Cloudinary: ${publicId}`);
    return result as UploadApiResponse;
  } catch (error: unknown) {
    if (error instanceof Error) {
      console.error(`Error deleting image from Cloudinary (ID: ${publicId}):`, error.message);
      // Don't throw error if image doesn't exist to prevent cascading failures
      if (error.message.includes('cannot find resource')) {
        console.warn(`Image not found in Cloudinary, proceeding with database deletion: ${publicId}`);
        return { result: 'not found' } as UploadApiResponse;
      }
    } else {
      console.error(`Unknown error deleting image from Cloudinary (ID: ${publicId})`);
    }
    throw error;
  }
};

export const deleteMultipleFromCloudinary = async (
  publicIds: string[],
): Promise<Array<UploadApiResponse>> => {
  if (!publicIds || publicIds.length === 0) {
    return [];
  }
  
  try {
    const result = await cloudinary.api.delete_resources(publicIds);
    console.log(`Successfully deleted ${publicIds.length} images from Cloudinary`);
    // Return simplified results
    return publicIds.map(() => ({ result: 'ok' } as UploadApiResponse));
  } catch (error: unknown) {
    console.error('Error deleting multiple images from Cloudinary:', error);
    throw error;
  }
};

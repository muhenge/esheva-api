import { v2 as cloudinary } from 'cloudinary';
import type { UploadApiResponse } from 'cloudinary';
import {
  configureCloudinary,
  storage,
  upload,
} from './storage.config';

export { configureCloudinary, storage, upload };

export const deleteFromCloudinary = async (
  publicId: string,
): Promise<UploadApiResponse> => {
  configureCloudinary();
  try {
    const result = await cloudinary.uploader.destroy(publicId);
    console.log(`Successfully deleted image from Cloudinary: ${publicId}`);
    return result;
  } catch (error: unknown) {
    if (error instanceof Error) {
      console.error(`Error deleting image from Cloudinary (ID: ${publicId}):`, error.message);
      // Don't throw error if image doesn't exist to prevent cascading failures
      if (error.message.includes('cannot find resource')) {
        console.warn(`Image not found in Cloudinary, proceeding with database deletion: ${publicId}`);
        return { result: 'not found' } as unknown as UploadApiResponse;
      }
    } else {
      console.error(`Unknown error deleting image from Cloudinary (ID: ${publicId})`);
    }
    throw error;
  }
};

export const deleteMultipleFromCloudinary = async (
  publicIds: string[],
): Promise<void> => {
  if (!publicIds || publicIds.length === 0) {
    return;
  }

  configureCloudinary();
  try {
    await cloudinary.api.delete_resources(publicIds);
    console.log(
      `Successfully deleted ${publicIds.length} images from Cloudinary`,
    );
  } catch (error: unknown) {
    console.error('Error deleting multiple images from Cloudinary:', error);
    throw error;
  }
};

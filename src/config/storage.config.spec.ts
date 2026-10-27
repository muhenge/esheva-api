import {
  imageFileFilter,
  ALLOWED_IMAGE_FORMATS,
  MAX_FILE_SIZE,
  MAX_FILES_COUNT,
  getImageUrl,
} from './storage.config';

describe('StorageConfig', () => {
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

    it('should reject non-image files with clear error message', () => {
      const invalidFiles = [
        { originalname: 'document.pdf', mimetype: 'application/pdf' },
        { originalname: 'malware.exe', mimetype: 'application/x-msdownload' },
        { originalname: 'script.js', mimetype: 'application/javascript' },
        { originalname: 'archive.zip', mimetype: 'application/zip' },
      ];

      for (const file of invalidFiles) {
        imageFileFilter({} as any, file, mockCallback);
        expect(mockCallback).toHaveBeenCalledWith(
          expect.any(Error),
          false,
        );
        const error = mockCallback.mock.calls[0][0];
        expect(error.message).toContain('Only image files are allowed');
        mockCallback.mockClear();
      }
    });
  });

  describe('getImageUrl', () => {
    it('should return local upload path when Cloudinary is not used', () => {
      const mockFile = {
        filename: 'test-uuid.webp',
      } as any;

      const url = getImageUrl(mockFile);
      expect(url).toBe('/uploads/test-uuid.webp');
    });
  });
});

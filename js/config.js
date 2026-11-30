/*
 * Shared settings for the upload page and the display page.
 *
 * useMock: true  keeps photos in this browser (IndexedDB) so the frontend can
 *                be tested before the PHP backend exists.
 * useMock: false sends requests to the PHP endpoints listed below.
 *
 * The server must enforce every limit again. These values only give the
 * visitor fast feedback and must match the backend settings.
 */
window.APP_CONFIG = Object.freeze({
  useMock: true,

  endpoints: Object.freeze({
    slides: 'api/slides.php',
    upload: 'api/upload.php',
    mine: 'api/my-photos.php',
    remove: 'api/delete-photo.php'
  }),

  // Upload rules
  allowedTypes: Object.freeze(['image/jpeg', 'image/png', 'image/webp']),
  maxFileBytes: 5 * 1024 * 1024,
  maxFilesPerUpload: 5,
  maxPhotosPerVisitor: 10,
  maxNameLength: 60,
  minDimension: 300,
  maxDimension: 12000,
  uploadAttempts: 3,
  consentVersion: '1',

  // Display rules
  defaultDurationSec: 10,
  minDurationSec: 3,
  maxDurationSec: 120,
  pollMs: 3000,
  sessionGapSec: 120
});

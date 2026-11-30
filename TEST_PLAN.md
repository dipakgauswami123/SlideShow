# Manual Test Plan

## Prerequisites
1. XAMPP (Apache & MySQL) running.
2. Database `visitor_slideshow` created.
3. `config.js` set to `useMock: false`.

## Test Cases

| ID | Test Case | Steps | Expected Result | Actual Result | Pass/Fail |
|----|-----------|-------|-----------------|---------------|-----------|
| T01 | Upload valid photo | 1. Go to `index.html`<br>2. Enter name.<br>3. Select JPEG < 5MB.<br>4. Check consent.<br>5. Click Upload. | Photo uploads successfully. Thumbnail shows "Done". | | |
| T02 | Reject file > 5MB | 1. Select a file > 5MB. | Frontend shows validation error before upload. | | |
| T03 | Reject invalid file type | 1. Rename a `.txt` file to `.jpg`.<br>2. Select it. | Frontend reads header, detects invalid type, shows error. | | |
| T04 | Missing Consent | 1. Enter name.<br>2. Select file.<br>3. Leave consent unchecked.<br>4. Click Upload. | Form does not submit. Error shown under consent box. | | |
| T05 | Display Live Update | 1. Open `display.html`.<br>2. Leave it open.<br>3. Go to `index.html` in another tab and upload a photo. | `display.html` shows the new photo within 3 seconds without refreshing. | | |
| T06 | Delete Photo | 1. Upload a photo.<br>2. Look at "Welcome back" section.<br>3. Click "Delete" on the photo. | Photo is removed from UI and removed from `display.html` on next poll. | | |
| T07 | Backend Security (No Token)| 1. Open Postman/curl.<br>2. POST to `api/upload.php` without `X-Visitor-Token`. | Server returns `401 Unauthorized`. | | |
| T08 | Limit Enforcement | 1. Upload 10 photos using the same browser.<br>2. Try to upload an 11th. | Backend returns `409 Conflict` (Photo limit reached). | | |

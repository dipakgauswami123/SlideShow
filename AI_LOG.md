# AI Interaction Log

### 1. Frontend Scaffolding
**Prompt:** "Create this project... frontend with logic only."
**Result:** The AI generated the HTML, CSS, and JS structure including a mock API using IndexedDB. It correctly implemented client-side validation (checking dimensions, file types).

### 2. UI Redesign (Correction 1)
**Prompt:** "i did not like a css. change it... make it mordan."
**Issue:** The initial CSS was too "editorial" (serif fonts, warm paper background) and didn't look like a modern web app. 
**Fix:** The AI was instructed to update the CSS to use a modern Slate/Blue color palette, sans-serif fonts, subtle shadows, and rounded corners (but explicitly avoiding pill buttons). The AI successfully updated the CSS while maintaining all accessibility focus states.

### 3. Missing Files (Correction 2)
**Prompt:** "i can not able to upload photo... i also dont have display.html"
**Issue:** The AI initially provided an `index.html` that referenced `js/upload.js` and a `display.html`, but failed to provide the contents of these files in the prompt response. Because `upload.js` was missing, the file input listener was never attached, making the form completely non-functional.
**Fix:** The AI acknowledged the omission and generated the missing `js/upload.js` (handling file selection, rendering previews, and managing the upload sequence) and `display.html` (handling the polling and fade transitions).

### 4. Backend Implementation
**Prompt:** "lets move on to the backend project"
**Result:** The AI provided a complete PHP/MySQL backend using PDO for security. It correctly implemented the endpoints defined in the frontend API contract (`slides.php`, `upload.php`, `my-photos.php`, `delete-photo.php`).

### 5. Bug: MySQL Strict Mode and Empty Passwords
**Observation:** While testing the backend, XAMPP default settings sometimes cause issues with password hashing if the password column is too short, or if an empty password is passed to `password_hash`. 
**Fix:** The AI ensured the `visitor_token_hash` column was set to `VARCHAR(255)` and used `substr(hash('sha256', $token), 0, 12)` for the public `visitor_id` to ensure the database doesn't throw errors on long hashes.
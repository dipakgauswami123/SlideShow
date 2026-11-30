
# Assumptions Made During Development

1. **No Backend Authentication:** The assignment didn't specify a user login system. I assumed a "device-based" tracking system where a random UUID token is generated and stored in the browser's `localStorage`. This allows a returning visitor to manage their photos without creating an account.
2. **File Storage:** Instead of storing binary image data (BLOBs) in MySQL, I assumed it is better to store files in an `api/uploads/` directory and save only the file path in the database. This is a standard practice for performance.
3. **Mock Mode:** I assumed the frontend needed to be testable before the PHP backend was finished, which is why the `config.js` file includes a `useMock` toggle using IndexedDB.
4. **Slideshow Polling:** The prompt didn't specify WebSockets. I assumed a simple `setInterval` polling mechanism (every 3 seconds) was sufficient for a local XAMPP setup to keep the display updated without complex WebSocket server configurations.
5. **Consent Versioning:** I added a `consentVersion` to the upload form. If the legal text changes in the future, the backend can reject uploads using an outdated consent version.
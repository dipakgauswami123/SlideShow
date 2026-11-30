# Visitor Slideshow

A web application where event visitors can upload photos from their devices to a live public display. The display shows a slideshow of all uploaded photos. Visitors can also manage and delete their own photos from the upload page.

## Tech Stack
- **Frontend:** HTML5, CSS3, Vanilla JavaScript (ES6)
- **Backend:** PHP 8+ (No frameworks)
- **Database:** MySQL
- **Server Environment:** Apache (XAMPP for local development)

## Features
- Secure photo uploads (JPEG, PNG, WebP) with client and server-side validation.
- Live polling display that updates automatically with new photos.
- Device-based visitor tracking (using local storage) to allow users to delete their own uploads.
- Mock mode for frontend development without a backend.

## Setup and Run Instructions

### Prerequisites
- [XAMPP](https://www.apachefriends.org/) installed on your machine.

### Local Setup
1. **Clone the repository** (or place the project folder) into your XAMPP `htdocs` directory.
   Path should look like: `C:\xampp\htdocs\slideshow` or `/Applications/XAMPP/xamppfiles/htdocs/slideshow`.
2. **Start XAMPP:** Open the XAMPP Control Panel and start both **Apache** and **MySQL**.

Run the App:

Open http://localhost/slideshow/index.html to upload photos.

Open http://localhost/slideshow/display.html in a second tab/window to view the live slideshow.



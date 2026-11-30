/*
 * Client side validation. This is a convenience for the visitor.
 * The PHP backend must repeat every check and never trust this file.
 */
(function () {
  'use strict';

  var cfg = window.APP_CONFIG;

  function formatBytes(bytes) {
    if (bytes < 1024 * 1024) {
      return Math.max(1, Math.round(bytes / 1024)) + ' KB';
    }
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
  }

  function fail(message) {
    return { ok: false, message: message };
  }

  function ascii(bytes, from, to) {
    var out = '';
    for (var i = from; i < to; i++) {
      out += String.fromCharCode(bytes[i]);
    }
    return out;
  }

  // Reads the first bytes of the file to find its real type.
  // The file name and the browser reported type are not trusted.
  function sniffType(file) {
    return file.slice(0, 16).arrayBuffer().then(function (buffer) {
      var b = new Uint8Array(buffer);
      if (b.length >= 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) {
        return 'image/jpeg';
      }
      if (b.length >= 8 && b[0] === 0x89 && ascii(b, 1, 4) === 'PNG' &&
          b[4] === 0x0d && b[5] === 0x0a && b[6] === 0x1a && b[7] === 0x0a) {
        return 'image/png';
      }
      if (b.length >= 12 && ascii(b, 0, 4) === 'RIFF' && ascii(b, 8, 12) === 'WEBP') {
        return 'image/webp';
      }
      if (b.length >= 12 && ascii(b, 4, 8) === 'ftyp') {
        return 'heic';
      }
      return null;
    });
  }

  function readDimensions(file) {
    if (typeof createImageBitmap === 'function') {
      return createImageBitmap(file).then(function (bitmap) {
        var size = { width: bitmap.width, height: bitmap.height };
        if (bitmap.close) { bitmap.close(); }
        return size;
      });
    }
    return new Promise(function (resolve, reject) {
      var url = URL.createObjectURL(file);
      var img = new Image();
      img.onload = function () {
        URL.revokeObjectURL(url);
        resolve({ width: img.naturalWidth, height: img.naturalHeight });
      };
      img.onerror = function () {
        URL.revokeObjectURL(url);
        reject(new Error('decode failed'));
      };
      img.src = url;
    });
  }

  function validateName(raw) {
    var value = String(raw || '').replace(/\s+/g, ' ').trim();
    if (value.length === 0) {
      return fail('Enter your name.');
    }
    if (/[\u0000-\u001F\u007F]/.test(value)) {
      return fail('Your name contains characters that are not allowed.');
    }
    if (Array.from(value).length > cfg.maxNameLength) {
      return fail('Use ' + cfg.maxNameLength + ' characters or fewer for your name.');
    }
    return { ok: true, value: value };
  }

  function validateFile(file) {
    if (file.size === 0) {
      return Promise.resolve(fail('This file is empty.'));
    }
    if (file.size > cfg.maxFileBytes) {
      return Promise.resolve(fail(
        'This file is ' + formatBytes(file.size) + '. The limit is ' +
        formatBytes(cfg.maxFileBytes) + ' per photo.'
      ));
    }
    return sniffType(file).then(function (type) {
      if (type === 'heic') {
        return fail('HEIC photos are not supported. On iPhone, set Camera formats to Most Compatible, or export the photo as JPEG.');
      }
      if (!type || cfg.allowedTypes.indexOf(type) === -1) {
        return fail('This is not a JPEG, PNG or WebP image.');
      }
      return readDimensions(file).then(function (size) {
        var shortSide = Math.min(size.width, size.height);
        var longSide = Math.max(size.width, size.height);
        if (shortSide < cfg.minDimension) {
          return fail('The photo is ' + size.width + ' by ' + size.height +
            ' pixels. The shorter side must be at least ' + cfg.minDimension + ' pixels.');
        }
        if (longSide > cfg.maxDimension) {
          return fail('The photo is ' + size.width + ' by ' + size.height +
            ' pixels. The longer side can be at most ' + cfg.maxDimension + ' pixels.');
        }
        return { ok: true };
      }, function () {
        return fail('This image could not be read. The file may be damaged.');
      });
    }, function () {
      return fail('This file could not be read.');
    });
  }

  window.Validate = {
    formatBytes: formatBytes,
    validateName: validateName,
    validateFile: validateFile
  };
})();

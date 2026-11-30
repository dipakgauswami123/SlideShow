/*
 * API layer. Both pages talk to the server only through window.Api.
 *
 * Backend contract (all responses are JSON):
 *
 *   GET  api/slides.php?since=<id>
 *        -> { ok: true, photos: [ {id, visitor_id, name, url, uploaded_at} ],
 *             visible_ids: [id, ...] }
 *        photos holds only photos with id greater than since.
 *        visible_ids holds every photo currently allowed on the display.
 *        Both values must come from one database snapshot.
 *        visitor_id is a public, non-reversible id. Never send the secret token.
 *
 *   POST api/upload.php  (multipart: name, consent, consent_version, photo)
 *        header X-Visitor-Token: <secret token>
 *        -> { ok: true, photo: {id, visitor_id, name, url, uploaded_at} }
 *
 *   GET  api/my-photos.php            header X-Visitor-Token
 *        -> { ok: true, name: "...", photos: [ {id, url, uploaded_at} ] }
 *
 *   POST api/delete-photo.php  (JSON: {id})   header X-Visitor-Token
 *        -> { ok: true }
 *
 *   Errors: { ok: false, error: { code, message } } with a matching HTTP status.
 *   429 and 503 may send Retry-After (seconds). The upload page retries those.
 */
(function () {
  'use strict';

  var cfg = window.APP_CONFIG;

  function ApiError(code, message, extra) {
    var e = new Error(message);
    e.name = 'ApiError';
    e.code = code;
    e.status = (extra && extra.status) || 0;
    e.retryAfter = (extra && extra.retryAfter) || 0;
    return e;
  }

  /* ---------------------------------------------------------------- real */

  function errorFrom(body, status, retryAfterHeader) {
    var info = (body && body.error) || {};
    return ApiError(
      info.code || 'http_' + status,
      info.message || 'The server returned an error (' + status + ').',
      { status: status, retryAfter: Number(retryAfterHeader) || 0 }
    );
  }

  function requestJson(url, options) {
    options = options || {};
    options.cache = 'no-store';
    options.credentials = 'same-origin';
    return fetch(url, options).then(function (res) {
      return res.json().catch(function () { return null; }).then(function (body) {
        if (!res.ok || !body || body.ok === false) {
          throw errorFrom(body, res.status, res.headers.get('Retry-After'));
        }
        return body;
      });
    }, function () {
      throw ApiError('network', 'Could not reach the server.');
    });
  }

  function tokenHeader(token) {
    return { 'X-Visitor-Token': token };
  }

  var real = {
    listSlides: function (sinceId) {
      return requestJson(cfg.endpoints.slides + '?since=' + encodeURIComponent(sinceId));
    },

    upload: function (params, onProgress) {
      return new Promise(function (resolve, reject) {
        var form = new FormData();
        form.append('name', params.name);
        form.append('consent', params.consent ? '1' : '0');
        form.append('consent_version', cfg.consentVersion);
        form.append('photo', params.file, params.file.name);

        var xhr = new XMLHttpRequest();
        xhr.open('POST', cfg.endpoints.upload);
        xhr.setRequestHeader('X-Visitor-Token', params.token);
        xhr.responseType = 'json';
        xhr.timeout = 120000;

        xhr.upload.onprogress = function (e) {
          if (e.lengthComputable && onProgress) { onProgress(e.loaded / e.total); }
        };
        xhr.onerror = function () {
          reject(ApiError('network', 'The connection was lost during the upload.'));
        };
        xhr.ontimeout = function () {
          reject(ApiError('network', 'The upload took too long.'));
        };
        xhr.onload = function () {
          var body = xhr.response;
          if (xhr.status >= 200 && xhr.status < 300 && body && body.ok) {
            resolve(body);
          } else {
            reject(errorFrom(body, xhr.status, xhr.getResponseHeader('Retry-After')));
          }
        };
        xhr.send(form);
      });
    },

    myPhotos: function (token) {
      return requestJson(cfg.endpoints.mine, { headers: tokenHeader(token) });
    },

    deletePhoto: function (token, id) {
      var headers = tokenHeader(token);
      headers['Content-Type'] = 'application/json';
      return requestJson(cfg.endpoints.remove, {
        method: 'POST',
        headers: headers,
        body: JSON.stringify({ id: id })
      });
    }
  };

  /* ---------------------------------------------------------------- mock */
  /* Stores photos in this browser only, so pages can be tested without PHP. */

  var dbPromise = null;
  var urlCache = {};

  function openDb() {
    return new Promise(function (resolve, reject) {
      var request = indexedDB.open('visitor-slideshow-mock', 1);
      request.onupgradeneeded = function () {
        request.result.createObjectStore('photos', { keyPath: 'id', autoIncrement: true });
      };
      request.onsuccess = function () { resolve(request.result); };
      request.onerror = function () { reject(request.error); };
    });
  }

  function db() {
    if (!dbPromise) { dbPromise = openDb(); }
    return dbPromise;
  }

  function wrap(request) {
    return new Promise(function (resolve, reject) {
      request.onsuccess = function () { resolve(request.result); };
      request.onerror = function () { reject(request.error); };
    });
  }

  function store(mode) {
    return db().then(function (d) {
      return d.transaction('photos', mode).objectStore('photos');
    });
  }

  function getAll() {
    return store('readonly').then(function (s) { return wrap(s.getAll()); });
  }

  function addRecord(record) {
    return store('readwrite').then(function (s) { return wrap(s.add(record)); });
  }

  function removeRecord(id) {
    return store('readwrite').then(function (s) { return wrap(s.delete(id)); });
  }

  function hashToken(token) {
    var h = 5381;
    for (var i = 0; i < token.length; i++) {
      h = ((h << 5) + h + token.charCodeAt(i)) >>> 0;
    }
    return 'v' + h.toString(16);
  }

  function urlFor(record) {
    if (!urlCache[record.id]) {
      urlCache[record.id] = URL.createObjectURL(record.blob);
    }
    return urlCache[record.id];
  }

  function publicPhoto(record) {
    return {
      id: record.id,
      visitor_id: hashToken(record.token),
      name: record.name,
      url: urlFor(record),
      uploaded_at: record.uploaded_at
    };
  }

  function sleep(ms) {
    return new Promise(function (resolve) { setTimeout(resolve, ms); });
  }

  var mock = {
    listSlides: function (sinceId) {
      return getAll().then(function (records) {
        records.sort(function (a, b) { return a.id - b.id; });
        return {
          ok: true,
          photos: records.filter(function (r) { return r.id > sinceId; }).map(publicPhoto),
          visible_ids: records.map(function (r) { return r.id; })
        };
      });
    },

    upload: function (params, onProgress) {
      if (!params.consent) {
        return Promise.reject(ApiError('consent_required', 'Consent is required.', { status: 400 }));
      }
      return getAll().then(function (records) {
        var count = records.filter(function (r) { return r.token === params.token; }).length;
        if (count >= cfg.maxPhotosPerVisitor) {
          throw ApiError('photo_limit', 'You can have at most ' + cfg.maxPhotosPerVisitor +
            ' photos on the display. Remove one to add another.', { status: 409 });
        }
        var steps = 5;
        var chain = Promise.resolve();
        for (var i = 1; i <= steps; i++) {
          (function (n) {
            chain = chain.then(function () {
              return sleep(70).then(function () { if (onProgress) { onProgress(n / steps); } });
            });
          })(i);
        }
        return chain.then(function () {
          var record = {
            token: params.token,
            name: params.name,
            blob: params.file,
            uploaded_at: new Date().toISOString()
          };
          return addRecord(record).then(function (id) {
            record.id = id;
            return { ok: true, photo: publicPhoto(record) };
          });
        });
      });
    },

    myPhotos: function (token) {
      return getAll().then(function (records) {
        var mine = records.filter(function (r) { return r.token === token; })
          .sort(function (a, b) { return a.id - b.id; });
        return {
          ok: true,
          name: mine.length ? mine[mine.length - 1].name : '',
          photos: mine.map(function (r) {
            return { id: r.id, url: urlFor(r), uploaded_at: r.uploaded_at };
          })
        };
      });
    },

    deletePhoto: function (token, id) {
      return getAll().then(function (records) {
        var match = records.filter(function (r) { return r.id === id && r.token === token; })[0];
        if (!match) {
          throw ApiError('not_found', 'That photo was not found.', { status: 404 });
        }
        return removeRecord(id).then(function () { return { ok: true }; });
      });
    }
  };

  window.Api = cfg.useMock ? mock : real;
})();

(function () {
    'use strict';

    var cfg = window.APP_CONFIG;
    var token = localStorage.getItem('visitorToken');

    // Generate a random token if one doesn't exist
    if (!token) {
        token = crypto.randomUUID ? crypto.randomUUID() : Math.random().toString(36).substring(2);
        localStorage.setItem('visitorToken', token);
    }

    var form = document.getElementById('upload-form');
    var fileInput = document.getElementById('file-input');
    var fileList = document.getElementById('file-list');
    var status = document.getElementById('status');
    var submitBtn = document.getElementById('submit');
    var returningSection = document.getElementById('returning');

    var selectedFiles = [];

    // Show mock warning if in mock mode
    if (cfg.useMock) {
        document.getElementById('mock-note').hidden = false;
    }

    // Initialize rules text
    document.getElementById('rules').textContent =
        'JPEG, PNG or WebP. Max ' + Validate.formatBytes(cfg.maxFileBytes) + ' each.';

    // Handle file selection
    fileInput.addEventListener('change', function (e) {
        var files = Array.from(e.target.files);

        if (selectedFiles.length + files.length > cfg.maxFilesPerUpload) {
            alert('You can only upload up to ' + cfg.maxFilesPerUpload + ' files at once.');
            return;
        }

        files.forEach(function (file) {
            var item = {
                file: file,
                status: 'pending',
                element: null
            };
            selectedFiles.push(item);
            renderFileItem(item);
            validateFileItem(item);
        });

        fileInput.value = ''; // Reset input
    });

    function renderFileItem(item) {
        var li = document.createElement('li');
        li.className = 'file-item';

        var img = document.createElement('img');
        img.className = 'file-thumb';
        img.src = URL.createObjectURL(item.file);

        var body = document.createElement('div');
        body.className = 'file-body';

        var name = document.createElement('p');
        name.className = 'file-name';
        name.textContent = item.file.name;

        var meta = document.createElement('p');
        meta.className = 'file-meta';
        meta.textContent = Validate.formatBytes(item.file.size);

        var state = document.createElement('p');
        state.className = 'file-state';
        state.textContent = 'Checking...';

        body.appendChild(name);
        body.appendChild(meta);
        body.appendChild(state);

        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'btn btn-quiet btn-small';
        btn.textContent = 'Remove';
        btn.onclick = function () {
            selectedFiles = selectedFiles.filter(function (i) { return i !== item; });
            li.remove();
        };

        li.appendChild(img);
        li.appendChild(body);
        li.appendChild(btn);

        item.element = li;
        item.stateEl = state;
        fileList.appendChild(li);
    }

    function validateFileItem(item) {
        Validate.validateFile(item.file).then(function (result) {
            if (result.ok) {
                item.status = 'valid';
                item.stateEl.textContent = 'Ready to upload';
                item.stateEl.className = 'file-state is-ok';
            } else {
                item.status = 'invalid';
                item.stateEl.textContent = result.message;
                item.stateEl.className = 'file-state is-error';
                item.element.classList.add('is-invalid');
            }
        });
    }

    // Handle form submission
    form.addEventListener('submit', function (e) {
        e.preventDefault();

        var nameVal = document.getElementById('name').value;
        var consentVal = document.getElementById('consent').checked;

        var nameResult = Validate.validateName(nameVal);
        var nameErr = document.getElementById('name-error');

        if (!nameResult.ok) {
            nameErr.textContent = nameResult.message;
            nameErr.hidden = false;
            return;
        } else {
            nameErr.hidden = true;
        }

        var consentErr = document.getElementById('consent-error');
        if (!consentVal) {
            consentErr.textContent = 'You must agree to the consent.';
            consentErr.hidden = false;
            return;
        } else {
            consentErr.hidden = true;
        }

        var validFiles = selectedFiles.filter(function (i) { return i.status === 'valid'; });
        if (validFiles.length === 0) {
            alert('Please select at least one valid photo.');
            return;
        }

        submitBtn.disabled = true;
        status.textContent = 'Uploading...';
        status.className = 'status';

        // Upload files sequentially
        var chain = Promise.resolve();
        validFiles.forEach(function (item) {
            chain = chain.then(function () {
                return uploadFile(item, nameResult.value, consentVal);
            });
        });

        chain.then(function () {
            status.textContent = 'All photos uploaded successfully!';
            status.className = 'status is-ok';
            form.reset();
            fileList.innerHTML = '';
            selectedFiles = [];
            submitBtn.disabled = false;
            loadMyPhotos();
        }).catch(function (err) {
            status.textContent = 'Error: ' + err.message;
            status.className = 'status is-error';
            submitBtn.disabled = false;
        });
    });

    function uploadFile(item, name, consent) {
        item.stateEl.textContent = 'Uploading...';
        item.stateEl.className = 'file-state';

        return Api.upload({
            name: name,
            consent: consent,
            file: item.file,
            token: token
        }, function (progress) {
            item.stateEl.textContent = 'Uploading: ' + Math.round(progress * 100) + '%';
        }).then(function () {
            item.stateEl.textContent = 'Done';
            item.stateEl.className = 'file-state is-ok';
            item.element.classList.add('is-done');
            item.element.querySelector('.btn').remove();
            return true;
        });
    }

    // Load existing photos for returning visitor
    function loadMyPhotos() {
        Api.myPhotos(token).then(function (res) {
            if (res.photos && res.photos.length > 0) {
                returningSection.hidden = false;
                document.getElementById('returning-name').textContent = res.name || 'Guest';
                document.getElementById('returning-text').textContent =
                    'You have ' + res.photos.length + ' photo(s) on the display.';

                var ul = document.getElementById('returning-photos');
                ul.innerHTML = '';

                res.photos.forEach(function (p) {
                    var li = document.createElement('li');
                    li.className = 'contact-item';

                    var img = document.createElement('img');
                    img.src = p.url;

                    var btn = document.createElement('button');
                    btn.className = 'btn btn-quiet btn-small';
                    btn.textContent = 'Delete';
                    btn.onclick = function () {
                        btn.disabled = true;
                        Api.deletePhoto(token, p.id).then(function () {
                            li.remove();
                            if (ul.children.length === 0) {
                                returningSection.hidden = true;
                            }
                        }).catch(function (err) {
                            alert('Failed to delete: ' + err.message);
                            btn.disabled = false;
                        });
                    };

                    li.appendChild(img);
                    li.appendChild(btn);
                    ul.appendChild(li);
                });
            } else {
                returningSection.hidden = true;
            }
        }).catch(function (err) {
            console.warn('Could not load returning photos', err);
        });
    }

    // Initialize
    loadMyPhotos();

    document.getElementById('not-me').addEventListener('click', function () {
        localStorage.removeItem('visitorToken');
        window.location.reload();
    });

})();
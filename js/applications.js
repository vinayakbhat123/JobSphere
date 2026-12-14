/**
 * JobSphere - Job Applications Data & Accessible Modal Controller
 * Validates application forms, persists submissions to Local Storage linked
 * by jobId, prevents duplicate applications per email + jobId, and controls
 * the accessible native <dialog> Apply Now experience across pages.
 */
(function (root) {
  'use strict';

  var Storage =
    (root.JobSphere && root.JobSphere.storage) ||
    (typeof require === 'function' ? require('./storage.js') : null);
  var Jobs =
    (root.JobSphere && root.JobSphere.jobs) ||
    (typeof require === 'function' ? require('./jobs.js') : null);

  var JobSphere = (root.JobSphere = root.JobSphere || {});
  var STORAGE_KEY = 'jobsphere_applications';

  function initializeApplications() {
    return Storage.initStorageIfMissing(STORAGE_KEY, []);
  }

  function getAllApplications() {
    initializeApplications();
    return Storage.getAllItems(STORAGE_KEY);
  }

  function getApplicationsByJobId(jobId) {
    if (!jobId) return [];
    return getAllApplications().filter(function (app) {
      return app && app.jobId === jobId;
    });
  }

  function normalizeEmail(email) {
    return String(email || '').trim().toLowerCase();
  }

  /**
   * Checks whether an email address has already applied to the given jobId.
   */
  function findDuplicateApplication(jobId, email) {
    var targetEmail = normalizeEmail(email);
    if (!jobId || !targetEmail) return null;
    var apps = getAllApplications();
    for (var i = 0; i < apps.length; i++) {
      var app = apps[i];
      if (app && app.jobId === jobId && normalizeEmail(app.applicantEmail) === targetEmail) {
        return app;
      }
    }
    return null;
  }

  function hasApplied(jobId, email) {
    return findDuplicateApplication(jobId, email) !== null;
  }

  /**
   * Validates required application fields and returns field-level error messages.
   */
  function validateApplicationInput(payload) {
    var errors = {};
    var name = String((payload && payload.applicantName) || '').trim();
    var email = String((payload && payload.applicantEmail) || '').trim();
    var phone = String((payload && payload.applicantPhone) || '').trim();
    var resumeUrl = String((payload && payload.resumeUrl) || '').trim();
    var coverLetter = String((payload && payload.coverLetter) || '').trim();

    if (name.length < 2) {
      errors.applicantName = 'Please enter your full name (at least 2 characters).';
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
      errors.applicantEmail = 'Enter an email address in the format you@example.com.';
    }

    var digitsOnly = phone.replace(/[^\d]/g, '');
    if (digitsOnly.length < 7 || digitsOnly.length > 15) {
      errors.applicantPhone = 'Enter a valid phone number (7 to 15 digits).';
    }

    if (!/^https?:\/\/[^\s/$.?#].[^\s]*$/i.test(resumeUrl)) {
      errors.resumeUrl = 'Enter a valid resume link starting with https:// or http://.';
    }

    if (coverLetter.length < 20) {
      errors.coverLetter = 'Please write a short cover letter (at least 20 characters).';
    }

    return {
      valid: Object.keys(errors).length === 0,
      errors: errors,
      cleaned: {
        applicantName: name,
        applicantEmail: normalizeEmail(email),
        applicantPhone: phone,
        resumeUrl: resumeUrl,
        coverLetter: coverLetter
      }
    };
  }

  /**
   * Validates, checks duplicates, and persists an application in Local Storage.
   */
  function submitApplication(payload) {
    initializeApplications();
    var jobId = payload && payload.jobId ? String(payload.jobId).trim() : '';
    var job = Jobs ? Jobs.getJobById(jobId) : null;

    if (!job) {
      return {
        ok: false,
        message: 'The selected job posting could not be found.',
        errors: { jobId: 'Job not found.' }
      };
    }

    var validation = validateApplicationInput(payload);
    if (!validation.valid) {
      return {
        ok: false,
        message: 'Please correct the highlighted fields before submitting.',
        errors: validation.errors
      };
    }

    var duplicate = findDuplicateApplication(jobId, validation.cleaned.applicantEmail);
    if (duplicate) {
      return {
        ok: false,
        duplicate: true,
        existingApplication: duplicate,
        message:
          'You have already applied for "' +
          job.jobTitle +
          '" using ' +
          validation.cleaned.applicantEmail +
          '.'
      };
    }

    var application = {
      applicationId: 'APP-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6).toUpperCase(),
      jobId: job.jobId,
      jobTitle: job.jobTitle,
      companyId: job.companyId,
      companyName: job.companyName,
      applicantName: validation.cleaned.applicantName,
      applicantEmail: validation.cleaned.applicantEmail,
      applicantPhone: validation.cleaned.applicantPhone,
      resumeUrl: validation.cleaned.resumeUrl,
      coverLetter: validation.cleaned.coverLetter,
      appliedAt: new Date().toISOString()
    };

    Storage.createItem(STORAGE_KEY, application, 'applicationId');

    return {
      ok: true,
      application: application,
      message: 'Your application for ' + job.jobTitle + ' at ' + job.companyName + ' has been submitted!'
    };
  }

  // ========================================================================
  // Browser Modal UI & Accessible Validation Controller
  // ========================================================================
  var dialogInstance = null;
  var announcerEl = null;
  var activeJobId = null;

  function ensureAnnouncer(doc) {
    if (announcerEl) return announcerEl;
    announcerEl = doc.createElement('div');
    announcerEl.setAttribute('aria-live', 'polite');
    announcerEl.className = 'visually-hidden';
    doc.body.appendChild(announcerEl);
    return announcerEl;
  }

  function linkFieldError(el, show) {
    var errorId = el.getAttribute('data-error');
    if (!errorId) return;
    var current = (el.getAttribute('aria-describedby') || '')
      .split(/\s+/)
      .filter(function (id) {
        return id && id !== errorId;
      });
    if (show) current.push(errorId);
    if (current.length) {
      el.setAttribute('aria-describedby', current.join(' '));
    } else {
      el.removeAttribute('aria-describedby');
    }
  }

  function setFieldValidationState(el, errorMsg) {
    var errorNode = el.ownerDocument.getElementById(el.getAttribute('data-error'));
    if (errorMsg) {
      el.classList.add('user-invalid-fallback');
      el.setAttribute('aria-invalid', 'true');
      linkFieldError(el, true);
      if (errorNode) {
        errorNode.textContent = errorMsg;
        errorNode.hidden = false;
      }
    } else {
      el.classList.remove('user-invalid-fallback');
      el.setAttribute('aria-invalid', 'false');
      linkFieldError(el, false);
      if (errorNode) {
        errorNode.textContent = '';
        errorNode.hidden = true;
      }
    }
  }

  function buildApplyDialog(doc) {
    var existing = doc.getElementById('apply-job-dialog');
    if (existing) return existing;

    var dialog = doc.createElement('dialog');
    dialog.id = 'apply-job-dialog';
    dialog.className = 'apply-dialog';
    dialog.setAttribute('closedby', 'any');
    dialog.setAttribute('aria-labelledby', 'apply-dialog-title');

    dialog.innerHTML = [
      '<div class="apply-dialog-inner">',
      '  <div class="apply-dialog-header">',
      '    <div>',
      '      <p class="apply-dialog-eyebrow" id="apply-dialog-company"></p>',
      '      <h2 class="apply-dialog-title" id="apply-dialog-title">Apply for Role</h2>',
      '    </div>',
      '    <button type="button" class="apply-dialog-close" id="apply-close-btn" aria-label="Close application dialog">',
      '      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">',
      '        <line x1="18" y1="6" x2="6" y2="18"></line>',
      '        <line x1="6" y1="6" x2="18" y2="18"></line>',
      '      </svg>',
      '    </button>',
      '  </div>',
      '  <div class="apply-alert apply-alert-warning" id="apply-duplicate-banner" role="alert" hidden></div>',
      '  <form id="apply-job-form" class="apply-form" novalidate>',
      '    <div class="apply-form-grid">',
      '      <div class="apply-field">',
      '        <label for="apply-name" class="apply-label">Full Name <span class="required-star" aria-hidden="true">*</span></label>',
      '        <input type="text" id="apply-name" name="applicantName" class="apply-input" required minlength="2" autocomplete="name" placeholder="e.g., Priya Nair" data-error="err-apply-name" autofocus>',
      '        <p id="err-apply-name" class="apply-error-msg" hidden></p>',
      '      </div>',
      '      <div class="apply-field">',
      '        <label for="apply-email" class="apply-label">Email Address <span class="required-star" aria-hidden="true">*</span></label>',
      '        <input type="email" id="apply-email" name="applicantEmail" class="apply-input" required autocomplete="email" autocorrect="off" autocapitalize="none" spellcheck="false" placeholder="you@example.com" data-error="err-apply-email">',
      '        <p id="err-apply-email" class="apply-error-msg" hidden></p>',
      '      </div>',
      '    </div>',
      '    <div class="apply-form-grid">',
      '      <div class="apply-field">',
      '        <label for="apply-phone" class="apply-label">Phone Number <span class="required-star" aria-hidden="true">*</span></label>',
      '        <input type="tel" id="apply-phone" name="applicantPhone" class="apply-input" required autocomplete="tel" placeholder="+91 98765 43210" data-error="err-apply-phone">',
      '        <p id="err-apply-phone" class="apply-error-msg" hidden></p>',
      '      </div>',
      '      <div class="apply-field">',
      '        <label for="apply-resume" class="apply-label">Resume URL <span class="required-star" aria-hidden="true">*</span></label>',
      '        <span id="apply-resume-hint" class="apply-hint">Public link (Google Drive, GitHub, Portfolio, PDF)</span>',
      '        <input type="url" id="apply-resume" name="resumeUrl" class="apply-input" required autocomplete="url" autocorrect="off" autocapitalize="none" spellcheck="false" placeholder="https://drive.google.com/..." aria-describedby="apply-resume-hint" data-error="err-apply-resume">',
      '        <p id="err-apply-resume" class="apply-error-msg" hidden></p>',
      '      </div>',
      '    </div>',
      '    <div class="apply-field">',
      '      <label for="apply-cover" class="apply-label">Cover Letter <span class="required-star" aria-hidden="true">*</span></label>',
      '      <span id="apply-cover-hint" class="apply-hint">Briefly share relevant systems, projects, or impact (min 20 characters).</span>',
      '      <textarea id="apply-cover" name="coverLetter" class="apply-textarea" rows="4" required minlength="20" placeholder="Tell the hiring team why you are a great fit for this role..." aria-describedby="apply-cover-hint" data-error="err-apply-cover"></textarea>',
      '      <p id="err-apply-cover" class="apply-error-msg" hidden></p>',
      '    </div>',
      '    <div class="apply-dialog-actions">',
      '      <button type="button" class="btn btn-outline" id="apply-cancel-btn">Cancel</button>',
      '      <button type="submit" class="btn btn-primary" id="apply-submit-btn">Submit Application</button>',
      '    </div>',
      '  </form>',
      '  <div class="apply-success-state" id="apply-success-panel" hidden>',
      '    <div class="apply-success-icon" aria-hidden="true">',
      '      <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">',
      '        <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path>',
      '        <polyline points="22 4 12 14.01 9 11.01"></polyline>',
      '      </svg>',
      '    </div>',
      '    <h3 class="apply-success-title">Application Submitted!</h3>',
      '    <p class="apply-success-text" id="apply-success-message"></p>',
      '    <p class="apply-success-meta" id="apply-success-meta"></p>',
      '    <div class="apply-success-actions">',
      '      <button type="button" class="btn btn-primary" id="apply-done-btn">Done</button>',
      '    </div>',
      '  </div>',
      '</div>'
    ].join('\n');

    doc.body.appendChild(dialog);
    wireDialogEvents(dialog);
    return dialog;
  }

  function wireDialogEvents(dialog) {
    var doc = dialog.ownerDocument;
    var form = dialog.querySelector('#apply-job-form');
    var closeBtn = dialog.querySelector('#apply-close-btn');
    var cancelBtn = dialog.querySelector('#apply-cancel-btn');
    var doneBtn = dialog.querySelector('#apply-done-btn');
    var duplicateBanner = dialog.querySelector('#apply-duplicate-banner');
    var successPanel = dialog.querySelector('#apply-success-panel');
    var announcer = ensureAnnouncer(doc);

    // Fallback light-dismiss for browsers without native closedby support
    if (!('closedBy' in root.HTMLDialogElement.prototype)) {
      var pressedOutside = false;
      var isOutside = function (e) {
        var r = dialog.getBoundingClientRect();
        return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
      };
      dialog.addEventListener('pointerdown', function (e) {
        pressedOutside = isOutside(e);
      });
      dialog.addEventListener('pointerup', function (e) {
        if (pressedOutside && isOutside(e)) {
          dialog.close();
        }
      });
    }

    dialog.addEventListener('close', function () {
      dialog.returnValue = '';
    });

    [closeBtn, cancelBtn, doneBtn].forEach(function (btn) {
      if (btn) {
        btn.addEventListener('click', function () {
          dialog.close();
        });
      }
    });

    var dirtyFields = new WeakSet();
    var controls = form.querySelectorAll('input, textarea');

    function getSingleFieldError(control) {
      var payload = {
        applicantName: form.elements.applicantName.value,
        applicantEmail: form.elements.applicantEmail.value,
        applicantPhone: form.elements.applicantPhone.value,
        resumeUrl: form.elements.resumeUrl.value,
        coverLetter: form.elements.coverLetter.value
      };
      var check = validateApplicationInput(payload);
      return check.errors[control.name] || '';
    }

    controls.forEach(function (control) {
      control.setAttribute('aria-invalid', 'false');

      control.addEventListener('blur', function () {
        if (control.value.trim().length > 0 || dirtyFields.has(control)) {
          dirtyFields.add(control);
          var err = getSingleFieldError(control);
          setFieldValidationState(control, err);
          if (err) {
            announcer.textContent = err;
          }
        }
      });

      control.addEventListener('input', function () {
        dirtyFields.add(control);
        duplicateBanner.hidden = true;
        if (control.getAttribute('aria-invalid') === 'true') {
          var err = getSingleFieldError(control);
          if (!err) {
            setFieldValidationState(control, '');
          }
        }
      });
    });

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      duplicateBanner.hidden = true;

      var payload = {
        jobId: activeJobId,
        applicantName: form.elements.applicantName.value,
        applicantEmail: form.elements.applicantEmail.value,
        applicantPhone: form.elements.applicantPhone.value,
        resumeUrl: form.elements.resumeUrl.value,
        coverLetter: form.elements.coverLetter.value
      };

      var result = submitApplication(payload);

      if (!result.ok) {
        if (result.duplicate) {
          duplicateBanner.textContent = result.message;
          duplicateBanner.hidden = false;
          announcer.textContent = result.message;
          form.elements.applicantEmail.focus();
          return;
        }

        var firstInvalid = null;
        controls.forEach(function (control) {
          var fieldError = (result.errors && result.errors[control.name]) || '';
          setFieldValidationState(control, fieldError);
          if (fieldError && !firstInvalid) {
            firstInvalid = control;
          }
        });
        if (firstInvalid) {
          firstInvalid.focus();
          announcer.textContent = result.errors[firstInvalid.name];
        }
        return;
      }

      form.hidden = true;
      successPanel.hidden = false;
      dialog.querySelector('#apply-success-message').textContent = result.message;
      dialog.querySelector('#apply-success-meta').textContent =
        'Reference ID: ' + result.application.applicationId + ' • Saved for ' + result.application.applicantEmail;
      announcer.textContent = result.message;

      if (typeof root.CustomEvent === 'function') {
        root.dispatchEvent(
          new root.CustomEvent('jobsphere:application-submitted', {
            detail: result.application
          })
        );
      }
    });
  }

  function resetApplyDialogState(dialog, job) {
    var form = dialog.querySelector('#apply-job-form');
    var duplicateBanner = dialog.querySelector('#apply-duplicate-banner');
    var successPanel = dialog.querySelector('#apply-success-panel');
    var companyEl = dialog.querySelector('#apply-dialog-company');
    var titleEl = dialog.querySelector('#apply-dialog-title');

    companyEl.textContent = job.companyName + ' • ' + job.jobLocation;
    titleEl.textContent = 'Apply: ' + job.jobTitle;

    form.reset();
    form.hidden = false;
    successPanel.hidden = true;
    duplicateBanner.hidden = true;

    form.querySelectorAll('input, textarea').forEach(function (el) {
      setFieldValidationState(el, '');
    });
  }

  function openApplyModal(jobId) {
    if (typeof document === 'undefined') return;
    var job = Jobs ? Jobs.getJobById(jobId) : null;
    if (!job) return;

    activeJobId = job.jobId;
    dialogInstance = buildApplyDialog(document);
    resetApplyDialogState(dialogInstance, job);
    dialogInstance.showModal();
  }

  function initApplyModal() {
    if (typeof document === 'undefined') return;
    initializeApplications();
    dialogInstance = buildApplyDialog(document);
  }

  var api = {
    STORAGE_KEY: STORAGE_KEY,
    initializeApplications: initializeApplications,
    getAllApplications: getAllApplications,
    getApplicationsByJobId: getApplicationsByJobId,
    hasApplied: hasApplied,
    validateApplicationInput: validateApplicationInput,
    submitApplication: submitApplication,
    initApplyModal: initApplyModal,
    openApplyModal: openApplyModal
  };

  JobSphere.applications = api;

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
})(typeof window !== 'undefined' ? window : globalThis);

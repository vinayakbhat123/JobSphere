/**
 * JobSphere - Individual Job Details Page Controller
 * Reads jobId from URLSearchParams, loads full job and company records from
 * Local Storage, renders unique job content, handles bookmarking and Apply Now,
 * and presents a clear Job Not Found state for unknown IDs.
 */
(function (root) {
  'use strict';

  var Companies =
    (root.JobSphere && root.JobSphere.companies) ||
    (typeof require === 'function' ? require('./companies.js') : null);
  var Jobs =
    (root.JobSphere && root.JobSphere.jobs) ||
    (typeof require === 'function' ? require('./jobs.js') : null);
  var Applications =
    (root.JobSphere && root.JobSphere.applications) ||
    (typeof require === 'function' ? require('./applications.js') : null);

  var JobSphere = (root.JobSphere = root.JobSphere || {});

  function renderBulletList(ulEl, items, fallbackText) {
    if (!ulEl) return;
    ulEl.textContent = '';
    var list = Array.isArray(items) && items.length ? items : [fallbackText];
    list.forEach(function (item) {
      var li = ulEl.ownerDocument.createElement('li');
      li.textContent = item;
      ulEl.appendChild(li);
    });
  }

  function renderSkillTags(container, skills, variantClass) {
    if (!container) return;
    container.textContent = '';
    (Array.isArray(skills) ? skills : []).forEach(function (skill) {
      var span = container.ownerDocument.createElement('span');
      span.className = 'skill-tag' + (variantClass ? ' ' + variantClass : '');
      span.textContent = skill;
      container.appendChild(span);
    });
  }

  function updateApplyStatus(jobId) {
    var statusBanner = document.getElementById('jd-applied-status');
    var applyBtns = document.querySelectorAll('[data-jd-apply]');
    if (!Applications || !jobId) return;
    var apps = Applications.getApplicationsByJobId(jobId);

    if (statusBanner) {
      if (apps.length > 0) {
        var latest = apps[apps.length - 1];
        statusBanner.textContent =
          'Application received for ' +
          latest.applicantEmail +
          ' on ' +
          Jobs.formatDate(latest.appliedAt) +
          ' (Ref: ' +
          latest.applicationId +
          ').';
        statusBanner.hidden = false;
      } else {
        statusBanner.hidden = true;
      }
    }

    applyBtns.forEach(function (btn) {
      btn.textContent = apps.length > 0 ? 'Apply Again (' + apps.length + ' Submitted)' : 'Apply Now';
    });
  }

  function initJobDetailsPage() {
    if (typeof document === 'undefined') return;
    var contentSection = document.getElementById('job-details-content');
    var notFoundSection = document.getElementById('job-not-found');
    if (!contentSection || !notFoundSection) return;

    Companies.initializeCompanies();
    Jobs.initializeJobs();
    if (Applications) {
      Applications.initializeApplications();
      Applications.initApplyModal();
    }

    var params = new URLSearchParams(root.location.search);
    var jobId = (params.get('jobId') || '').trim();
    var job = jobId ? Jobs.getJobById(jobId) : null;

    if (!job) {
      document.title = 'Job Not Found | JobSphere';
      contentSection.hidden = true;
      notFoundSection.hidden = false;
      var missingIdLabel = document.getElementById('jd-missing-id');
      if (missingIdLabel) {
        missingIdLabel.textContent = jobId
          ? 'No active job posting matched ID "' + jobId + '".'
          : 'No job ID was specified in the page URL.';
      }
      return;
    }

    var company = Companies.getCompanyById(job.companyId);
    var companyUrl = 'company-details.html?companyId=' + encodeURIComponent(job.companyId);

    document.title = job.jobTitle + ' at ' + job.companyName + ' | JobSphere';
    contentSection.hidden = false;
    notFoundSection.hidden = true;

    // Breadcrumb
    var bcCompany = document.getElementById('jd-bc-company');
    var bcTitle = document.getElementById('jd-bc-title');
    if (bcCompany) {
      bcCompany.textContent = job.companyName;
      bcCompany.href = companyUrl;
    }
    if (bcTitle) bcTitle.textContent = job.jobTitle;

    // Header details
    var logoEl = document.getElementById('jd-company-logo');
    if (logoEl) {
      logoEl.href = companyUrl;
      logoEl.setAttribute('aria-label', 'View ' + job.companyName + ' company profile');
      Companies.renderCompanyAvatar(logoEl, job.companyLogo, job.companyName);
    }

    var companyNameEl = document.getElementById('jd-company-name');
    if (companyNameEl) {
      companyNameEl.textContent = job.companyName;
      companyNameEl.href = companyUrl;
    }

    var titleEl = document.getElementById('jd-job-title');
    if (titleEl) titleEl.textContent = job.jobTitle;

    var categoryEl = document.getElementById('jd-category');
    if (categoryEl) categoryEl.textContent = job.jobCategory;

    // Badges
    var salaryEl = document.getElementById('jd-salary');
    var locationEl = document.getElementById('jd-location');
    var typeEl = document.getElementById('jd-job-type');
    var expEl = document.getElementById('jd-experience');
    var workplaceEl = document.getElementById('jd-workplace');
    var highlightEl = document.getElementById('jd-highlight');

    if (salaryEl) salaryEl.textContent = job.salary;
    if (locationEl) locationEl.textContent = job.jobLocation;
    if (typeEl) typeEl.textContent = job.jobType;
    if (expEl) expEl.textContent = job.experience;
    if (workplaceEl) {
      var wp = Jobs.getWorkplaceKey(job);
      workplaceEl.textContent = wp === 'remote' ? '100% Remote' : wp === 'hybrid' ? 'Hybrid' : 'On-Site';
    }
    if (highlightEl) {
      if (job.badgeHighlight) {
        highlightEl.textContent = job.badgeHighlight;
        highlightEl.hidden = false;
      } else {
        highlightEl.hidden = true;
      }
    }

    // Metadata grid
    var postedEl = document.getElementById('jd-posted-date');
    var deadlineEl = document.getElementById('jd-deadline');
    var vacanciesEl = document.getElementById('jd-vacancies');
    var idBadgeEl = document.getElementById('jd-job-id');

    if (postedEl) {
      postedEl.textContent = Jobs.formatDate(job.postedDate) + ' (' + Jobs.formatRelativePosted(job.postedDate) + ')';
    }
    if (deadlineEl) deadlineEl.textContent = Jobs.formatDate(job.applicationDeadline);
    if (vacanciesEl) {
      var count = Number(job.vacancies) || 1;
      vacanciesEl.textContent = count + (count === 1 ? ' opening' : ' openings');
    }
    if (idBadgeEl) idBadgeEl.textContent = job.jobId;

    // Body content
    var descEl = document.getElementById('jd-description');
    if (descEl) descEl.textContent = job.jobDescription;

    renderBulletList(
      document.getElementById('jd-responsibilities'),
      job.responsibilities,
      'Collaborate with engineering leadership to build and maintain production services.'
    );
    renderSkillTags(document.getElementById('jd-tech-skills'), job.requiredSkills, '');

    var softSkillsContainer = document.getElementById('jd-soft-skills');
    var softSkillsSection = document.getElementById('jd-soft-skills-section');
    var softSkills =
      Array.isArray(job.softSkills) && job.softSkills.length
        ? job.softSkills
        : ['Clear Communication', 'Ownership', 'Problem Solving', 'Cross-Team Collaboration'];
    if (softSkillsContainer) {
      renderSkillTags(softSkillsContainer, softSkills, 'skill-tag-soft');
    }
    if (softSkillsSection) softSkillsSection.hidden = false;

    renderBulletList(
      document.getElementById('jd-qualifications'),
      job.qualifications,
      'Bachelor’s degree in Computer Science or equivalent practical engineering experience.'
    );
    renderBulletList(
      document.getElementById('jd-benefits'),
      job.benefits,
      'Competitive compensation and comprehensive health coverage.'
    );

    // Company sidebar card
    var companyProfileLinks = document.querySelectorAll('[data-jd-company-link]');
    companyProfileLinks.forEach(function (link) {
      link.href = companyUrl;
    });

    if (company) {
      var sideLogo = document.getElementById('jd-side-company-logo');
      var sideName = document.getElementById('jd-side-company-name');
      var sideIndustry = document.getElementById('jd-side-company-industry');
      var sideDesc = document.getElementById('jd-side-company-desc');
      var sideLoc = document.getElementById('jd-side-company-loc');
      var sideSize = document.getElementById('jd-side-company-size');
      var sideCount = document.getElementById('jd-side-company-jobs-count');

      if (sideLogo) Companies.renderCompanyAvatar(sideLogo, company.companyLogo, company.companyName);
      if (sideName) sideName.textContent = company.companyName;
      if (sideIndustry) sideIndustry.textContent = company.industry;
      if (sideDesc) sideDesc.textContent = company.companyDescription;
      if (sideLoc) sideLoc.textContent = company.companyLocation;
      if (sideSize) sideSize.textContent = company.companySize;
      if (sideCount) {
        var openCount = Jobs.getJobsByCompanyId(company.companyId).length;
        sideCount.textContent = openCount + (openCount === 1 ? ' Open Role' : ' Open Roles');
      }
    }

    // Bookmark button
    var saveBtn = document.getElementById('jd-save-btn');
    function syncSaveButton() {
      if (!saveBtn) return;
      var saved = Jobs.isJobSaved(job.jobId);
      saveBtn.setAttribute('aria-pressed', String(saved));
      saveBtn.classList.toggle('is-saved', saved);
      var labelSpan = saveBtn.querySelector('.jd-save-label');
      if (labelSpan) labelSpan.textContent = saved ? 'Saved Role' : 'Save Role';
    }
    if (saveBtn) {
      syncSaveButton();
      saveBtn.addEventListener('click', function () {
        Jobs.toggleSavedJob(job.jobId);
        syncSaveButton();
      });
    }

    // Apply Now buttons
    document.querySelectorAll('[data-jd-apply]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        if (Applications && Applications.openApplyModal) {
          Applications.openApplyModal(job.jobId);
        }
      });
    });

    updateApplyStatus(job.jobId);
    root.addEventListener('jobsphere:application-submitted', function (e) {
      if (e.detail && e.detail.jobId === job.jobId) {
        updateApplyStatus(job.jobId);
      }
    });

    if (root.location.hash === '#apply' && Applications && Applications.openApplyModal) {
      setTimeout(function () {
        Applications.openApplyModal(job.jobId);
      }, 100);
    }
  }

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', initJobDetailsPage);
    } else {
      initJobDetailsPage();
    }
  }

  JobSphere.jobDetails = { initJobDetailsPage: initJobDetailsPage };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = JobSphere.jobDetails;
  }
})(typeof window !== 'undefined' ? window : globalThis);

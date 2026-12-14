/**
 * JobSphere - Individual Company Profile Page Controller
 * Reads companyId from URLSearchParams, loads the company profile and ONLY
 * the jobs belonging to that companyId from Local Storage, and handles missing IDs.
 */
(function (root) {
  'use strict';

  var Storage =
    (root.JobSphere && root.JobSphere.storage) ||
    (typeof require === 'function' ? require('./storage.js') : null);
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

  function renderSocialLinks(container, socialLinks) {
    if (!container) return;
    container.textContent = '';
    if (!socialLinks || typeof socialLinks !== 'object') return;

    var labels = {
      linkedin: 'LinkedIn',
      github: 'GitHub',
      twitter: 'X / Twitter'
    };

    Object.keys(socialLinks).forEach(function (platform) {
      var url = socialLinks[platform];
      if (!url || (Storage && !Storage.isSafeHref(url))) return;
      var a = container.ownerDocument.createElement('a');
      a.href = url;
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      a.className = 'btn btn-outline btn-sm';
      a.textContent = labels[platform] || platform;
      container.appendChild(a);
    });
  }

  function renderCompanyJobs(company) {
    var listEl = document.getElementById('cd-jobs-list');
    var countEl = document.getElementById('cd-jobs-count');
    if (!listEl) return;

    var jobs = Jobs.getJobsByCompanyId(company.companyId);

    if (countEl) {
      countEl.textContent = jobs.length + (jobs.length === 1 ? ' Open Role' : ' Open Roles');
    }

    listEl.textContent = '';
    if (!jobs.length) {
      var empty = document.createElement('div');
      empty.className = 'empty-state-card';

      var h3 = document.createElement('h3');
      h3.className = 'empty-state-title';
      h3.textContent = 'No open positions at ' + company.companyName + ' right now';

      var p = document.createElement('p');
      p.className = 'empty-state-desc';
      p.textContent = 'Check back soon or browse open roles across other verified tech companies.';

      var back = document.createElement('a');
      back.href = 'index.html#jobs';
      back.className = 'btn btn-primary';
      back.textContent = 'Explore All Jobs';

      empty.appendChild(h3);
      empty.appendChild(p);
      empty.appendChild(back);
      listEl.appendChild(empty);
      return;
    }

    jobs.forEach(function (job) {
      listEl.appendChild(Jobs.renderJobCard(document, job, { idPrefix: 'cd-save-job-' }));
    });
  }

  function initCompanyDetailsPage() {
    if (typeof document === 'undefined') return;
    var contentSection = document.getElementById('company-details-content');
    var notFoundSection = document.getElementById('company-not-found');
    if (!contentSection || !notFoundSection) return;

    Companies.initializeCompanies();
    Jobs.initializeJobs();
    if (Applications) {
      Applications.initializeApplications();
      Applications.initApplyModal();
    }

    var params = new URLSearchParams(root.location.search);
    var companyId = (params.get('companyId') || '').trim();
    var company = companyId ? Companies.getCompanyById(companyId) : null;

    if (!company) {
      document.title = 'Company Not Found | JobSphere';
      contentSection.hidden = true;
      notFoundSection.hidden = false;
      var missingMsg = document.getElementById('cd-missing-id');
      if (missingMsg) {
        missingMsg.textContent = companyId
          ? 'No verified company profile matched ID "' + companyId + '".'
          : 'No company ID was specified in the page URL.';
      }
      return;
    }

    document.title = company.companyName + ' — Company Profile | JobSphere';
    contentSection.hidden = false;
    notFoundSection.hidden = true;

    var bcName = document.getElementById('cd-bc-name');
    if (bcName) bcName.textContent = company.companyName;

    var logoEl = document.getElementById('cd-company-logo');
    if (logoEl) Companies.renderCompanyAvatar(logoEl, company.companyLogo, company.companyName);

    var nameEl = document.getElementById('cd-company-name');
    var industryEl = document.getElementById('cd-industry');
    var descEl = document.getElementById('cd-description');
    var locEl = document.getElementById('cd-location');
    var locFactEl = document.getElementById('cd-location-fact');
    var sizeEl = document.getElementById('cd-size');
    var sizeFactEl = document.getElementById('cd-size-fact');
    var foundedEl = document.getElementById('cd-founded');
    var websiteEl = document.getElementById('cd-website');
    var emailEl = document.getElementById('cd-email');
    var cultureEl = document.getElementById('cd-culture');
    var benefitsEl = document.getElementById('cd-benefits');
    var jobsHeadingEl = document.getElementById('cd-jobs-heading');

    if (nameEl) nameEl.textContent = company.companyName;
    if (industryEl) industryEl.textContent = company.industry;
    if (descEl) descEl.textContent = company.companyDescription;
    if (locEl) locEl.textContent = company.companyLocation;
    if (locFactEl) locFactEl.textContent = company.companyLocation;
    if (sizeEl) sizeEl.textContent = company.companySize;
    if (sizeFactEl) sizeFactEl.textContent = company.companySize;
    if (foundedEl) foundedEl.textContent = String(company.foundedYear);
    if (cultureEl) cultureEl.textContent = company.companyCulture;
    if (jobsHeadingEl) jobsHeadingEl.textContent = 'Open Positions at ' + company.companyName;

    if (websiteEl) {
      if (company.companyWebsite && (!Storage || Storage.isSafeHref(company.companyWebsite))) {
        websiteEl.href = company.companyWebsite;
        websiteEl.textContent = company.companyWebsite.replace(/^https?:\/\//i, '');
        websiteEl.hidden = false;
      } else {
        websiteEl.hidden = true;
      }
    }

    if (emailEl) {
      if (company.companyEmail) {
        emailEl.href = 'mailto:' + company.companyEmail;
        emailEl.textContent = company.companyEmail;
        emailEl.hidden = false;
      } else {
        emailEl.hidden = true;
      }
    }

    renderSocialLinks(document.getElementById('cd-social-links'), company.companySocialLinks);

    if (benefitsEl) {
      benefitsEl.textContent = '';
      (company.companyBenefits || []).forEach(function (benefit) {
        var li = document.createElement('li');
        li.textContent = benefit;
        benefitsEl.appendChild(li);
      });
    }

    renderCompanyJobs(company);

    root.addEventListener('jobsphere:application-submitted', function (e) {
      if (e.detail && e.detail.companyId === company.companyId) {
        renderCompanyJobs(company);
      }
    });
  }

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', initCompanyDetailsPage);
    } else {
      initCompanyDetailsPage();
    }
  }

  JobSphere.companyDetails = { initCompanyDetailsPage: initCompanyDetailsPage };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = JobSphere.companyDetails;
  }
})(typeof window !== 'undefined' ? window : globalThis);

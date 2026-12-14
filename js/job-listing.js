/**
 * JobSphere - Dynamic Job Listing, Search, Filter, Sort & Company Feed Module
 * Reads jobs and companies from Local Storage, renders job and company cards,
 * synchronizes search/filter state, and updates results and pagination live.
 */
(function (root) {
  'use strict';

  var Jobs =
    (root.JobSphere && root.JobSphere.jobs) ||
    (typeof require === 'function' ? require('./jobs.js') : null);
  var Companies =
    (root.JobSphere && root.JobSphere.companies) ||
    (typeof require === 'function' ? require('./companies.js') : null);
  var Applications =
    (root.JobSphere && root.JobSphere.applications) ||
    (typeof require === 'function' ? require('./applications.js') : null);

  var JobSphere = (root.JobSphere = root.JobSphere || {});
  var PAGE_SIZE = 6;

  var LOCATION_MATCHERS = {
    remote: ['remote'],
    blr: ['bengaluru', 'bangalore'],
    hyd: ['hyderabad'],
    pune: ['pune'],
    delhi: ['delhi', 'gurgaon', 'ncr', 'noida'],
    mumbai: ['mumbai'],
    sf: ['san francisco'],
    london: ['london']
  };

  function normalizeJobTypeFilter(value) {
    var v = String(value || '').trim().toLowerCase();
    if (!v) return '';
    if (v === 'ft' || v === 'fulltime' || v === 'full-time') return 'full-time';
    if (v === 'parttime' || v === 'part-time') return 'part-time';
    if (v === 'internship') return 'internship';
    if (v === 'remote') return 'remote';
    if (v === 'contract') return 'contract';
    return v;
  }

  function matchesLocationFilter(jobLocation, filterKey) {
    var key = String(filterKey || '').trim().toLowerCase();
    if (!key) return true;
    var loc = String(jobLocation || '').toLowerCase();
    var terms = LOCATION_MATCHERS[key];
    if (terms) {
      return terms.some(function (term) {
        return loc.indexOf(term) !== -1;
      });
    }
    return loc.indexOf(key) !== -1;
  }

  /**
   * Filters an array of jobs using keyword, location, category, type, experience,
   * workplace policy, and minimum salary constraints.
   */
  function filterJobs(jobs, criteria) {
    var list = Array.isArray(jobs) ? jobs : [];
    var c = criteria || {};

    var keyword = String(c.keyword || '').trim().toLowerCase();
    var singleLocation = String(c.location || '').trim().toLowerCase();
    var locations = Array.isArray(c.locations) ? c.locations.filter(Boolean) : [];
    var categories = Array.isArray(c.categories) ? c.categories.filter(Boolean) : [];
    var experiences = Array.isArray(c.experiences) ? c.experiences.filter(Boolean) : [];
    var workplaces = Array.isArray(c.workplaces) ? c.workplaces.filter(Boolean) : [];
    var jobTypes = (Array.isArray(c.jobTypes) ? c.jobTypes : [])
      .map(normalizeJobTypeFilter)
      .filter(Boolean);
    var heroType = normalizeJobTypeFilter(c.heroJobType);
    if (heroType && jobTypes.indexOf(heroType) === -1) {
      jobTypes.push(heroType);
    }
    var minSalaryLpa = typeof c.minSalaryLpa === 'number' ? c.minSalaryLpa : 0;

    return list.filter(function (job) {
      if (!job) return false;

      if (keyword) {
        var haystack = [
          job.jobTitle,
          job.companyName,
          job.jobLocation,
          job.jobCategory,
          job.jobType,
          job.jobDescription,
          (job.requiredSkills || []).join(' ')
        ]
          .join(' ')
          .toLowerCase();
        if (haystack.indexOf(keyword) === -1) return false;
      }

      if (singleLocation && !matchesLocationFilter(job.jobLocation, singleLocation)) {
        return false;
      }

      if (locations.length > 0) {
        var locMatched = locations.some(function (locKey) {
          return matchesLocationFilter(job.jobLocation, locKey);
        });
        if (!locMatched) return false;
      }

      if (categories.length > 0) {
        var catKey = Jobs.getCategoryKey(job.jobCategory);
        if (categories.indexOf(catKey) === -1) return false;
      }

      if (experiences.length > 0) {
        var expKey = Jobs.getExperienceBucket(job);
        if (experiences.indexOf(expKey) === -1) return false;
      }

      if (workplaces.length > 0) {
        var wpKey = Jobs.getWorkplaceKey(job);
        if (workplaces.indexOf(wpKey) === -1) return false;
      }

      if (jobTypes.length > 0) {
        var jt = normalizeJobTypeFilter(job.jobType);
        if (jobTypes.indexOf(jt) === -1) return false;
      }

      if (minSalaryLpa > 6) {
        var band = Jobs.extractSalaryLpa(job);
        if (band.max < minSalaryLpa) return false;
      }

      return true;
    });
  }

  /**
   * Sorts filtered jobs by relevance, newest posted date, highest salary, or fewest applicants.
   */
  function sortJobs(jobs, sortBy, appCounts) {
    var list = (Array.isArray(jobs) ? jobs : []).slice();
    var mode = sortBy || 'relevant';
    var counts = appCounts || {};

    list.sort(function (a, b) {
      var timeA = new Date(a.postedDate || 0).getTime() || 0;
      var timeB = new Date(b.postedDate || 0).getTime() || 0;

      if (mode === 'newest') {
        return timeB - timeA;
      }

      if (mode === 'salary') {
        var salA = Jobs.extractSalaryLpa(a);
        var salB = Jobs.extractSalaryLpa(b);
        if (salB.max !== salA.max) return salB.max - salA.max;
        return salB.min - salA.min;
      }

      if (mode === 'applicants') {
        var countA = counts[a.jobId] || 0;
        var countB = counts[b.jobId] || 0;
        if (countA !== countB) return countA - countB;
        return (Number(b.vacancies) || 1) - (Number(a.vacancies) || 1);
      }

      // 'relevant': featured/highlighted roles first, then newest
      var featA = a.badgeHighlight ? 1 : 0;
      var featB = b.badgeHighlight ? 1 : 0;
      if (featB !== featA) return featB - featA;
      return timeB - timeA;
    });

    return list;
  }

  /**
   * Slices jobs into paginated pages.
   */
  function paginateJobs(jobs, page, pageSize) {
    var list = Array.isArray(jobs) ? jobs : [];
    var size = pageSize || PAGE_SIZE;
    var totalItems = list.length;
    var totalPages = Math.max(1, Math.ceil(totalItems / size));
    var currentPage = Math.min(Math.max(1, Number(page) || 1), totalPages);
    var start = (currentPage - 1) * size;
    return {
      items: list.slice(start, start + size),
      currentPage: currentPage,
      totalPages: totalPages,
      totalItems: totalItems
    };
  }

  // ========================================================================
  // Browser Page Controller (index.html)
  // ========================================================================
  function initListingPage() {
    if (typeof document === 'undefined') return;
    var feedListEl = document.getElementById('job-feed-list');
    if (!feedListEl) return;

    Companies.initializeCompanies();
    Jobs.initializeJobs();
    if (Applications) Applications.initializeApplications();
    if (Applications && Applications.initApplyModal) Applications.initApplyModal();

    var searchForm = document.getElementById('hero-search-form');
    var keywordInput = document.getElementById('search-keywords');
    var locationSelect = document.getElementById('location-select');
    var typeSelect = document.getElementById('hero-type-select');
    var sortSelect = document.getElementById('feed-sort');
    var salarySlider = document.getElementById('salary-range-slider');
    var salaryLabel = document.getElementById('salary-range-value');
    var resetBtn = document.getElementById('filter-reset-btn');
    var updateFiltersBtn = document.getElementById('update-filters-btn');
    var resultsCountEl = document.getElementById('results-count');
    var activeTagsEl = document.getElementById('active-pill-tags');
    var paginationEl = document.getElementById('pagination-wrapper');
    var companiesGridEl = document.getElementById('companies-grid');
    var newsletterForm = document.getElementById('newsletter-form');
    var newsletterStatus = document.getElementById('newsletter-status');

    var currentPage = 1;

    function getCheckedValues(name) {
      return Array.prototype.slice
        .call(document.querySelectorAll('input[name="' + name + '"]:checked'))
        .map(function (el) {
          return el.value;
        });
    }

    function getCriteria() {
      return {
        keyword: keywordInput ? keywordInput.value : '',
        location: locationSelect ? locationSelect.value : '',
        heroJobType: typeSelect ? typeSelect.value : '',
        locations: getCheckedValues('loc'),
        categories: getCheckedValues('cat'),
        experiences: getCheckedValues('exp'),
        workplaces: getCheckedValues('workplace'),
        jobTypes: getCheckedValues('emp'),
        minSalaryLpa: salarySlider ? Number(salarySlider.value) : 6
      };
    }

    function updateFilterCounts(allJobs) {
      var counts = {
        cat: {},
        exp: {},
        workplace: {},
        emp: {},
        loc: {}
      };

      allJobs.forEach(function (job) {
        var catKey = Jobs.getCategoryKey(job.jobCategory);
        counts.cat[catKey] = (counts.cat[catKey] || 0) + 1;

        var expKey = Jobs.getExperienceBucket(job);
        counts.exp[expKey] = (counts.exp[expKey] || 0) + 1;

        var wpKey = Jobs.getWorkplaceKey(job);
        counts.workplace[wpKey] = (counts.workplace[wpKey] || 0) + 1;

        var empKey = normalizeJobTypeFilter(job.jobType);
        counts.emp[empKey] = (counts.emp[empKey] || 0) + 1;

        Object.keys(LOCATION_MATCHERS).forEach(function (locKey) {
          if (matchesLocationFilter(job.jobLocation, locKey)) {
            counts.loc[locKey] = (counts.loc[locKey] || 0) + 1;
          }
        });
      });

      document.querySelectorAll('[data-count-for]').forEach(function (badge) {
        var spec = badge.getAttribute('data-count-for') || '';
        var parts = spec.split(':');
        var group = parts[0];
        var val = parts[1];
        if (group === 'emp') val = normalizeJobTypeFilter(val);
        var count = (counts[group] && counts[group][val]) || 0;
        badge.textContent = String(count);
      });
    }

    function renderActiveFilterPills(criteria) {
      if (!activeTagsEl) return;
      activeTagsEl.textContent = '';

      var pills = [];
      if (criteria.keyword.trim()) {
        pills.push({
          label: '"' + criteria.keyword.trim() + '"',
          clear: function () {
            if (keywordInput) keywordInput.value = '';
          }
        });
      }
      if (criteria.location) {
        var optText =
          locationSelect && locationSelect.selectedIndex >= 0
            ? locationSelect.options[locationSelect.selectedIndex].text
            : criteria.location;
        pills.push({
          label: optText,
          clear: function () {
            if (locationSelect) locationSelect.value = '';
          }
        });
      }
      if (criteria.heroJobType) {
        pills.push({
          label: criteria.heroJobType,
          clear: function () {
            if (typeSelect) typeSelect.value = '';
          }
        });
      }
      if (criteria.minSalaryLpa > 6) {
        pills.push({
          label: '₹' + criteria.minSalaryLpa + ' LPA+',
          clear: function () {
            if (salarySlider) salarySlider.value = '6';
            updateSalaryLabel();
          }
        });
      }

      ['cat', 'exp', 'workplace', 'emp', 'loc'].forEach(function (groupName) {
        document.querySelectorAll('input[name="' + groupName + '"]:checked').forEach(function (input) {
          var labelWrap = input.closest('.checkbox-label-wrap');
          var text = labelWrap ? labelWrap.textContent.trim() : input.value;
          pills.push({
            label: text,
            clear: function () {
              input.checked = false;
            }
          });
        });
      });

      pills.forEach(function (pill) {
        var span = document.createElement('span');
        span.className = 'active-tag';
        span.textContent = pill.label + ' ';
        var removeBtn = document.createElement('button');
        removeBtn.type = 'button';
        removeBtn.className = 'active-tag-remove';
        removeBtn.setAttribute('aria-label', 'Remove filter ' + pill.label);
        removeBtn.textContent = '×';
        removeBtn.addEventListener('click', function () {
          pill.clear();
          currentPage = 1;
          renderFeed();
        });
        span.appendChild(removeBtn);
        activeTagsEl.appendChild(span);
      });
    }

    function renderPagination(meta) {
      if (!paginationEl) return;
      paginationEl.textContent = '';
      if (meta.totalItems <= PAGE_SIZE) {
        paginationEl.hidden = true;
        return;
      }
      paginationEl.hidden = false;

      var prevBtn = document.createElement('button');
      prevBtn.type = 'button';
      prevBtn.className = 'page-btn';
      prevBtn.setAttribute('aria-label', 'Previous page');
      prevBtn.textContent = '← Prev';
      prevBtn.disabled = meta.currentPage <= 1;
      prevBtn.addEventListener('click', function () {
        if (meta.currentPage > 1) {
          currentPage = meta.currentPage - 1;
          renderFeed(true);
        }
      });
      paginationEl.appendChild(prevBtn);

      for (var p = 1; p <= meta.totalPages; p++) {
        (function (pageNum) {
          var btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'page-btn' + (pageNum === meta.currentPage ? ' active' : '');
          btn.textContent = String(pageNum);
          if (pageNum === meta.currentPage) {
            btn.setAttribute('aria-current', 'page');
          }
          btn.addEventListener('click', function () {
            currentPage = pageNum;
            renderFeed(true);
          });
          paginationEl.appendChild(btn);
        })(p);
      }

      var nextBtn = document.createElement('button');
      nextBtn.type = 'button';
      nextBtn.className = 'page-btn';
      nextBtn.setAttribute('aria-label', 'Next page');
      nextBtn.textContent = 'Next →';
      nextBtn.disabled = meta.currentPage >= meta.totalPages;
      nextBtn.addEventListener('click', function () {
        if (meta.currentPage < meta.totalPages) {
          currentPage = meta.currentPage + 1;
          renderFeed(true);
        }
      });
      paginationEl.appendChild(nextBtn);
    }

    function renderEmptyState() {
      var box = document.createElement('div');
      box.className = 'empty-state-card';

      var title = document.createElement('h3');
      title.className = 'empty-state-title';
      title.textContent = 'No matching jobs found';

      var msg = document.createElement('p');
      msg.className = 'empty-state-desc';
      msg.textContent =
        'Try broadening your search keywords, lowering the minimum salary threshold, or clearing active filters.';

      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'btn btn-primary';
      btn.textContent = 'Reset All Filters';
      btn.addEventListener('click', resetAllFilters);

      box.appendChild(title);
      box.appendChild(msg);
      box.appendChild(btn);
      feedListEl.appendChild(box);
    }

    function getApplicationCountsMap() {
      var map = {};
      if (!Applications) return map;
      Applications.getAllApplications().forEach(function (app) {
        if (app && app.jobId) {
          map[app.jobId] = (map[app.jobId] || 0) + 1;
        }
      });
      return map;
    }

    function renderFeed(scrollToFeed) {
      var allJobs = Jobs.getAllJobs();
      updateFilterCounts(allJobs);

      var criteria = getCriteria();
      renderActiveFilterPills(criteria);

      var filtered = filterJobs(allJobs, criteria);
      var sorted = sortJobs(filtered, sortSelect ? sortSelect.value : 'relevant', getApplicationCountsMap());
      var pageMeta = paginateJobs(sorted, currentPage, PAGE_SIZE);
      currentPage = pageMeta.currentPage;

      if (resultsCountEl) {
        resultsCountEl.textContent = '';
        resultsCountEl.appendChild(document.createTextNode('Showing '));
        var strong = document.createElement('strong');
        strong.textContent = String(pageMeta.totalItems);
        resultsCountEl.appendChild(strong);
        resultsCountEl.appendChild(
          document.createTextNode(pageMeta.totalItems === 1 ? ' open tech role' : ' open tech roles')
        );
      }

      feedListEl.textContent = '';
      if (pageMeta.items.length === 0) {
        renderEmptyState();
      } else {
        pageMeta.items.forEach(function (job) {
          feedListEl.appendChild(Jobs.renderJobCard(document, job));
        });
      }

      renderPagination(pageMeta);

      if (scrollToFeed) {
        var section = document.getElementById('search-results');
        if (section && section.scrollIntoView) {
          section.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      }
    }

    function renderCompaniesGrid() {
      if (!companiesGridEl) return;
      var companies = Companies.getAllCompanies();
      var allJobs = Jobs.getAllJobs();
      var jobCountMap = {};
      allJobs.forEach(function (j) {
        jobCountMap[j.companyId] = (jobCountMap[j.companyId] || 0) + 1;
      });

      companiesGridEl.textContent = '';

      if (!companies.length) {
        var empty = document.createElement('div');
        empty.className = 'empty-state-card';
        empty.textContent = 'No verified companies are listed right now.';
        companiesGridEl.appendChild(empty);
        return;
      }

      companies.forEach(function (company) {
        var profileUrl = 'company-details.html?companyId=' + encodeURIComponent(company.companyId);
        var openCount = jobCountMap[company.companyId] || 0;

        var card = document.createElement('article');
        card.className = 'company-card company-card-interactive';
        card.setAttribute('data-company-id', company.companyId);

        var top = document.createElement('div');
        top.className = 'company-card-top';

        var logoLink = document.createElement('a');
        logoLink.href = profileUrl;
        logoLink.className = 'company-badge-logo';
        logoLink.setAttribute('aria-label', 'View ' + company.companyName + ' profile');
        Companies.renderCompanyAvatar(logoLink, company.companyLogo, company.companyName);

        var meta = document.createElement('div');
        meta.className = 'company-card-meta';

        var title = document.createElement('h3');
        title.className = 'company-card-title';
        var titleLink = document.createElement('a');
        titleLink.href = profileUrl;
        titleLink.textContent = company.companyName;
        title.appendChild(titleLink);

        var industry = document.createElement('span');
        industry.className = 'company-card-industry';
        industry.textContent = company.industry;

        meta.appendChild(title);
        meta.appendChild(industry);
        top.appendChild(logoLink);
        top.appendChild(meta);

        var details = document.createElement('div');
        details.className = 'company-card-details';

        var locItem = document.createElement('span');
        locItem.className = 'company-card-detail-item';
        locItem.appendChild(
          Jobs.createSvgIcon(
            document,
            '',
            '0 0 24 24',
            [
              { tag: 'path', attrs: { d: 'M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z' } },
              { tag: 'circle', attrs: { cx: '12', cy: '10', r: '3' } }
            ],
            { width: '14', height: '14', fill: 'none', stroke: 'currentColor', 'stroke-width': '2' }
          )
        );
        locItem.appendChild(document.createTextNode(company.companyLocation));

        var sizeItem = document.createElement('span');
        sizeItem.className = 'company-card-detail-item';
        sizeItem.appendChild(
          Jobs.createSvgIcon(
            document,
            '',
            '0 0 24 24',
            [
              { tag: 'path', attrs: { d: 'M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2' } },
              { tag: 'circle', attrs: { cx: '9', cy: '7', r: '4' } }
            ],
            { width: '14', height: '14', fill: 'none', stroke: 'currentColor', 'stroke-width': '2' }
          )
        );
        sizeItem.appendChild(document.createTextNode(company.companySize));

        details.appendChild(locItem);
        details.appendChild(sizeItem);

        var footer = document.createElement('div');
        footer.className = 'company-card-footer';

        var pill = document.createElement('span');
        pill.className = 'open-jobs-pill';
        pill.textContent = openCount + (openCount === 1 ? ' Open Position' : ' Open Positions');

        var viewBtn = document.createElement('a');
        viewBtn.href = profileUrl;
        viewBtn.className = 'btn btn-outline btn-sm';
        viewBtn.textContent = 'View Profile';

        footer.appendChild(pill);
        footer.appendChild(viewBtn);

        card.appendChild(top);
        card.appendChild(details);
        card.appendChild(footer);

        card.addEventListener('click', function (e) {
          if (e.target.closest('a, button')) return;
          root.location.href = profileUrl;
        });

        companiesGridEl.appendChild(card);
      });
    }

    function updateSalaryLabel() {
      if (!salarySlider || !salaryLabel) return;
      var val = Number(salarySlider.value);
      salaryLabel.textContent = val <= 6 ? 'All (₹6 LPA+)' : '₹' + val + ' LPA+';
    }

    function resetAllFilters() {
      if (keywordInput) keywordInput.value = '';
      if (locationSelect) locationSelect.value = '';
      if (typeSelect) typeSelect.value = '';
      if (sortSelect) sortSelect.value = 'relevant';
      if (salarySlider) salarySlider.value = '6';
      updateSalaryLabel();
      document
        .querySelectorAll('.portal-sidebar input[type="checkbox"]')
        .forEach(function (cb) {
          cb.checked = false;
        });
      currentPage = 1;
      renderFeed();
    }

    // Event wiring
    if (searchForm) {
      searchForm.addEventListener('submit', function (e) {
        e.preventDefault();
        currentPage = 1;
        renderFeed(true);
      });
    }

    if (keywordInput) {
      keywordInput.addEventListener('input', function () {
        currentPage = 1;
        renderFeed();
      });
    }

    [locationSelect, typeSelect, sortSelect].forEach(function (sel) {
      if (sel) {
        sel.addEventListener('change', function () {
          currentPage = 1;
          renderFeed();
        });
      }
    });

    if (salarySlider) {
      salarySlider.addEventListener('input', function () {
        updateSalaryLabel();
        currentPage = 1;
        renderFeed();
      });
    }

    document
      .querySelectorAll('.portal-sidebar input[type="checkbox"]')
      .forEach(function (cb) {
        cb.addEventListener('change', function () {
          currentPage = 1;
          renderFeed();
        });
      });

    if (updateFiltersBtn) {
      updateFiltersBtn.addEventListener('click', function () {
        currentPage = 1;
        renderFeed(true);
      });
    }

    if (resetBtn) {
      resetBtn.addEventListener('click', function (e) {
        e.preventDefault();
        resetAllFilters();
      });
    }

    document.querySelectorAll('.chip-tag').forEach(function (chip) {
      chip.addEventListener('click', function (e) {
        e.preventDefault();
        var tagText = chip.getAttribute('data-search-tag') || chip.textContent.trim();
        if (tagText.toLowerCase().indexOf('remote') !== -1) {
          if (locationSelect) locationSelect.value = 'remote';
          if (keywordInput) keywordInput.value = '';
        } else if (keywordInput) {
          keywordInput.value = tagText;
        }
        currentPage = 1;
        renderFeed(true);
      });
    });

    if (newsletterForm && newsletterStatus) {
      newsletterForm.addEventListener('submit', function (e) {
        e.preventDefault();
        var emailField = newsletterForm.querySelector('input[type="email"]');
        if (!emailField || !emailField.checkValidity()) {
          if (emailField) emailField.reportValidity();
          return;
        }
        newsletterStatus.textContent =
          'Subscribed ' + emailField.value.trim() + ' to the weekly Engineering Dispatch.';
        newsletterStatus.hidden = false;
        newsletterForm.reset();
      });
    }

    root.addEventListener('jobsphere:application-submitted', function () {
      renderFeed();
    });

    updateSalaryLabel();
    renderFeed();
    renderCompaniesGrid();
  }

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', initListingPage);
    } else {
      initListingPage();
    }
  }

  var api = {
    PAGE_SIZE: PAGE_SIZE,
    matchesLocationFilter: matchesLocationFilter,
    filterJobs: filterJobs,
    sortJobs: sortJobs,
    paginateJobs: paginateJobs,
    initListingPage: initListingPage
  };

  JobSphere.listing = api;

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
})(typeof window !== 'undefined' ? window : globalThis);

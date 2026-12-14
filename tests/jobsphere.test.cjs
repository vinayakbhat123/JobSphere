const test = require('node:test');
const assert = require('node:assert/strict');

// Minimal in-memory localStorage mock for Node unit tests
function createMockStorage() {
  const store = new Map();
  return {
    getItem(key) {
      return store.has(key) ? store.get(key) : null;
    },
    setItem(key, value) {
      store.set(String(key), String(value));
    },
    removeItem(key) {
      store.delete(key);
    },
    clear() {
      store.clear();
    },
    get length() {
      return store.size;
    }
  };
}

global.localStorage = createMockStorage();

const Storage = require('../js/storage.js');
const Companies = require('../js/companies.js');
const Jobs = require('../js/jobs.js');
const Applications = require('../js/applications.js');
const JobListing = require('../js/job-listing.js');

test.beforeEach(() => {
  global.localStorage.clear();
});

test('storage: initStorageIfMissing initializes once and never overwrites user modifications', () => {
  const key = 'test_items';
  const seed = [{ id: '1', name: 'Initial' }];

  const first = Storage.initStorageIfMissing(key, seed);
  assert.deepEqual(first, seed);

  // User modifies or clears data
  Storage.writeStorage(key, [{ id: '2', name: 'Custom' }]);
  const second = Storage.initStorageIfMissing(key, seed);
  assert.deepEqual(second, [{ id: '2', name: 'Custom' }]);

  // Even an empty array is preserved rather than re-seeded
  Storage.writeStorage(key, []);
  const third = Storage.initStorageIfMissing(key, seed);
  assert.deepEqual(third, []);
});

test('storage: CRUD helpers create, read, update, and delete items by unique ID', () => {
  const key = 'crud_items';
  Storage.initStorageIfMissing(key, [{ itemId: 'A1', title: 'Alpha' }]);

  const created = Storage.createItem(key, { itemId: 'A2', title: 'Beta' }, 'itemId');
  assert.equal(created.itemId, 'A2');
  assert.equal(Storage.getAllItems(key).length, 2);

  assert.throws(() => {
    Storage.createItem(key, { itemId: 'A2', title: 'Duplicate' }, 'itemId');
  }, /already exists/i);

  const found = Storage.getItemById(key, 'itemId', 'A1');
  assert.equal(found.title, 'Alpha');

  const updated = Storage.updateItem(key, 'itemId', 'A1', { title: 'Alpha Updated' });
  assert.equal(updated.title, 'Alpha Updated');
  assert.equal(Storage.getItemById(key, 'itemId', 'A1').title, 'Alpha Updated');

  const deleted = Storage.deleteItem(key, 'itemId', 'A2');
  assert.equal(deleted, true);
  assert.equal(Storage.getAllItems(key).length, 1);
  assert.equal(Storage.getItemById(key, 'itemId', 'A2'), null);
});

test('companies: initializes rich company records in Local Storage with required properties', () => {
  const companies = Companies.initializeCompanies();
  assert.ok(companies.length >= 6);

  const requiredFields = [
    'companyId',
    'companyName',
    'companyLogo',
    'industry',
    'companySize',
    'companyLocation',
    'foundedYear',
    'companyWebsite',
    'companyEmail',
    'companyDescription',
    'companyBenefits',
    'companySocialLinks',
    'companyCulture'
  ];

  for (const company of companies) {
    for (const field of requiredFields) {
      assert.ok(company[field] !== undefined && company[field] !== null, `Missing ${field}`);
    }
  }

  // Persisted in localStorage as JSON
  const raw = JSON.parse(localStorage.getItem(Companies.STORAGE_KEY));
  assert.equal(raw.length, companies.length);

  // Does not overwrite existing modified company data
  Companies.updateCompany(companies[0].companyId, { companySize: '9,999+ employees' });
  Companies.initializeCompanies();
  assert.equal(Companies.getCompanyById(companies[0].companyId).companySize, '9,999+ employees');
});

test('jobs: initializes diverse jobs with required fields and companyId links', () => {
  Companies.initializeCompanies();
  const jobs = Jobs.initializeJobs();
  assert.ok(jobs.length >= 10);

  const requiredFields = [
    'jobId',
    'jobTitle',
    'companyId',
    'companyName',
    'companyLogo',
    'jobLocation',
    'jobType',
    'experience',
    'salary',
    'jobDescription',
    'responsibilities',
    'requiredSkills',
    'qualifications',
    'benefits',
    'postedDate',
    'applicationDeadline',
    'vacancies',
    'jobCategory',
    'applicationLink'
  ];

  const types = new Set();
  const companyIds = new Set(Companies.getAllCompanies().map((c) => c.companyId));

  for (const job of jobs) {
    for (const field of requiredFields) {
      assert.ok(job[field] !== undefined && job[field] !== null, `Missing ${field} on ${job.jobId}`);
    }
    assert.ok(companyIds.has(job.companyId), `Invalid companyId ${job.companyId}`);
    types.add(job.jobType);
  }

  for (const expectedType of ['Full-Time', 'Part-Time', 'Internship', 'Remote']) {
    assert.ok(types.has(expectedType), `Expected jobType ${expectedType} in seed data`);
  }

  // Unique jobId and CRUD checks
  const added = Jobs.addJob({
    jobId: 'JOB999',
    jobTitle: 'QA Test Engineer',
    companyId: 'COMP001',
    companyName: 'Datadog',
    companyLogo: { text: 'DD', background: 'linear-gradient(135deg, #6366f1, #4f46e5)' },
    jobLocation: 'Remote',
    jobType: 'Remote',
    experience: '2-4 years',
    salary: '₹18,00,000 – ₹24,00,000 / yr',
    jobDescription: 'Ensure platform reliability.',
    responsibilities: ['Write automated E2E tests'],
    requiredSkills: ['Playwright', 'TypeScript'],
    qualifications: ['B.Tech in CS'],
    benefits: ['Health insurance'],
    postedDate: '2026-12-14',
    applicationDeadline: '2027-01-30',
    vacancies: 2,
    jobCategory: 'Full Stack Development',
    applicationLink: 'job-details.html?jobId=JOB999#apply'
  });
  assert.equal(added.jobId, 'JOB999');

  // Reloading init must NOT erase user-added job
  Jobs.initializeJobs();
  assert.equal(Jobs.getJobById('JOB999').jobTitle, 'QA Test Engineer');

  const companyJobs = Jobs.getJobsByCompanyId('COMP001');
  assert.ok(companyJobs.every((j) => j.companyId === 'COMP001'));
  assert.ok(companyJobs.some((j) => j.jobId === 'JOB999'));

  Jobs.deleteJob('JOB999');
  assert.equal(Jobs.getJobById('JOB999'), null);
});

test('applications: validates fields, saves with jobId, and prevents duplicate email+jobId submissions', () => {
  Companies.initializeCompanies();
  Jobs.initializeJobs();

  // Invalid submission fails validation
  const bad = Applications.submitApplication({
    jobId: 'JOB001',
    applicantName: '',
    applicantEmail: 'not-an-email',
    applicantPhone: '123',
    resumeUrl: 'ftp://invalid',
    coverLetter: 'short'
  });
  assert.equal(bad.ok, false);
  assert.ok(Object.keys(bad.errors).length >= 4);

  // Valid submission succeeds
  const ok = Applications.submitApplication({
    jobId: 'JOB001',
    applicantName: 'Aarav Sharma',
    applicantEmail: 'Aarav@Example.com',
    applicantPhone: '+91 98765 43210',
    resumeUrl: 'https://example.com/resume.pdf',
    coverLetter: 'I have 6 years of experience building distributed Go and Kafka pipelines at scale.'
  });
  assert.equal(ok.ok, true);
  assert.equal(ok.application.jobId, 'JOB001');
  assert.equal(Applications.getApplicationsByJobId('JOB001').length, 1);

  // Duplicate email (case-insensitive) for same jobId is blocked
  const dup = Applications.submitApplication({
    jobId: 'JOB001',
    applicantName: 'Aarav Sharma',
    applicantEmail: 'aarav@example.com',
    applicantPhone: '+91 98765 43210',
    resumeUrl: 'https://example.com/resume.pdf',
    coverLetter: 'Submitting again with same email for the exact same role.'
  });
  assert.equal(dup.ok, false);
  assert.equal(dup.duplicate, true);

  // Same email for a DIFFERENT jobId succeeds
  const otherJob = Applications.submitApplication({
    jobId: 'JOB002',
    applicantName: 'Aarav Sharma',
    applicantEmail: 'aarav@example.com',
    applicantPhone: '+91 98765 43210',
    resumeUrl: 'https://example.com/resume.pdf',
    coverLetter: 'Interested in the Senior Full Stack role building TypeScript and Java APIs.'
  });
  assert.equal(otherJob.ok, true);
  assert.equal(Applications.getApplicationsByJobId('JOB002').length, 1);
});

test('job-listing: filters by keyword (title, company, location), category, jobType, experience, workplace, and salary', () => {
  Companies.initializeCompanies();
  const jobs = Jobs.initializeJobs();

  // Search by company name
  const stripeJobs = JobListing.filterJobs(jobs, { keyword: 'Stripe' });
  assert.ok(stripeJobs.length >= 2);
  assert.ok(stripeJobs.every((j) => j.companyName === 'Stripe'));

  // Search by location
  const hydJobs = JobListing.filterJobs(jobs, { keyword: 'Hyderabad' });
  assert.ok(hydJobs.length >= 1);
  assert.ok(hydJobs.every((j) => j.jobLocation.toLowerCase().includes('hyderabad')));

  // Filter by jobType
  const internships = JobListing.filterJobs(jobs, { jobTypes: ['Internship'] });
  assert.ok(internships.length >= 1);
  assert.ok(internships.every((j) => j.jobType === 'Internship'));

  // Filter by category + experience + minSalaryLpa
  const seniorBackend = JobListing.filterJobs(jobs, {
    categories: ['backend'],
    experiences: ['lead'],
    minSalaryLpa: 30
  });
  assert.ok(seniorBackend.length >= 1);
  assert.ok(seniorBackend.every((j) => j.jobId === 'JOB001'));

  // Filter by location dropdown key
  const blrJobs = JobListing.filterJobs(jobs, { location: 'blr' });
  assert.ok(blrJobs.length >= 3);
  assert.ok(blrJobs.every((j) => j.jobLocation.toLowerCase().includes('bengaluru')));
});

test('job-listing: sorts by newest and highest salary and paginates results', () => {
  Companies.initializeCompanies();
  const jobs = Jobs.initializeJobs();

  const byNewest = JobListing.sortJobs(jobs, 'newest');
  for (let i = 1; i < byNewest.length; i++) {
    assert.ok(new Date(byNewest[i - 1].postedDate).getTime() >= new Date(byNewest[i].postedDate).getTime());
  }

  const bySalary = JobListing.sortJobs(jobs, 'salary');
  for (let i = 1; i < bySalary.length; i++) {
    assert.ok(Jobs.extractSalaryLpa(bySalary[i - 1]).max >= Jobs.extractSalaryLpa(bySalary[i]).max);
  }

  const page1 = JobListing.paginateJobs(jobs, 1, 6);
  const page2 = JobListing.paginateJobs(jobs, 2, 6);
  assert.equal(page1.items.length, 6);
  assert.equal(page2.items.length, jobs.length - 6);
  assert.equal(page1.totalPages, 2);
});



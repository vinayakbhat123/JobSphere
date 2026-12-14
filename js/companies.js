/**
 * JobSphere - Companies Data & CRUD Operations Module
 * Manages company profiles stored in Local Storage and establishes relational
 * companyId links used across job listings and company profile views.
 */
(function (root) {
  'use strict';

  var Storage =
    (root.JobSphere && root.JobSphere.storage) ||
    (typeof require === 'function' ? require('./storage.js') : null);

  var JobSphere = (root.JobSphere = root.JobSphere || {});
  var STORAGE_KEY = 'jobsphere_companies';

  var INITIAL_COMPANIES = [
    {
      companyId: 'COMP001',
      companyName: 'Datadog',
      companyLogo: {
        text: 'DD',
        background: 'linear-gradient(135deg, #6366f1, #4f46e5)'
      },
      industry: 'Observability & Security Cloud',
      companySize: '5,200+ employees',
      companyLocation: 'New York, Bengaluru & Remote',
      foundedYear: 2010,
      companyWebsite: 'https://www.datadoghq.com',
      companyEmail: 'careers@datadoghq.com',
      companyDescription:
        'Datadog builds the real-time observability and security platform for cloud-scale applications, unifying infrastructure metrics, distributed traces, logs, and security signals for engineering teams globally.',
      companyBenefits: [
        'Comprehensive family health, dental, and vision coverage',
        'Annual ₹1,20,000 home office & learning stipend',
        'Equity grants (RSUs) and annual performance bonuses',
        'Flexible PTO, mental wellness days, and paid parental leave',
        'Quarterly global engineering summits and hackathon weeks'
      ],
      companySocialLinks: {
        linkedin: 'https://www.linkedin.com/company/datadog/',
        github: 'https://github.com/DataDog',
        twitter: 'https://x.com/datadoghq'
      },
      companyCulture:
        'Engineering-driven, low-ego, and data-obsessed. Teams ship production telemetry pipelines at massive scale with high autonomy, transparent technical RFCs, and blameless postmortems.'
    },
    {
      companyId: 'COMP002',
      companyName: 'Stripe',
      companyLogo: {
        text: 'ST',
        background: 'linear-gradient(135deg, #0ea5e9, #0284c7)'
      },
      industry: 'Financial Infrastructure & APIs',
      companySize: '7,000+ employees',
      companyLocation: 'San Francisco, Bengaluru & Remote',
      foundedYear: 2010,
      companyWebsite: 'https://stripe.com',
      companyEmail: 'talent@stripe.com',
      companyDescription:
        'Stripe builds programmable economic infrastructure for the internet. Businesses of every size use our APIs and developer tools to accept payments, automate revenue workflows, and scale globally.',
      companyBenefits: [
        'Competitive base compensation plus annual equity refreshers',
        'Global remote-friendly hybrid stipend and ergonomics budget',
        'Generous medical insurance and wellness reimbursement',
        '16+ weeks paid parental leave and sabbatical program',
        'Dedicated technical mentorship and conference sponsorship'
      ],
      companySocialLinks: {
        linkedin: 'https://www.linkedin.com/company/stripe/',
        github: 'https://github.com/stripe',
        twitter: 'https://x.com/stripe'
      },
      companyCulture:
        'Stripe values rigorous writing, users-first craftsmanship, and uncompromising API reliability. Engineers collaborate asynchronously across time zones with meticulous attention to latency and correctness.'
    },
    {
      companyId: 'COMP003',
      companyName: 'Snowflake',
      companyLogo: {
        text: 'SF',
        background: 'linear-gradient(135deg, #10b981, #059669)'
      },
      industry: 'Data Cloud & AI Infrastructure',
      companySize: '6,500+ employees',
      companyLocation: 'Bozeman, Pune & Remote',
      foundedYear: 2012,
      companyWebsite: 'https://www.snowflake.com',
      companyEmail: 'jobs@snowflake.com',
      companyDescription:
        'Snowflake enables organizations to mobilize petabyte-scale data and AI workloads across multi-cloud environments with near-infinite elasticity, governance, and zero operational overhead.',
      companyBenefits: [
        'Top-decile engineering base pay + RSU stock ownership',
        'ESPP discount program and retirement matching',
        'Comprehensive health insurance for employees and dependents',
        'Generous learning & cloud certification reimbursement',
        'Flexible hybrid work model with relocation assistance'
      ],
      companySocialLinks: {
        linkedin: 'https://www.linkedin.com/company/snowflake-computing/',
        github: 'https://github.com/snowflakedb',
        twitter: 'https://x.com/SnowflakeDB'
      },
      companyCulture:
        'Built around deep systems expertise and customer obsession. Teams tackle hard distributed storage, query optimization, and multi-region SRE challenges with direct impact on thousands of enterprises.'
    },
    {
      companyId: 'COMP004',
      companyName: 'Vercel',
      companyLogo: {
        text: 'VC',
        background: 'linear-gradient(135deg, #1e293b, #0f172a)'
      },
      industry: 'Frontend Cloud Platform',
      companySize: '850+ employees',
      companyLocation: '100% Remote Global',
      foundedYear: 2015,
      companyWebsite: 'https://vercel.com',
      companyEmail: 'careers@vercel.com',
      companyDescription:
        'Vercel is the platform for frontend developers and platform teams, providing the speed, edge compute network, and developer workflow to ship high-performance web applications effortlessly.',
      companyBenefits: [
        '100% remote-first culture with co-working space allowance',
        'MacBook Pro / workstation hardware budget + setup grant',
        'Unlimited flexible vacation with mandatory rest minimums',
        'Full health & wellness benefits plus annual learning budget',
        'Open-source sponsorship and community speaking support'
      ],
      companySocialLinks: {
        linkedin: 'https://www.linkedin.com/company/vercel/',
        github: 'https://github.com/vercel',
        twitter: 'https://x.com/vercel'
      },
      companyCulture:
        'High-velocity, async-first, and deeply connected to the open-source ecosystem. Vercel engineers obsess over milliseconds, developer ergonomics, and resilient edge infrastructure.'
    },
    {
      companyId: 'COMP005',
      companyName: 'Figma',
      companyLogo: {
        text: 'FG',
        background: 'linear-gradient(135deg, #ec4899, #db2777)'
      },
      industry: 'Collaborative Design & AI Platform',
      companySize: '1,600+ employees',
      companyLocation: 'San Francisco, Bengaluru & Hybrid',
      foundedYear: 2012,
      companyWebsite: 'https://www.figma.com',
      companyEmail: 'recruiting@figma.com',
      companyDescription:
        'Figma helps teams brainstorm, design, and build better software together in the browser. Our multiplayer canvas, WebGL rendering engine, and AI tooling power product teams worldwide.',
      companyBenefits: [
        'Inclusive health, mental wellness, and family-forming support',
        'Annual personal development & creative studio stipend',
        'Equity participation and commuter / WFH allowances',
        'Company-wide Maker Weeks to prototype bold new ideas',
        'Flexible hybrid work schedule with catered studio lunches'
      ],
      companySocialLinks: {
        linkedin: 'https://www.linkedin.com/company/figma/',
        github: 'https://github.com/figma',
        twitter: 'https://x.com/figma'
      },
      companyCulture:
        'Playful curiosity paired with deep technical rigor. Designers, ML researchers, and systems engineers work side by side to make complex multiplayer tools feel effortless.'
    },
    {
      companyId: 'COMP006',
      companyName: 'Linear',
      companyLogo: {
        text: 'LN',
        background: 'linear-gradient(135deg, #8b5cf6, #7c3aed)'
      },
      industry: 'Product Engineering & Issue Tracking',
      companySize: '120+ employees',
      companyLocation: 'Remote Worldwide',
      foundedYear: 2019,
      companyWebsite: 'https://linear.app',
      companyEmail: 'hello@linear.app',
      companyDescription:
        'Linear builds purpose-built software for modern product teams—combining sub-50ms local-first sync engines, keyboard-first workflows, and crisp interaction design.',
      companyBenefits: [
        '100% remote flexibility across European and APAC/US overlaps',
        'Transparent compensation bands and meaningful early equity',
        'Top-tier hardware, home office, and co-working budget',
        'Bi-annual team offsites in scenic international destinations',
        '30+ paid days off annually plus year-end company recharge'
      ],
      companySocialLinks: {
        linkedin: 'https://www.linkedin.com/company/linearapp/',
        github: 'https://github.com/linear',
        twitter: 'https://x.com/linear'
      },
      companyCulture:
        'Small, senior, craft-focused teams with minimal meetings and maximum maker time. Every detail—from IndexedDB sync performance to micro-animations—is treated as product quality.'
    },
    {
      companyId: 'COMP007',
      companyName: 'Razorpay',
      companyLogo: {
        text: 'RP',
        background: 'linear-gradient(135deg, #2563eb, #1d4ed8)'
      },
      industry: 'FinTech & Payment Systems',
      companySize: '3,200+ employees',
      companyLocation: 'Bengaluru & Mumbai, India',
      foundedYear: 2014,
      companyWebsite: 'https://razorpay.com',
      companyEmail: 'careers@razorpay.com',
      companyDescription:
        'Razorpay powers digital payments and business banking for millions of Indian startups and enterprises, processing billions in annualized payment volume with 99.99% availability.',
      companyBenefits: [
        'Comprehensive medical cover including parents & wellness perks',
        'ESOPs wealth creation program with liquidity events',
        'Flexible work arrangements & relocation support to Bengaluru',
        'Upskilling budget for books, courses, and tech conferences',
        'No-meeting Wednesdays for deep architectural focus'
      ],
      companySocialLinks: {
        linkedin: 'https://www.linkedin.com/company/razorpay/',
        github: 'https://github.com/razorpay',
        twitter: 'https://x.com/Razorpay'
      },
      companyCulture:
        'Bold ownership and resilient engineering. Teams build mission-critical ledger systems, real-time fraud engines, and developer SDKs with high accountability and mentorship.'
    },
    {
      companyId: 'COMP008',
      companyName: 'Postman',
      companyLogo: {
        text: 'PM',
        background: 'linear-gradient(135deg, #f97316, #ea580c)'
      },
      industry: 'API Development & Collaboration Platform',
      companySize: '1,400+ employees',
      companyLocation: 'Bengaluru, San Francisco & Hybrid',
      foundedYear: 2014,
      companyWebsite: 'https://www.postman.com',
      companyEmail: 'careers@postman.com',
      companyDescription:
        'Postman is the world’s leading API platform used by over 35 million developers to design, test, document, mock, and monitor APIs across the entire software lifecycle.',
      companyBenefits: [
        'Hybrid-first culture with modern Bengaluru & SF campuses',
        'Health insurance, mental health support, and fitness allowance',
        'Competitive equity grants and annual performance rewards',
        'Home office setup allowance and internet reimbursement',
        'Generous PTO and dedicated learning & open-source days'
      ],
      companySocialLinks: {
        linkedin: 'https://www.linkedin.com/company/postman-platform/',
        github: 'https://github.com/postmanlabs',
        twitter: 'https://x.com/getpostman'
      },
      companyCulture:
        'Built by developers for developers. Postman champions open standards, empathetic design, and empowering early-career and senior engineers alike to ship tools loved worldwide.'
    }
  ];

  function initializeCompanies() {
    return Storage.initStorageIfMissing(STORAGE_KEY, INITIAL_COMPANIES);
  }

  function getAllCompanies() {
    initializeCompanies();
    return Storage.getAllItems(STORAGE_KEY);
  }

  function getCompanyById(companyId) {
    initializeCompanies();
    return Storage.getItemById(STORAGE_KEY, 'companyId', companyId);
  }

  function addCompany(company) {
    initializeCompanies();
    return Storage.createItem(STORAGE_KEY, company, 'companyId');
  }

  function updateCompany(companyId, updates) {
    initializeCompanies();
    return Storage.updateItem(STORAGE_KEY, 'companyId', companyId, updates);
  }

  function deleteCompany(companyId) {
    initializeCompanies();
    return Storage.deleteItem(STORAGE_KEY, 'companyId', companyId);
  }

  /**
   * Safely populates a company avatar element using either an image URL or gradient + initials.
   */
  function renderCompanyAvatar(container, companyLogo, companyName) {
    if (!container) return;
    container.textContent = '';

    var fallbackText = (companyName || 'JS')
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map(function (word) {
        return word.charAt(0).toUpperCase();
      })
      .join('');

    if (companyLogo && typeof companyLogo === 'object') {
      if (companyLogo.background) {
        container.style.background = companyLogo.background;
      }
      container.textContent = companyLogo.text || fallbackText || 'JS';
      return;
    }

    if (typeof companyLogo === 'string' && /^(https?:\/\/|data:image\/|assets\/)/i.test(companyLogo.trim())) {
      var img = container.ownerDocument.createElement('img');
      img.src = companyLogo.trim();
      img.alt = (companyName || 'Company') + ' logo';
      img.style.width = '100%';
      img.style.height = '100%';
      img.style.objectFit = 'cover';
      img.style.borderRadius = 'inherit';
      container.style.background = 'var(--color-slate-100)';
      container.appendChild(img);
      return;
    }

    container.style.background = 'linear-gradient(135deg, #4f46e5, #6366f1)';
    container.textContent = (typeof companyLogo === 'string' && companyLogo.trim()) || fallbackText || 'JS';
  }

  var api = {
    STORAGE_KEY: STORAGE_KEY,
    INITIAL_COMPANIES: INITIAL_COMPANIES,
    initializeCompanies: initializeCompanies,
    getAllCompanies: getAllCompanies,
    getCompanyById: getCompanyById,
    addCompany: addCompany,
    updateCompany: updateCompany,
    deleteCompany: deleteCompany,
    renderCompanyAvatar: renderCompanyAvatar
  };

  JobSphere.companies = api;

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
})(typeof window !== 'undefined' ? window : globalThis);

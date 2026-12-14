/**
 * JobSphere - Jobs Data & CRUD Operations Module
 * Manages job postings in Local Storage, maintains relational companyId links,
 * handles saved/bookmarked job state, and formats dates and salary ranges.
 */
(function (root) {
  'use strict';

  var Storage =
    (root.JobSphere && root.JobSphere.storage) ||
    (typeof require === 'function' ? require('./storage.js') : null);

  var JobSphere = (root.JobSphere = root.JobSphere || {});
  var STORAGE_KEY = 'jobsphere_jobs';
  var SAVED_KEY = 'jobsphere_saved_jobs';

  var INITIAL_JOBS = [
    {
      jobId: 'JOB001',
      jobTitle: 'Staff Distributed Systems Engineer (Go / Kafka)',
      companyId: 'COMP001',
      companyName: 'Datadog',
      companyLogo: {
        text: 'DD',
        background: 'linear-gradient(135deg, #6366f1, #4f46e5)'
      },
      jobLocation: 'Bengaluru / Remote',
      jobType: 'Remote',
      workplace: 'remote',
      experience: '6-9 years',
      experienceLevel: 'lead',
      salary: '₹35,00,000 – ₹50,00,000 / yr',
      salaryMinLpa: 35,
      salaryMaxLpa: 50,
      jobDescription:
        'Architect and optimize real-time streaming telemetry pipelines ingesting over 50 trillion metrics daily. You will lead core storage engine performance initiatives, design backpressure-resilient Kafka ingestion tiers, and partner with product engineering squads across continents to sustain sub-second query latency at extreme scale.',
      responsibilities: [
        'Design and scale high-throughput Go microservices processing millions of events per second',
        'Optimize Apache Kafka partitioning, consumer rebalancing, and zero-copy storage tiers',
        'Author technical RFCs and mentor senior engineers on distributed consensus and fault tolerance',
        'Establish SLOs, automated chaos testing, and multi-region failover drills on Kubernetes',
        'Collaborate with product managers to define telemetry retention and query acceleration roadmaps'
      ],
      requiredSkills: ['Go', 'Apache Kafka', 'Kubernetes', 'Distributed Systems', 'PostgreSQL'],
      softSkills: ['Technical Mentorship', 'Architecture RFC Writing', 'Cross-Timezone Collaboration', 'Incident Leadership'],
      qualifications: [
        'B.Tech / B.E. or M.Tech in Computer Science, Distributed Computing, or equivalent practical experience',
        '6+ years building production distributed backends in Go, Rust, or Java',
        'Proven track record running large-scale Kafka or high-volume streaming pipelines in production'
      ],
      benefits: [
        'Annual ₹1,20,000 home office & learning stipend',
        'Datadog equity grants (RSUs) + performance bonus',
        'Comprehensive family health, dental, and mental wellness insurance',
        'Flexible PTO and global engineering summits'
      ],
      postedDate: '2026-12-14T12:00:00Z',
      applicationDeadline: '2027-01-31',
      vacancies: 2,
      jobCategory: 'Backend Engineering',
      badgeHighlight: 'Featured',
      applicationLink: 'job-details.html?jobId=JOB001#apply'
    },
    {
      jobId: 'JOB002',
      jobTitle: 'Senior Full Stack Developer (React, TypeScript & Java)',
      companyId: 'COMP002',
      companyName: 'Stripe',
      companyLogo: {
        text: 'ST',
        background: 'linear-gradient(135deg, #0ea5e9, #0284c7)'
      },
      jobLocation: 'Bengaluru / Hyderabad',
      jobType: 'Full-Time',
      workplace: 'remote',
      experience: '5-8 years',
      experienceLevel: 'senior',
      salary: '₹28,00,000 – ₹42,00,000 / yr',
      salaryMinLpa: 28,
      salaryMaxLpa: 42,
      jobDescription:
        'Build next-generation developer tooling and merchant onboarding interfaces for global banking APIs. You will own end-to-end product slices spanning accessible React and TypeScript dashboards down to idempotent Java and Spring Boot financial orchestration services.',
      responsibilities: [
        'Architect modular TypeScript and React interfaces used by millions of merchants worldwide',
        'Design idempotent, auditable REST APIs in Java and Spring Boot for global payouts',
        'Partner with design systems and security teams to enforce strict accessibility and PCI compliance',
        'Improve frontend Web Vitals, bundle splitting, and end-to-end observability across checkout flows',
        'Review PRs thoughtfully and uphold Stripe engineering quality standards'
      ],
      requiredSkills: ['TypeScript', 'React', 'Java', 'Spring Boot', 'REST APIs'],
      softSkills: ['Product Thinking', 'Clear Written Communication', 'User Empathy', 'Ownership Mindset'],
      qualifications: [
        'Bachelor’s degree in Computer Science or equivalent industry track record',
        '5+ years delivering full-stack web applications with React/TypeScript and JVM or Go backends',
        'Strong understanding of relational database transactions, API versioning, and web security'
      ],
      benefits: [
        'Competitive base salary + annual Stripe equity refreshers',
        'Remote-friendly hybrid stipend and ergonomic office allowance',
        'Comprehensive health coverage and 16+ weeks paid parental leave',
        'Annual conference and technical book reimbursement'
      ],
      postedDate: '2026-12-14T10:00:00Z',
      applicationDeadline: '2027-02-10',
      vacancies: 3,
      jobCategory: 'Full Stack Development',
      badgeHighlight: '',
      applicationLink: 'job-details.html?jobId=JOB002#apply'
    },
    {
      jobId: 'JOB003',
      jobTitle: 'Lead Site Reliability Engineer & Kubernetes Architect',
      companyId: 'COMP003',
      companyName: 'Snowflake',
      companyLogo: {
        text: 'SF',
        background: 'linear-gradient(135deg, #10b981, #059669)'
      },
      jobLocation: 'Pune / Remote',
      jobType: 'Remote',
      workplace: 'remote',
      experience: '7-10 years',
      experienceLevel: 'lead',
      salary: '₹42,00,000 – ₹60,00,000 / yr',
      salaryMinLpa: 42,
      salaryMaxLpa: 60,
      jobDescription:
        'Lead multi-region Kubernetes clusters across AWS and GCP supporting petabyte-scale analytical workloads. You will shape Snowflake’s global control-plane reliability strategy, automate zero-downtime cluster upgrades with Terraform, and eliminate toil through self-healing platform automation.',
      responsibilities: [
        'Own production uptime and capacity planning across multi-cloud Kubernetes control planes',
        'Design declarative Terraform and GitOps pipelines for deterministic global cluster rollouts',
        'Build automated anomaly detection and Prometheus/OpenTelemetry alerting frameworks',
        'Lead high-severity incident response, root-cause analyses, and reliability architecture reviews',
        'Mentor SRE engineers across Pune and US hubs on Linux networking and container security'
      ],
      requiredSkills: ['Kubernetes', 'Terraform', 'AWS', 'GCP', 'Prometheus'],
      softSkills: ['Calm Incident Command', 'Cross-Team Alignment', 'Strategic Planning', 'Coaching'],
      qualifications: [
        'B.E./B.Tech or M.S. in Computer Science or related systems discipline',
        '7+ years in SRE, Cloud Infrastructure, or Production Engineering roles at scale',
        'Deep familiarity with Kubernetes internals, eBPF/Cilium networking, and IaC security'
      ],
      benefits: [
        'Top-decile salary band + RSU equity ownership',
        'Employee Stock Purchase Plan (ESPP) and retirement matching',
        'Cloud certification & continuous learning sponsorship',
        'Flexible PTO and comprehensive family medical cover'
      ],
      postedDate: '2026-12-14T08:00:00Z',
      applicationDeadline: '2027-01-25',
      vacancies: 1,
      jobCategory: 'DevOps & Cloud Infra',
      badgeHighlight: 'Urgent',
      applicationLink: 'job-details.html?jobId=JOB003#apply'
    },
    {
      jobId: 'JOB004',
      jobTitle: 'Senior Platform Engineer (Java 21, Spring Boot & PostgreSQL)',
      companyId: 'COMP004',
      companyName: 'Vercel',
      companyLogo: {
        text: 'VC',
        background: 'linear-gradient(135deg, #1e293b, #0f172a)'
      },
      jobLocation: 'Remote (India / Global)',
      jobType: 'Remote',
      workplace: 'remote',
      experience: '4-7 years',
      experienceLevel: 'senior',
      salary: '₹25,00,000 – ₹36,00,000 / yr',
      salaryMinLpa: 25,
      salaryMaxLpa: 36,
      jobDescription:
        'Scale enterprise usage-metering, billing, and deployment telemetry systems powering millions of edge invocations per minute. You will design performant PostgreSQL schemas, leverage Java 21 virtual threads, and implement deterministic transactional billing pipelines.',
      responsibilities: [
        'Architect high-concurrency usage ingestion and billing engines using Java 21 and Spring Boot 3',
        'Optimize PostgreSQL indexing, partitioning, and connection pooling with Redis caching',
        'Build resilient webhook delivery queues and idempotent reconciliation jobs',
        'Collaborate asynchronously with edge runtime engineers across global time zones',
        'Instrument end-to-end tracing and automated integration tests in CI/CD pipelines'
      ],
      requiredSkills: ['Java 21', 'Spring Boot 3', 'PostgreSQL', 'Redis', 'Docker'],
      softSkills: ['Async Communication', 'Self-Direction', 'Pragmatic Problem Solving', 'Documentation Craft'],
      qualifications: [
        'Bachelor’s degree in Software Engineering, CS, or equivalent hands-on backend expertise',
        '4+ years building high-throughput transactional services with Java/Spring and PostgreSQL',
        'Strong command of SQL query tuning, ACID isolation levels, and containerized deployments'
      ],
      benefits: [
        '100% remote global culture with co-working stipend',
        'MacBook Pro & home workstation budget',
        'Unlimited PTO with mandatory rest minimums',
        'Full health insurance & open-source contribution grants'
      ],
      postedDate: '2026-12-14T06:00:00Z',
      applicationDeadline: '2027-02-15',
      vacancies: 2,
      jobCategory: 'Backend Engineering',
      badgeHighlight: '',
      applicationLink: 'job-details.html?jobId=JOB004#apply'
    },
    {
      jobId: 'JOB005',
      jobTitle: 'Staff AI/ML Infrastructure Engineer (PyTorch, Ray & Rust)',
      companyId: 'COMP005',
      companyName: 'Figma',
      companyLogo: {
        text: 'FG',
        background: 'linear-gradient(135deg, #ec4899, #db2777)'
      },
      jobLocation: 'Bengaluru / Hybrid',
      jobType: 'Full-Time',
      workplace: 'hybrid',
      experience: '6-9 years',
      experienceLevel: 'lead',
      salary: '₹38,00,000 – ₹55,00,000 / yr',
      salaryMinLpa: 38,
      salaryMaxLpa: 55,
      jobDescription:
        'Develop high-throughput GPU serving infrastructure powering collaborative generative design features inside Figma. You will optimize model quantization, multi-node Ray training clusters, and low-latency Rust inference gateways serving millions of designers in real time.',
      responsibilities: [
        'Architect low-latency GPU inference clusters using PyTorch, TensorRT, and Triton',
        'Scale distributed fine-tuning and evaluation pipelines on Ray across heterogeneous GPUs',
        'Build high-performance Rust request routers and dynamic batching middleware',
        'Collaborate closely with applied ML researchers to cut inference P99 latency by 40%+',
        'Drive cost-efficiency telemetry and GPU utilization dashboards across AI workloads'
      ],
      requiredSkills: ['Python', 'PyTorch', 'Rust', 'CUDA', 'Ray'],
      softSkills: ['Research-to-Prod Translation', 'Technical Leadership', 'Creative Collaboration', 'Clarity Under Ambiguity'],
      qualifications: [
        'B.Tech/M.Tech or Ph.D. in Computer Science, Machine Learning Systems, or equivalent experience',
        '6+ years in ML infrastructure, distributed GPU systems, or high-performance systems programming',
        'Deep understanding of CUDA scheduling, tensor parallelism, and inference optimization'
      ],
      benefits: [
        'Comprehensive health, mental wellness, and family benefits',
        'Annual creative studio & technical learning stipend',
        'Meaningful Figma equity + Maker Weeks innovation sprints',
        'Hybrid studio workspace in Bengaluru with catered meals'
      ],
      postedDate: '2026-12-14T02:00:00Z',
      applicationDeadline: '2027-02-20',
      vacancies: 2,
      jobCategory: 'AI, ML & Data Science',
      badgeHighlight: '',
      applicationLink: 'job-details.html?jobId=JOB005#apply'
    },
    {
      jobId: 'JOB006',
      jobTitle: 'Senior Frontend Engineer (WebAssembly, CSS Architecture & React)',
      companyId: 'COMP006',
      companyName: 'Linear',
      companyLogo: {
        text: 'LN',
        background: 'linear-gradient(135deg, #8b5cf6, #7c3aed)'
      },
      jobLocation: 'Remote Worldwide',
      jobType: 'Remote',
      workplace: 'remote',
      experience: '5-8 years',
      experienceLevel: 'senior',
      salary: '₹26,00,000 – ₹38,00,000 / yr',
      salaryMinLpa: 26,
      salaryMaxLpa: 38,
      jobDescription:
        'Shape the gold standard in web application performance and keyboard navigation ergonomics. At Linear, you will work on our local-first IndexedDB sync engine, precision CSS layout systems, and sub-frame-budget React views that feel instantaneous on every keystroke.',
      responsibilities: [
        'Engineer ultra-responsive UI views maintaining 60fps interaction budgets across huge workspaces',
        'Evolve our client-side sync engine leveraging IndexedDB and WebAssembly modules',
        'Craft accessible keyboard-first command palettes, drag interactions, and design tokens',
        'Profile browser rendering bottlenecks, layout thrashing, and memory footprints',
        'Collaborate directly with product designers on interaction polish without handoff friction'
      ],
      requiredSkills: ['TypeScript', 'React', 'WebAssembly', 'CSS3', 'IndexedDB'],
      softSkills: ['Design Craftsmanship', 'Autonomous Execution', 'Attention to Micro-Detail', 'Async Clarity'],
      qualifications: [
        'Bachelor’s degree or equivalent portfolio demonstrating exceptional frontend engineering',
        '5+ years building complex, state-heavy single-page web applications',
        'Deep mastery of DOM rendering lifecycles, browser profiling tools, and modern CSS'
      ],
      benefits: [
        '100% remote freedom with transparent top-of-market pay and equity',
        'Flagship hardware & bespoke home office allowance',
        'Bi-annual international team offsites',
        '30+ paid vacation days + year-end recharge break'
      ],
      postedDate: '2026-12-13T18:00:00Z',
      applicationDeadline: '2027-02-28',
      vacancies: 2,
      jobCategory: 'Frontend & UI',
      badgeHighlight: '',
      applicationLink: 'job-details.html?jobId=JOB006#apply'
    },
    {
      jobId: 'JOB007',
      jobTitle: 'Backend Engineer – Payments Core (Java, Spring Boot & Kafka)',
      companyId: 'COMP007',
      companyName: 'Razorpay',
      companyLogo: {
        text: 'RP',
        background: 'linear-gradient(135deg, #2563eb, #1d4ed8)'
      },
      jobLocation: 'Bengaluru, KA',
      jobType: 'Full-Time',
      workplace: 'hybrid',
      experience: '3-5 years',
      experienceLevel: 'mid',
      salary: '₹22,00,000 – ₹32,00,000 / yr',
      salaryMinLpa: 22,
      salaryMaxLpa: 32,
      jobDescription:
        'Build fault-tolerant payment orchestration and double-entry ledger microservices powering millions of daily UPI and card transactions across India. You will solve high-concurrency consistency challenges and drive 99.99% transaction success rates.',
      responsibilities: [
        'Develop resilient Java and Spring Boot services handling peak festive-sale payment spikes',
        'Implement idempotent state machines, saga workflows, and real-time Kafka settlement streams',
        'Collaborate with bank integration and risk teams to cut gateway latency',
        'Write thorough unit, contract, and load tests before every production rollout'
      ],
      requiredSkills: ['Java', 'Spring Boot', 'MySQL', 'Apache Kafka', 'Microservices'],
      softSkills: ['Analytical Debugging', 'Ownership', 'Team Collaboration', 'High Accountability'],
      qualifications: [
        'B.E./B.Tech in Computer Science or MCA with strong data structures & systems fundamentals',
        '3–5 years building scalable backend systems in Java or Go',
        'Hands-on experience with relational databases, distributed locks, and message brokers'
      ],
      benefits: [
        'ESOP wealth-creation plan and competitive cash compensation',
        'Comprehensive medical insurance including parents',
        'No-meeting focus Wednesdays & annual upskilling budget',
        'Relocation support to Bengaluru campus'
      ],
      postedDate: '2026-12-12T10:00:00Z',
      applicationDeadline: '2027-01-28',
      vacancies: 4,
      jobCategory: 'Backend Engineering',
      badgeHighlight: '',
      applicationLink: 'job-details.html?jobId=JOB007#apply'
    },
    {
      jobId: 'JOB008',
      jobTitle: 'Software Engineering Intern – Frontend & Design Systems',
      companyId: 'COMP008',
      companyName: 'Postman',
      companyLogo: {
        text: 'PM',
        background: 'linear-gradient(135deg, #f97316, #ea580c)'
      },
      jobLocation: 'Bengaluru, KA',
      jobType: 'Internship',
      workplace: 'onsite',
      experience: '0-1 years',
      experienceLevel: 'entry',
      salary: '₹6,00,000 – ₹8,40,000 / yr',
      salaryMinLpa: 6,
      salaryMaxLpa: 8.4,
      jobDescription:
        'Join Postman’s Design Systems & API Workbench team as a 6-month Software Engineering Intern in Bengaluru. You will build accessible reusable UI components, interactive JSON/GraphQL editors, and automated visual regression tests alongside senior staff mentors, with a direct path to a pre-placement full-time offer.',
      responsibilities: [
        'Build accessible UI primitives in React, TypeScript, and modern CSS with full keyboard support',
        'Write unit and component tests using Playwright and Testing Library',
        'Document component APIs and usage guidelines in our internal Storybook portal',
        'Participate in weekly design critiques, sprint demos, and engineering mentorship sessions'
      ],
      requiredSkills: ['HTML5', 'CSS3', 'JavaScript', 'React', 'Git'],
      softSkills: ['Curiosity to Learn', 'Receptiveness to Feedback', 'Clear Communication', 'Team Spirit'],
      qualifications: [
        'Final-year student or recent graduate in MCA, B.Tech/B.E., or M.Sc. Computer Science',
        'Solid grasp of semantic HTML, CSS Grid/Flexbox, and JavaScript DOM fundamentals',
        'Personal projects, open-source PRs, or hackathon builds demonstrating frontend craftsmanship'
      ],
      benefits: [
        'Competitive ₹50k–₹70k/month equivalent stipend + PPO conversion track',
        'Dedicated 1:1 senior engineering mentor throughout the internship',
        'MacBook Pro provided + free meals and commuter pass in Bengaluru',
        'Health insurance and Postman Hackathon participation'
      ],
      postedDate: '2026-12-11T09:00:00Z',
      applicationDeadline: '2027-01-20',
      vacancies: 5,
      jobCategory: 'Frontend & UI',
      badgeHighlight: 'PPO Track',
      applicationLink: 'job-details.html?jobId=JOB008#apply'
    },
    {
      jobId: 'JOB009',
      jobTitle: 'Cloud Security & DevOps Specialist',
      companyId: 'COMP002',
      companyName: 'Stripe',
      companyLogo: {
        text: 'ST',
        background: 'linear-gradient(135deg, #0ea5e9, #0284c7)'
      },
      jobLocation: 'Hyderabad, TS',
      jobType: 'Full-Time',
      workplace: 'hybrid',
      experience: '3-5 years',
      experienceLevel: 'mid',
      salary: '₹24,00,000 – ₹34,00,000 / yr',
      salaryMinLpa: 24,
      salaryMaxLpa: 34,
      jobDescription:
        'Harden Stripe’s cloud infrastructure and CI/CD delivery pipelines across AWS workloads. You will build automated policy-as-code guardrails, secret rotation engines, and container vulnerability scanners that keep developer velocity high while maintaining bank-grade security.',
      responsibilities: [
        'Implement OPA/Gatekeeper policy-as-code checks across Kubernetes and Terraform workflows',
        'Automate IAM least-privilege auditing, KMS key rotation, and workload identity federation',
        'Partner with product teams to remediate supply-chain and runtime security findings quickly',
        'Maintain hardened golden container base images and SBOM attestation pipelines'
      ],
      requiredSkills: ['AWS', 'Terraform', 'Docker', 'Kubernetes', 'Python'],
      softSkills: ['Security-First Thinking', 'Collaborative Problem Solving', 'Clear Writing', 'Empathy'],
      qualifications: [
        'Bachelor’s degree in Computer Science, Information Security, or equivalent experience',
        '3–5 years securing AWS cloud infrastructure and automating CI/CD security checks',
        'Experience with Linux internals, TLS/PKI, and Infrastructure-as-Code tooling'
      ],
      benefits: [
        'Base salary + Stripe equity package and wellness stipend',
        'Hybrid office flexibility in Hyderabad with ergonomic allowance',
        'Comprehensive family health & dental plans',
        'Conference sponsorship for security and cloud events'
      ],
      postedDate: '2026-12-10T12:00:00Z',
      applicationDeadline: '2027-02-05',
      vacancies: 2,
      jobCategory: 'DevOps & Cloud Infra',
      badgeHighlight: '',
      applicationLink: 'job-details.html?jobId=JOB009#apply'
    },
    {
      jobId: 'JOB010',
      jobTitle: 'Part-Time Technical Documentation & API Developer Advocate',
      companyId: 'COMP007',
      companyName: 'Razorpay',
      companyLogo: {
        text: 'RP',
        background: 'linear-gradient(135deg, #2563eb, #1d4ed8)'
      },
      jobLocation: 'Mumbai, MH / Remote',
      jobType: 'Part-Time',
      workplace: 'remote',
      experience: '2-4 years',
      experienceLevel: 'mid',
      salary: '₹12,00,000 – ₹16,00,000 / yr',
      salaryMinLpa: 12,
      salaryMaxLpa: 16,
      jobDescription:
        'Work a flexible 20–25 hour weekly schedule crafting interactive API reference guides, sample full-stack starter repositories, and developer onboarding walkthroughs for Razorpay’s SDKs and webhook integrations.',
      responsibilities: [
        'Author clear OpenAPI specifications, quickstart tutorials, and runnable code sandboxes',
        'Maintain official Node.js, Java, and React sample integration apps on GitHub',
        'Gather friction logs from external developers and propose DX improvements to SDK teams',
        'Record concise technical walkthroughs and review community pull requests'
      ],
      requiredSkills: ['REST APIs', 'JavaScript', 'Node.js', 'OpenAPI', 'Technical Writing'],
      softSkills: ['Exceptional Writing', 'Developer Empathy', 'Self-Management', 'Teaching Ability'],
      qualifications: [
        'Bachelor’s or Master’s degree in CS/IT or proven developer advocacy portfolio',
        '2+ years writing production web integrations and developer documentation',
        'Ability to read and debug code samples across JavaScript, Python, and Java'
      ],
      benefits: [
        'Flexible 20–25 hrs/week schedule compatible with independent projects',
        'Home workspace & high-speed internet reimbursement',
        'Pro-rated wellness stipend and learning budget',
        'Access to Razorpay engineering workshops and conferences'
      ],
      postedDate: '2026-12-09T14:00:00Z',
      applicationDeadline: '2027-01-29',
      vacancies: 1,
      jobCategory: 'Full Stack Development',
      badgeHighlight: 'Flexible Hours',
      applicationLink: 'job-details.html?jobId=JOB010#apply'
    },
    {
      jobId: 'JOB011',
      jobTitle: 'Junior Data & ML Engineering Associate',
      companyId: 'COMP001',
      companyName: 'Datadog',
      companyLogo: {
        text: 'DD',
        background: 'linear-gradient(135deg, #6366f1, #4f46e5)'
      },
      jobLocation: 'Delhi NCR / Gurgaon',
      jobType: 'Full-Time',
      workplace: 'onsite',
      experience: '0-2 years',
      experienceLevel: 'entry',
      salary: '₹14,00,000 – ₹20,00,000 / yr',
      salaryMinLpa: 14,
      salaryMaxLpa: 20,
      jobDescription:
        'Kickstart your ML engineering career building anomaly-detection data pipelines and feature stores that surface infrastructure outages before customers notice. You will partner closely with senior data scientists to turn notebook prototypes into tested Python and SQL pipelines.',
      responsibilities: [
        'Build clean ETL workflows using Python, Apache Spark, and PostgreSQL',
        'Automate data quality validation, schema drift alerts, and model evaluation metrics',
        'Deploy containerized batch and streaming scoring jobs on Kubernetes',
        'Document datasets and present weekly experiment findings to applied AI teammates'
      ],
      requiredSkills: ['Python', 'SQL', 'Scikit-Learn', 'PostgreSQL', 'Docker'],
      softSkills: ['Structured Thinking', 'Curiosity', 'Collaborative Attitude', 'Attention to Data Quality'],
      qualifications: [
        'B.Tech, B.E., or MCA in Computer Science, Data Science, or Mathematics (0–2 years experience)',
        'Strong Python and SQL problem-solving skills with familiarity in pandas or Spark',
        'Academic or internship experience training and evaluating machine learning models'
      ],
      benefits: [
        'Full health, dental, and mental wellness insurance from day one',
        'Datadog equity grants + structured onboarding mentorship',
        'Annual learning stipend for ML courses & certifications',
        'Catered Gurgaon office meals & commuter benefits'
      ],
      postedDate: '2026-12-08T10:00:00Z',
      applicationDeadline: '2027-02-12',
      vacancies: 3,
      jobCategory: 'AI, ML & Data Science',
      badgeHighlight: '',
      applicationLink: 'job-details.html?jobId=JOB011#apply'
    },
    {
      jobId: 'JOB012',
      jobTitle: 'Full Stack Product Engineer (TypeScript, React & GraphQL)',
      companyId: 'COMP008',
      companyName: 'Postman',
      companyLogo: {
        text: 'PM',
        background: 'linear-gradient(135deg, #f97316, #ea580c)'
      },
      jobLocation: 'San Francisco, CA / London, UK',
      jobType: 'Full-Time',
      workplace: 'onsite',
      experience: '3-5 years',
      experienceLevel: 'mid',
      salary: '₹30,00,000 – ₹44,00,000 / yr',
      salaryMinLpa: 30,
      salaryMaxLpa: 44,
      jobDescription:
        'Build collaborative API workspace features used daily by millions of engineering teams in San Francisco and London. You will own full-stack feature delivery across React state synchronization, GraphQL federation APIs, and real-time collaborative workspaces.',
      responsibilities: [
        'Deliver end-to-end collaborative workspace features with React, TypeScript, and GraphQL',
        'Design real-time presence and conflict-free workspace sync endpoints',
        'Optimize client rendering performance and server-side query caching',
        'Partner with developer-experience researchers to simplify onboarding for enterprise teams'
      ],
      requiredSkills: ['TypeScript', 'React', 'GraphQL', 'Node.js', 'PostgreSQL'],
      softSkills: ['Product Craft', 'Cross-Functional Teamwork', 'User-Centric Mindset', 'Clear Communication'],
      qualifications: [
        'Bachelor’s degree in Computer Science or equivalent industry experience',
        '3–5 years building SaaS web products with TypeScript, React, and modern API architectures',
        'Experience profiling GraphQL APIs and writing automated E2E tests'
      ],
      benefits: [
        'Competitive global compensation + Postman equity package',
        'Comprehensive health insurance & wellness stipend',
        'Modern SF and London office perks + hybrid flexibility',
        'Learning & open-source contribution budget'
      ],
      postedDate: '2026-12-07T16:00:00Z',
      applicationDeadline: '2027-02-22',
      vacancies: 2,
      jobCategory: 'Full Stack Development',
      badgeHighlight: '',
      applicationLink: 'job-details.html?jobId=JOB012#apply'
    }
  ];

  function initializeJobs() {
    Storage.initStorageIfMissing(SAVED_KEY, []);
    return Storage.initStorageIfMissing(STORAGE_KEY, INITIAL_JOBS);
  }

  function getAllJobs() {
    initializeJobs();
    return Storage.getAllItems(STORAGE_KEY);
  }

  function getJobById(jobId) {
    initializeJobs();
    return Storage.getItemById(STORAGE_KEY, 'jobId', jobId);
  }

  function getJobsByCompanyId(companyId) {
    if (!companyId) return [];
    return getAllJobs().filter(function (job) {
      return job && job.companyId === companyId;
    });
  }

  function addJob(job) {
    initializeJobs();
    return Storage.createItem(STORAGE_KEY, job, 'jobId');
  }

  function updateJob(jobId, updates) {
    initializeJobs();
    return Storage.updateItem(STORAGE_KEY, 'jobId', jobId, updates);
  }

  function deleteJob(jobId) {
    initializeJobs();
    return Storage.deleteItem(STORAGE_KEY, 'jobId', jobId);
  }

  function getSavedJobIds() {
    initializeJobs();
    var saved = Storage.readStorage(SAVED_KEY, []);
    return Array.isArray(saved) ? saved : [];
  }

  function isJobSaved(jobId) {
    return getSavedJobIds().indexOf(jobId) !== -1;
  }

  function toggleSavedJob(jobId) {
    if (!jobId) return false;
    var saved = getSavedJobIds();
    var idx = saved.indexOf(jobId);
    var nowSaved;
    if (idx === -1) {
      saved.push(jobId);
      nowSaved = true;
    } else {
      saved.splice(idx, 1);
      nowSaved = false;
    }
    Storage.writeStorage(SAVED_KEY, saved);
    return nowSaved;
  }

  /**
   * Extracts a comparable max salary in LPA (INR Lakhs Per Annum) for filtering/sorting.
   * Works cleanly for both seeded jobs (salaryMaxLpa) and custom jobs added in Local Storage.
   */
  function extractSalaryLpa(job) {
    if (!job) return { min: 0, max: 0 };
    if (typeof job.salaryMaxLpa === 'number' && typeof job.salaryMinLpa === 'number') {
      return { min: job.salaryMinLpa, max: job.salaryMaxLpa };
    }
    var raw = String(job.salary || '');
    var matches = raw.match(/[\d,]+(?:\.\d+)?/g);
    if (!matches || !matches.length) return { min: 0, max: 0 };

    var nums = matches
      .map(function (m) {
        return parseFloat(m.replace(/,/g, ''));
      })
      .filter(function (n) {
        return !isNaN(n);
      })
      .map(function (n) {
        // Convert full INR figures (e.g. 35,00,000) into LPA (35)
        return n >= 10000 ? n / 100000 : n;
      });

    if (!nums.length) return { min: 0, max: 0 };
    return {
      min: nums[0],
      max: nums.length > 1 ? nums[nums.length - 1] : nums[0]
    };
  }

  /**
   * Maps job.experience text ("6-9 years") or explicit experienceLevel to canonical keys.
   */
  function getExperienceBucket(job) {
    if (!job) return 'mid';
    if (job.experienceLevel) return job.experienceLevel;
    var expStr = String(job.experience || '').toLowerCase();
    if (/intern|entry|junior|0\s*-\s*[12]/.test(expStr)) return 'entry';
    var numMatch = expStr.match(/(\d+)/);
    var yrs = numMatch ? parseInt(numMatch[1], 10) : 3;
    if (yrs <= 2) return 'entry';
    if (yrs <= 4) return 'mid';
    if (yrs <= 6) return 'senior';
    return 'lead';
  }

  /**
   * Maps job.jobCategory text to sidebar checkbox value ('backend', 'frontend', 'fullstack', 'devops', 'aiml').
   */
  function getCategoryKey(category) {
    var val = String(category || '').toLowerCase();
    if (val.indexOf('backend') !== -1) return 'backend';
    if (val.indexOf('frontend') !== -1 || val.indexOf('ui') !== -1) return 'frontend';
    if (val.indexOf('full stack') !== -1 || val.indexOf('fullstack') !== -1) return 'fullstack';
    if (val.indexOf('devops') !== -1 || val.indexOf('cloud') !== -1 || val.indexOf('sre') !== -1) return 'devops';
    if (val.indexOf('ai') !== -1 || val.indexOf('ml') !== -1 || val.indexOf('data') !== -1) return 'aiml';
    return val;
  }

  /**
   * Maps job workplace policy ('remote', 'hybrid', 'onsite').
   */
  function getWorkplaceKey(job) {
    if (!job) return 'onsite';
    if (job.workplace) return String(job.workplace).toLowerCase();
    var combined = (String(job.jobType || '') + ' ' + String(job.jobLocation || '')).toLowerCase();
    if (combined.indexOf('hybrid') !== -1) return 'hybrid';
    if (combined.indexOf('remote') !== -1) return 'remote';
    return 'onsite';
  }

  function formatDate(dateStr) {
    if (!dateStr) return 'N/A';
    var date = new Date(dateStr);
    if (isNaN(date.getTime())) return String(dateStr);
    return date.toLocaleDateString('en-IN', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  }

  function formatRelativePosted(dateStr, nowMs) {
    if (!dateStr) return 'Recently posted';
    var date = new Date(dateStr);
    if (isNaN(date.getTime())) return String(dateStr);
    var ref = typeof nowMs === 'number' ? nowMs : Date.now();
    var diffHours = Math.max(1, Math.round((ref - date.getTime()) / (1000 * 60 * 60)));
    if (diffHours < 24) {
      return 'Posted ' + diffHours + (diffHours === 1 ? ' hour ago' : ' hours ago');
    }
    var diffDays = Math.round(diffHours / 24);
    if (diffDays === 1) return 'Posted 1 day ago';
    if (diffDays < 30) return 'Posted ' + diffDays + ' days ago';
    return 'Posted on ' + formatDate(dateStr);
  }

  function createSvgIcon(doc, className, viewBox, paths, attrs) {
    var svgNS = 'http://www.w3.org/2000/svg';
    var svg = doc.createElementNS(svgNS, 'svg');
    if (className) svg.setAttribute('class', className);
    svg.setAttribute('viewBox', viewBox);
    svg.setAttribute('aria-hidden', 'true');
    if (attrs) {
      Object.keys(attrs).forEach(function (k) {
        svg.setAttribute(k, attrs[k]);
      });
    }
    paths.forEach(function (def) {
      var el = doc.createElementNS(svgNS, def.tag);
      Object.keys(def.attrs).forEach(function (k) {
        el.setAttribute(k, def.attrs[k]);
      });
      svg.appendChild(el);
    });
    return svg;
  }

  /**
   * Builds a safe, interactive .job-card DOM element matching JobSphere's existing UI.
   */
  function renderJobCard(doc, job, options) {
    var opts = options || {};
    var Companies = root.JobSphere && root.JobSphere.companies;
    var Applications = root.JobSphere && root.JobSphere.applications;
    var jobUrl = 'job-details.html?jobId=' + encodeURIComponent(job.jobId);
    var companyUrl = 'company-details.html?companyId=' + encodeURIComponent(job.companyId);

    var article = doc.createElement('article');
    article.className = 'job-card job-card-interactive';
    article.setAttribute('data-job-id', job.jobId);

    // Header
    var header = doc.createElement('div');
    header.className = 'job-card-header';

    var companyDetails = doc.createElement('div');
    companyDetails.className = 'job-company-details';

    var avatarLink = doc.createElement('a');
    avatarLink.href = companyUrl;
    avatarLink.className = 'company-avatar';
    avatarLink.setAttribute('aria-label', 'View ' + job.companyName + ' company profile');
    if (Companies && Companies.renderCompanyAvatar) {
      Companies.renderCompanyAvatar(avatarLink, job.companyLogo, job.companyName);
    } else {
      avatarLink.textContent = (job.companyName || 'JS').slice(0, 2).toUpperCase();
    }

    var metaBlock = doc.createElement('div');
    metaBlock.className = 'company-meta-block';

    var companyRow = doc.createElement('div');
    companyRow.className = 'company-name-row';

    var companyLink = doc.createElement('a');
    companyLink.href = companyUrl;
    companyLink.className = 'company-title company-profile-link';
    companyLink.textContent = job.companyName;

    var verifiedIcon = createSvgIcon(
      doc,
      'verified-icon',
      '0 0 24 24',
      [
        {
          tag: 'path',
          attrs: {
            d: 'M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z'
          }
        }
      ],
      { fill: 'currentColor' }
    );

    companyRow.appendChild(companyLink);
    companyRow.appendChild(verifiedIcon);

    var titleHeading = doc.createElement('h3');
    titleHeading.className = 'job-title-link';
    var titleLink = doc.createElement('a');
    titleLink.href = jobUrl;
    titleLink.textContent = job.jobTitle;
    titleHeading.appendChild(titleLink);

    metaBlock.appendChild(companyRow);
    metaBlock.appendChild(titleHeading);

    companyDetails.appendChild(avatarLink);
    companyDetails.appendChild(metaBlock);

    // Bookmark toggle
    var bookmarkWrap = doc.createElement('div');
    bookmarkWrap.className = 'bookmark-wrapper';
    var checkboxId = (opts.idPrefix || 'save-job-') + job.jobId;
    var bookmarkInput = doc.createElement('input');
    bookmarkInput.type = 'checkbox';
    bookmarkInput.id = checkboxId;
    bookmarkInput.className = 'bookmark-native';
    bookmarkInput.checked = isJobSaved(job.jobId);
    bookmarkInput.setAttribute('aria-label', 'Save ' + job.jobTitle);

    bookmarkInput.addEventListener('change', function () {
      var saved = toggleSavedJob(job.jobId);
      bookmarkInput.checked = saved;
      if (typeof opts.onBookmarkToggle === 'function') {
        opts.onBookmarkToggle(job.jobId, saved);
      }
    });

    var bookmarkLabel = doc.createElement('label');
    bookmarkLabel.setAttribute('for', checkboxId);
    bookmarkLabel.className = 'bookmark-btn';
    bookmarkLabel.title = 'Save Job';
    bookmarkLabel.appendChild(
      createSvgIcon(doc, 'bookmark-icon', '0 0 24 24', [
        { tag: 'path', attrs: { d: 'M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z' } }
      ])
    );

    bookmarkWrap.appendChild(bookmarkInput);
    bookmarkWrap.appendChild(bookmarkLabel);

    header.appendChild(companyDetails);
    header.appendChild(bookmarkWrap);

    // Badges row
    var badgesRow = doc.createElement('div');
    badgesRow.className = 'job-badges-row';

    var salaryBadge = doc.createElement('span');
    salaryBadge.className = 'badge badge-salary';
    salaryBadge.textContent = job.salary;
    badgesRow.appendChild(salaryBadge);

    var workplace = getWorkplaceKey(job);
    if (workplace === 'remote' || workplace === 'hybrid') {
      var remoteBadge = doc.createElement('span');
      remoteBadge.className = 'badge badge-remote';
      remoteBadge.textContent = workplace === 'remote' ? '100% Remote' : 'Hybrid';
      badgesRow.appendChild(remoteBadge);
    }

    var typeBadge = doc.createElement('span');
    typeBadge.className = 'badge badge-type';
    typeBadge.textContent = job.jobType;
    badgesRow.appendChild(typeBadge);

    if (job.badgeHighlight) {
      var featuredBadge = doc.createElement('span');
      featuredBadge.className = 'badge badge-featured';
      featuredBadge.textContent = job.badgeHighlight;
      badgesRow.appendChild(featuredBadge);
    }

    var locBadge = doc.createElement('span');
    locBadge.className = 'badge badge-location';
    locBadge.textContent = job.jobLocation;
    badgesRow.appendChild(locBadge);

    // Description snippet
    var snippet = doc.createElement('p');
    snippet.className = 'job-snippet';
    var desc = String(job.jobDescription || '');
    snippet.textContent = desc.length > 210 ? desc.slice(0, 207).trim() + '...' : desc;

    // Skills
    var skillsRow = doc.createElement('div');
    skillsRow.className = 'card-skills-row';
    (job.requiredSkills || []).slice(0, 6).forEach(function (skill) {
      var tag = doc.createElement('span');
      tag.className = 'skill-tag';
      tag.textContent = skill;
      skillsRow.appendChild(tag);
    });

    // Footer
    var footer = doc.createElement('div');
    footer.className = 'job-card-footer';

    var postedSpan = doc.createElement('span');
    postedSpan.className = 'posted-timestamp';
    postedSpan.appendChild(
      createSvgIcon(
        doc,
        'time-icon',
        '0 0 24 24',
        [
          { tag: 'circle', attrs: { cx: '12', cy: '12', r: '10' } },
          { tag: 'polyline', attrs: { points: '12 6 12 12 16 14' } }
        ],
        {
          fill: 'none',
          stroke: 'currentColor',
          'stroke-width': '2',
          'stroke-linecap': 'round',
          'stroke-linejoin': 'round'
        }
      )
    );
    postedSpan.appendChild(doc.createTextNode(formatRelativePosted(job.postedDate)));

    var actionBtns = doc.createElement('div');
    actionBtns.className = 'card-action-btns';

    var detailsBtn = doc.createElement('a');
    detailsBtn.href = jobUrl;
    detailsBtn.className = 'btn btn-outline btn-sm';
    detailsBtn.textContent = 'View Details';

    var applyBtn = doc.createElement('button');
    applyBtn.type = 'button';
    applyBtn.className = 'btn btn-primary btn-sm';
    applyBtn.setAttribute('data-apply-job', job.jobId);
    var appCount = Applications ? Applications.getApplicationsByJobId(job.jobId).length : 0;
    applyBtn.textContent = appCount > 0 ? 'Quick Apply (' + appCount + ')' : 'Quick Apply';
    applyBtn.addEventListener('click', function (e) {
      e.stopPropagation();
      if (Applications && Applications.openApplyModal) {
        Applications.openApplyModal(job.jobId);
      } else {
        root.location.href = jobUrl;
      }
    });

    actionBtns.appendChild(detailsBtn);
    actionBtns.appendChild(applyBtn);

    footer.appendChild(postedSpan);
    footer.appendChild(actionBtns);

    article.appendChild(header);
    article.appendChild(badgesRow);
    article.appendChild(snippet);
    article.appendChild(skillsRow);
    article.appendChild(footer);

    // Clicking anywhere non-interactive on the card opens the individual job details page
    article.addEventListener('click', function (e) {
      if (e.target.closest('a, button, input, label')) return;
      root.location.href = jobUrl;
    });

    return article;
  }

  var api = {
    STORAGE_KEY: STORAGE_KEY,
    SAVED_KEY: SAVED_KEY,
    INITIAL_JOBS: INITIAL_JOBS,
    initializeJobs: initializeJobs,
    getAllJobs: getAllJobs,
    getJobById: getJobById,
    getJobsByCompanyId: getJobsByCompanyId,
    addJob: addJob,
    updateJob: updateJob,
    deleteJob: deleteJob,
    getSavedJobIds: getSavedJobIds,
    isJobSaved: isJobSaved,
    toggleSavedJob: toggleSavedJob,
    extractSalaryLpa: extractSalaryLpa,
    getExperienceBucket: getExperienceBucket,
    getCategoryKey: getCategoryKey,
    getWorkplaceKey: getWorkplaceKey,
    formatDate: formatDate,
    formatRelativePosted: formatRelativePosted,
    createSvgIcon: createSvgIcon,
    renderJobCard: renderJobCard
  };

  JobSphere.jobs = api;

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
})(typeof window !== 'undefined' ? window : globalThis);

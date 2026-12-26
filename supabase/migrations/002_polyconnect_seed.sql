-- POLYCONNECT TG Public Seed Data (Official SBTET & TG POLYCET reference data)

INSERT INTO polyconnect.branches (code, name, short_name, semesters_count)
VALUES
  ('CSE', 'Computer Science and Engineering', 'CSE', 6),
  ('ECE', 'Electronics and Communication Engineering', 'ECE', 6),
  ('EEE', 'Electrical and Electronics Engineering', 'EEE', 6),
  ('ME', 'Mechanical Engineering', 'ME', 6),
  ('CE', 'Civil Engineering', 'CE', 6),
  ('AIML', 'Artificial Intelligence and Machine Learning', 'AI & ML', 6),
  ('IT', 'Information Technology', 'IT', 6),
  ('AUTO', 'Automobile Engineering', 'AUTO', 6)
ON CONFLICT (code) DO NOTHING;

INSERT INTO polyconnect.colleges (name, code, type, district, website_url, min_attendance_pct)
VALUES
  ('Government Polytechnic, Masab Tank', 'GPT-001', 'Government Polytechnic', 'Hyderabad', 'https://sbtet.telangana.gov.in', 75.00),
  ('Jawaharlal Nehru Government Polytechnic, Ramanthapur', 'JNGP-002', 'Government Polytechnic', 'Medchal-Malkajgiri', 'https://sbtet.telangana.gov.in', 75.00),
  ('Government Institute of Electronics, Secunderabad', 'GIOE-003', 'Government Polytechnic', 'Hyderabad', 'https://sbtet.telangana.gov.in', 75.00),
  ('Government Polytechnic, Warangal', 'GPT-WGL', 'Government Polytechnic', 'Warangal', 'https://sbtet.telangana.gov.in', 75.00),
  ('Government Polytechnic, Nizamabad', 'GPT-NZB', 'Government Polytechnic', 'Nizamabad', 'https://sbtet.telangana.gov.in', 75.00),
  ('Government Polytechnic, Karimnagar', 'GPT-KRM', 'Government Polytechnic', 'Karimnagar', 'https://sbtet.telangana.gov.in', 75.00),
  ('QQ Government Polytechnic, Hyderabad', 'QQGP-007', 'Government Polytechnic', 'Hyderabad', 'https://sbtet.telangana.gov.in', 75.00),
  ('VNR VJIET Polytechnic / Private Affiliated Colleges', 'PVT-TS', 'Private Polytechnic', 'Telangana', 'https://sbtet.telangana.gov.in', 75.00)
ON CONFLICT (code) DO NOTHING;

INSERT INTO polyconnect.notifications (title, summary, body, category, source_name, source_url, published_at, data_source, is_pinned)
SELECT * FROM (VALUES
  ('SBTET Telangana C-21 & C-24 Diploma Results Portal',
   'Access official SBTET Telangana regular and supplementary diploma semester results using your PIN.',
   'Visit the official SBTET Telangana Student Portal to verify C-21, C-24, and C-18 diploma results, attendance, and fee payment status.',
   'Results Announcements', 'SBTET Telangana', 'https://www.sbtet.telangana.gov.in/index.html#!/index/StudentPortal', now() - interval '1 day', 'public_information', true),
  ('SBTET Diploma Examination Fee & Condonation Circulars',
   'Official notifications for semester exam fee payment deadlines, condonation rules, and hall-ticket downloads.',
   'Students must maintain 75% minimum attendance (65%-74.9% condonation eligible with medical/valid grounds per SBTET norms). Check the official portal for exact dates.',
   'Fee Payment Deadlines', 'SBTET Telangana', 'https://sbtet.telangana.gov.in', now() - interval '2 days', 'public_information', true),
  ('TG POLYCET Official Admissions & Counselling Portal',
   'Official TG POLYCET notification, application, hall ticket, rank card, and web counselling schedule.',
   'Check TG POLYCET official website for verified counselling dates, helpline centers, certificate verification, web options, and seat allotment.',
   'POLYCET Counselling', 'TG POLYCET / SBTET', 'https://polycet.sbtet.telangana.gov.in', now() - interval '3 days', 'public_information', true),
  ('SBTET Revaluation & Photocopy of Answer Scripts',
   'Official guidelines and timelines for applying for revaluation / recounting after diploma results.',
   'Check official SBTET notifications for revaluation fee and last date after result declaration.',
   'Revaluation Notifications', 'SBTET Telangana', 'https://sbtet.telangana.gov.in', now() - interval '5 days', 'public_information', false),
  ('Telangana ePASS Post-Matric Scholarship Portal',
   'Apply or renew post-matric scholarships for Government and Private Polytechnic students in Telangana.',
   'Eligible Polytechnic students can submit fresh or renewal applications through the Telangana ePASS portal.',
   'Important Deadlines', 'Telangana ePASS', 'https://telanganaepass.cgg.gov.in', now() - interval '6 days', 'public_information', false)
) AS v(title, summary, body, category, source_name, source_url, published_at, data_source, is_pinned)
WHERE NOT EXISTS (SELECT 1 FROM polyconnect.notifications LIMIT 1);

INSERT INTO polyconnect.polycet_updates (stage, title, description, event_date, source_name, source_url, data_source)
SELECT * FROM (VALUES
  ('01. Notification & Application', 'TG POLYCET Online Application', 'Check official eligibility (10th / SSC pass or appearing) and application schedule on the TG POLYCET portal.', 'Check Official Portal', 'TG POLYCET Official', 'https://polycet.sbtet.telangana.gov.in', 'public_information'),
  ('02. Hall Ticket & Exam', 'POLYCET Hall Ticket & Entrance Test', 'Download your official POLYCET hall ticket from polycet.sbtet.telangana.gov.in before the exam date.', 'Check Official Portal', 'TG POLYCET Official', 'https://polycet.sbtet.telangana.gov.in', 'public_information'),
  ('03. Results & Rank Card', 'TG POLYCET Rank Card', 'Check your state rank and qualifying marks directly on the official TG POLYCET results portal.', 'Check Official Portal', 'TG POLYCET Official', 'https://polycet.sbtet.telangana.gov.in', 'public_information'),
  ('04. Certificate Verification', 'Slot Booking & Certificate Verification', 'Book helpline center slot, pay processing fee, and verify SSC memo, study certificates, caste/income/EWS certificates.', 'Check Official Counselling Portal', 'TG POLYCET Counselling', 'https://tgpolycet.nic.in', 'public_information'),
  ('05. Web Options & Allotment', 'Web Options, Seat Allotment & College Reporting', 'Exercise web options in priority order, download provisional allotment order, pay tuition fee, and report at the allotted Polytechnic college.', 'Check Official Counselling Portal', 'TG POLYCET Counselling', 'https://tgpolycet.nic.in', 'public_information')
) AS v(stage, title, description, event_date, source_name, source_url, data_source)
WHERE NOT EXISTS (SELECT 1 FROM polyconnect.polycet_updates LIMIT 1);

INSERT INTO polyconnect.study_materials (title, branch_code, semester, subject_name, regulation, material_type, resource_url, description)
SELECT * FROM (VALUES
  ('SBTET C-21 Official Curriculum & Syllabus', 'CSE', 1, 'All 1st Year Subjects', 'C-21', 'Syllabus', 'https://sbtet.telangana.gov.in', 'Official SBTET Telangana C-21 Computer Science curriculum and subject scheme.'),
  ('SBTET C-24 Curriculum & Syllabus Portal', 'CSE', 1, 'C-24 First Year', 'C-24', 'Syllabus', 'https://sbtet.telangana.gov.in', 'Official SBTET C-24 revised diploma curriculum.'),
  ('SBTET C-21 ECE Official Curriculum', 'ECE', 3, 'Electronics & Communication Core', 'C-21', 'Syllabus', 'https://sbtet.telangana.gov.in', 'Official SBTET C-21 ECE 3rd semester syllabus and lab scheme.'),
  ('SBTET C-21 EEE Official Curriculum', 'EEE', 3, 'Electrical Machines & Circuits', 'C-21', 'Syllabus', 'https://sbtet.telangana.gov.in', 'Official SBTET C-21 EEE curriculum.'),
  ('SBTET C-21 Mechanical Engineering Curriculum', 'ME', 3, 'Thermal & Manufacturing', 'C-21', 'Syllabus', 'https://sbtet.telangana.gov.in', 'Official SBTET C-21 Mechanical Engineering syllabus.'),
  ('SBTET C-21 Civil Engineering Curriculum', 'CE', 3, 'Surveying & Strength of Materials', 'C-21', 'Syllabus', 'https://sbtet.telangana.gov.in', 'Official SBTET C-21 Civil Engineering syllabus.'),
  ('SBTET AI & ML Diploma Curriculum', 'AIML', 3, 'Python, Data Structures & ML Foundations', 'C-21', 'Syllabus', 'https://sbtet.telangana.gov.in', 'Official SBTET AI & ML diploma curriculum.')
) AS v(title, branch_code, semester, subject_name, regulation, material_type, resource_url, description)
WHERE NOT EXISTS (SELECT 1 FROM polyconnect.study_materials LIMIT 1);

INSERT INTO polyconnect.integration_configurations (adapter_key, display_name, adapter_type, is_enabled, portal_url)
VALUES
  ('sbtet_results', 'SBTET Telangana Results Portal (C-21 / C-24 / C-18)', 'result_lookup', true, 'https://www.sbtet.telangana.gov.in/index.html#!/index/StudentPortal'),
  ('sbtet_attendance', 'SBTET Telangana Attendance Portal', 'manual_fallback', true, 'https://www.sbtet.telangana.gov.in/index.html#!/index/StudentPortal'),
  ('tg_polycet', 'TG POLYCET Official Admissions & Counselling', 'official_portal', true, 'https://polycet.sbtet.telangana.gov.in')
ON CONFLICT (adapter_key) DO NOTHING;

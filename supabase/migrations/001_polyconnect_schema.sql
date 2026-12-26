-- POLYCONNECT TG (TG POLYCET Student Hub) Isolated Schema

CREATE SCHEMA IF NOT EXISTS polyconnect;

-- Expose both tsh and polyconnect schemas to PostgREST
ALTER ROLE authenticator SET pgrst.db_schemas = 'public, storage, graphql_public, tsh, polyconnect';
NOTIFY pgrst, 'reload config';

GRANT USAGE ON SCHEMA polyconnect TO anon, authenticated, service_role;

CREATE TABLE IF NOT EXISTS polyconnect.colleges (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  code TEXT NOT NULL UNIQUE,
  type TEXT NOT NULL DEFAULT 'Government Polytechnic',
  district TEXT NOT NULL DEFAULT 'Hyderabad',
  website_url TEXT,
  min_attendance_pct NUMERIC(5,2) NOT NULL DEFAULT 75.00,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS polyconnect.branches (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  short_name TEXT NOT NULL,
  semesters_count INT NOT NULL DEFAULT 6
);

CREATE TABLE IF NOT EXISTS polyconnect.student_profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL DEFAULT '',
  email TEXT NOT NULL DEFAULT '',
  role TEXT NOT NULL DEFAULT 'student' CHECK (role IN ('student', 'admin')),
  college_name TEXT NOT NULL DEFAULT '',
  branch_code TEXT NOT NULL DEFAULT 'CSE',
  semester INT NOT NULL DEFAULT 1 CHECK (semester BETWEEN 1 AND 6),
  academic_year TEXT NOT NULL DEFAULT '2026-27',
  min_attendance_target NUMERIC(5,2) NOT NULL DEFAULT 75.00,
  onboarding_completed BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE OR REPLACE FUNCTION polyconnect.is_admin()
RETURNS BOOLEAN
LANGUAGE sql
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1 FROM polyconnect.student_profiles
    WHERE id = (SELECT auth.uid()) AND role = 'admin'
  );
$$;

REVOKE ALL ON FUNCTION polyconnect.is_admin() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION polyconnect.is_admin() TO authenticated, service_role;

CREATE TABLE IF NOT EXISTS polyconnect.attendance_records (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  subject_code TEXT NOT NULL,
  subject_name TEXT NOT NULL,
  semester INT NOT NULL DEFAULT 1,
  conducted_classes INT NOT NULL DEFAULT 0 CHECK (conducted_classes >= 0),
  attended_classes INT NOT NULL DEFAULT 0 CHECK (attended_classes >= 0),
  month_label TEXT NOT NULL DEFAULT 'Overall',
  data_source TEXT NOT NULL DEFAULT 'student_provided' CHECK (data_source IN ('institution_verified', 'student_provided')),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT chk_pc_attended_lte_conducted CHECK (attended_classes <= conducted_classes)
);

CREATE INDEX IF NOT EXISTS idx_pc_attendance_user ON polyconnect.attendance_records(user_id);

CREATE TABLE IF NOT EXISTS polyconnect.sbtet_results (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  regulation TEXT NOT NULL DEFAULT 'C-21' CHECK (regulation IN ('C-21', 'C-24', 'C-18', 'OTHER')),
  semester INT NOT NULL DEFAULT 1,
  exam_session TEXT NOT NULL DEFAULT 'Regular / Supplementary',
  total_marks NUMERIC(8,2) NOT NULL DEFAULT 0,
  max_marks NUMERIC(8,2) NOT NULL DEFAULT 0,
  percentage NUMERIC(5,2) NOT NULL DEFAULT 0,
  sgpa NUMERIC(4,2),
  passed_subjects INT NOT NULL DEFAULT 0,
  failed_subjects INT NOT NULL DEFAULT 0,
  backlog_count INT NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'PASS' CHECK (status IN ('PASS', 'FAIL', 'PROMOTED')),
  data_source TEXT NOT NULL DEFAULT 'student_provided' CHECK (data_source IN ('institution_verified', 'student_provided')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_pc_results_user ON polyconnect.sbtet_results(user_id);

CREATE TABLE IF NOT EXISTS polyconnect.sbtet_result_subjects (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  result_id UUID NOT NULL REFERENCES polyconnect.sbtet_results(id) ON DELETE CASCADE,
  subject_code TEXT NOT NULL,
  subject_name TEXT NOT NULL,
  internal_marks NUMERIC(6,2) NOT NULL DEFAULT 0,
  external_marks NUMERIC(6,2) NOT NULL DEFAULT 0,
  total_marks NUMERIC(6,2) NOT NULL DEFAULT 0,
  max_marks NUMERIC(6,2) NOT NULL DEFAULT 100,
  credits NUMERIC(4,2) NOT NULL DEFAULT 3.0,
  grade TEXT NOT NULL DEFAULT '',
  grade_points NUMERIC(4,2),
  status TEXT NOT NULL DEFAULT 'PASS' CHECK (status IN ('PASS', 'FAIL', 'ABSENT'))
);

CREATE INDEX IF NOT EXISTS idx_pc_result_subjects ON polyconnect.sbtet_result_subjects(result_id);

CREATE TABLE IF NOT EXISTS polyconnect.notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  summary TEXT NOT NULL,
  body TEXT NOT NULL DEFAULT '',
  category TEXT NOT NULL DEFAULT 'Academic Circulars',
  source_name TEXT NOT NULL,
  source_url TEXT NOT NULL,
  published_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  deadline_at TIMESTAMPTZ,
  data_source TEXT NOT NULL DEFAULT 'public_information' CHECK (data_source IN ('public_information', 'institution_verified')),
  is_pinned BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS polyconnect.polycet_updates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  stage TEXT NOT NULL,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  event_date TEXT,
  source_name TEXT NOT NULL,
  source_url TEXT NOT NULL,
  published_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  data_source TEXT NOT NULL DEFAULT 'public_information' CHECK (data_source IN ('public_information', 'institution_verified'))
);

CREATE TABLE IF NOT EXISTS polyconnect.examinations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  regulation TEXT NOT NULL DEFAULT 'C-21',
  semester INT NOT NULL DEFAULT 1,
  title TEXT NOT NULL,
  subject_code TEXT NOT NULL DEFAULT '',
  subject_name TEXT NOT NULL DEFAULT '',
  exam_date DATE NOT NULL,
  exam_time TEXT NOT NULL DEFAULT '09:30 AM - 12:30 PM',
  hall_ticket_url TEXT,
  instructions TEXT NOT NULL DEFAULT '',
  data_source TEXT NOT NULL DEFAULT 'public_information' CHECK (data_source IN ('public_information', 'institution_verified', 'student_provided')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS polyconnect.study_materials (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  branch_code TEXT NOT NULL,
  semester INT NOT NULL DEFAULT 1,
  subject_name TEXT NOT NULL,
  regulation TEXT NOT NULL DEFAULT 'C-21',
  material_type TEXT NOT NULL DEFAULT 'Syllabus' CHECK (material_type IN ('Syllabus', 'Previous Paper', 'Notes', 'Important Questions', 'Practical', 'Model Paper')),
  resource_url TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  data_source TEXT NOT NULL DEFAULT 'public_information',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS polyconnect.documents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'academic',
  file_name TEXT NOT NULL,
  file_path TEXT NOT NULL,
  mime_type TEXT NOT NULL,
  file_size_bytes BIGINT NOT NULL DEFAULT 0,
  uploaded_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS polyconnect.integration_configurations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  adapter_key TEXT NOT NULL UNIQUE,
  display_name TEXT NOT NULL,
  adapter_type TEXT NOT NULL DEFAULT 'manual_fallback',
  is_enabled BOOLEAN NOT NULL DEFAULT true,
  portal_url TEXT NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS polyconnect.reported_issues (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  reporter_email TEXT,
  module TEXT NOT NULL,
  description TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'resolved')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS polyconnect.audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  action TEXT NOT NULL,
  details JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Grants
GRANT SELECT ON polyconnect.colleges, polyconnect.branches, polyconnect.notifications, polyconnect.polycet_updates, polyconnect.examinations, polyconnect.study_materials, polyconnect.integration_configurations TO anon, authenticated;
GRANT INSERT ON polyconnect.reported_issues TO anon, authenticated;
GRANT ALL ON ALL TABLES IN SCHEMA polyconnect TO authenticated, service_role;
GRANT ALL ON ALL SEQUENCES IN SCHEMA polyconnect TO authenticated, service_role;

-- RLS
ALTER TABLE polyconnect.colleges ENABLE ROW LEVEL SECURITY;
ALTER TABLE polyconnect.branches ENABLE ROW LEVEL SECURITY;
ALTER TABLE polyconnect.student_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE polyconnect.attendance_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE polyconnect.sbtet_results ENABLE ROW LEVEL SECURITY;
ALTER TABLE polyconnect.sbtet_result_subjects ENABLE ROW LEVEL SECURITY;
ALTER TABLE polyconnect.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE polyconnect.polycet_updates ENABLE ROW LEVEL SECURITY;
ALTER TABLE polyconnect.examinations ENABLE ROW LEVEL SECURITY;
ALTER TABLE polyconnect.study_materials ENABLE ROW LEVEL SECURITY;
ALTER TABLE polyconnect.documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE polyconnect.integration_configurations ENABLE ROW LEVEL SECURITY;
ALTER TABLE polyconnect.reported_issues ENABLE ROW LEVEL SECURITY;
ALTER TABLE polyconnect.audit_logs ENABLE ROW LEVEL SECURITY;

-- Public read policies (No-Login-First!)
CREATE POLICY "PC public read colleges" ON polyconnect.colleges FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "PC admin manage colleges" ON polyconnect.colleges FOR ALL TO authenticated USING (polyconnect.is_admin()) WITH CHECK (polyconnect.is_admin());

CREATE POLICY "PC public read branches" ON polyconnect.branches FOR SELECT TO anon, authenticated USING (true);

CREATE POLICY "PC public read notifications" ON polyconnect.notifications FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "PC admin manage notifications" ON polyconnect.notifications FOR ALL TO authenticated USING (polyconnect.is_admin()) WITH CHECK (polyconnect.is_admin());

CREATE POLICY "PC public read polycet" ON polyconnect.polycet_updates FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "PC admin manage polycet" ON polyconnect.polycet_updates FOR ALL TO authenticated USING (polyconnect.is_admin()) WITH CHECK (polyconnect.is_admin());

CREATE POLICY "PC public read materials" ON polyconnect.study_materials FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "PC admin manage materials" ON polyconnect.study_materials FOR ALL TO authenticated USING (polyconnect.is_admin()) WITH CHECK (polyconnect.is_admin());

CREATE POLICY "PC public read integrations" ON polyconnect.integration_configurations FOR SELECT TO anon, authenticated USING (true);

CREATE POLICY "PC public read exams" ON polyconnect.examinations FOR SELECT TO anon, authenticated USING (user_id IS NULL OR user_id = (select auth.uid()));
CREATE POLICY "PC users manage own exams" ON polyconnect.examinations FOR ALL TO authenticated USING (user_id = (select auth.uid())) WITH CHECK (user_id = (select auth.uid()));

CREATE POLICY "PC report issue" ON polyconnect.reported_issues FOR INSERT TO anon, authenticated WITH CHECK (true);
CREATE POLICY "PC admin read issues" ON polyconnect.reported_issues FOR SELECT TO authenticated USING (polyconnect.is_admin());

-- User-owned tables
CREATE POLICY "PC read own profile" ON polyconnect.student_profiles FOR SELECT TO authenticated USING (id = (select auth.uid()) OR polyconnect.is_admin());
CREATE POLICY "PC insert own profile" ON polyconnect.student_profiles FOR INSERT TO authenticated WITH CHECK (id = (select auth.uid()) AND role = 'student');
CREATE POLICY "PC update own profile" ON polyconnect.student_profiles FOR UPDATE TO authenticated USING (id = (select auth.uid())) WITH CHECK (id = (select auth.uid()) AND role = (SELECT role FROM polyconnect.student_profiles WHERE id = (select auth.uid())));

CREATE POLICY "PC manage own attendance" ON polyconnect.attendance_records FOR ALL TO authenticated USING (user_id = (select auth.uid())) WITH CHECK (user_id = (select auth.uid()));
CREATE POLICY "PC manage own results" ON polyconnect.sbtet_results FOR ALL TO authenticated USING (user_id = (select auth.uid())) WITH CHECK (user_id = (select auth.uid()));
CREATE POLICY "PC manage own result subjects" ON polyconnect.sbtet_result_subjects FOR ALL TO authenticated USING (EXISTS (SELECT 1 FROM polyconnect.sbtet_results r WHERE r.id = result_id AND r.user_id = (select auth.uid()))) WITH CHECK (EXISTS (SELECT 1 FROM polyconnect.sbtet_results r WHERE r.id = result_id AND r.user_id = (select auth.uid())));
CREATE POLICY "PC manage own documents" ON polyconnect.documents FOR ALL TO authenticated USING (user_id = (select auth.uid())) WITH CHECK (user_id = (select auth.uid()));
CREATE POLICY "PC admin audit logs" ON polyconnect.audit_logs FOR SELECT TO authenticated USING (polyconnect.is_admin());

-- Private storage bucket for optional cloud document locker
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('polyconnect-documents', 'polyconnect-documents', false, 10485760, ARRAY['application/pdf', 'image/png', 'image/jpeg', 'image/webp'])
ON CONFLICT (id) DO NOTHING;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'storage' AND tablename = 'objects' AND policyname = 'PC users read own docs') THEN
    CREATE POLICY "PC users read own docs" ON storage.objects FOR SELECT TO authenticated
      USING (bucket_id = 'polyconnect-documents' AND (storage.foldername(name))[1] = (select auth.uid())::text);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'storage' AND tablename = 'objects' AND policyname = 'PC users upload own docs') THEN
    CREATE POLICY "PC users upload own docs" ON storage.objects FOR INSERT TO authenticated
      WITH CHECK (bucket_id = 'polyconnect-documents' AND (storage.foldername(name))[1] = (select auth.uid())::text);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'storage' AND tablename = 'objects' AND policyname = 'PC users delete own docs') THEN
    CREATE POLICY "PC users delete own docs" ON storage.objects FOR DELETE TO authenticated
      USING (bucket_id = 'polyconnect-documents' AND (storage.foldername(name))[1] = (select auth.uid())::text);
  END IF;
END $$;

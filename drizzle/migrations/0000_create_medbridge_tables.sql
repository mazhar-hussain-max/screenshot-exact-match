CREATE TABLE public.doctors (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL CHECK (char_length(name) BETWEEN 2 AND 80),
  specialty text NOT NULL CHECK (specialty IN ('Psychiatrist','Psychologist','Therapist','Second-opinion specialist')),
  focus text NOT NULL DEFAULT '' CHECK (char_length(focus) <= 160),
  country text NOT NULL CHECK (char_length(country) BETWEEN 2 AND 60),
  languages text[] NOT NULL CHECK (array_length(languages, 1) BETWEEN 1 AND 6),
  fee_usd integer NOT NULL CHECK (fee_usd BETWEEN 1 AND 1000),
  years_experience integer NOT NULL CHECK (years_experience BETWEEN 0 AND 70),
  bio text NOT NULL CHECK (char_length(bio) BETWEEN 10 AND 1200),
  verified boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.time_slots (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  doctor_id uuid NOT NULL REFERENCES public.doctors(id) ON DELETE CASCADE,
  starts_at timestamptz NOT NULL,
  is_booked boolean NOT NULL DEFAULT false,
  UNIQUE (doctor_id, starts_at)
);

CREATE TABLE public.bookings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  doctor_id uuid NOT NULL REFERENCES public.doctors(id) ON DELETE CASCADE,
  slot_id uuid NOT NULL UNIQUE REFERENCES public.time_slots(id) ON DELETE CASCADE,
  patient_name text NOT NULL CHECK (char_length(patient_name) BETWEEN 2 AND 80),
  patient_email text NOT NULL CHECK (char_length(patient_email) BETWEEN 5 AND 200),
  patient_summary text CHECK (patient_summary IS NULL OR char_length(patient_summary) <= 1500),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX bookings_doctor_id_idx ON public.bookings (doctor_id);

GRANT SELECT, INSERT ON public.doctors TO anon, authenticated;
GRANT SELECT ON public.time_slots TO anon, authenticated;
GRANT SELECT, INSERT ON public.bookings TO anon, authenticated;
GRANT ALL ON public.doctors, public.time_slots, public.bookings TO service_role;

ALTER TABLE public.doctors ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.time_slots ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bookings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Demo: anyone can read doctors" ON public.doctors FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Demo: anyone can join as an unverified doctor" ON public.doctors FOR INSERT TO anon, authenticated WITH CHECK (verified = false);
CREATE POLICY "Demo: anyone can read time slots" ON public.time_slots FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Demo: anyone can read bookings" ON public.bookings FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Demo: anyone can create a booking" ON public.bookings FOR INSERT TO anon, authenticated WITH CHECK (true);

-- Every new doctor gets a week of future slots, three per day.
CREATE FUNCTION public.create_default_slots() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  start_day date := greatest(date '2026-12-21', (now() AT TIME ZONE 'utc')::date + 1);
  base_hour integer := 7 + (abs(hashtext(NEW.id::text)) % 6);
  d integer;
  h integer;
BEGIN
  FOR d IN 0..6 LOOP
    FOREACH h IN ARRAY ARRAY[base_hour, base_hour + 3, base_hour + 6] LOOP
      INSERT INTO public.time_slots (doctor_id, starts_at)
      VALUES (NEW.id, ((start_day + d)::timestamp + make_interval(hours => h)) AT TIME ZONE 'utc');
    END LOOP;
  END LOOP;
  RETURN NEW;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.create_default_slots() FROM public, anon, authenticated;
CREATE TRIGGER doctors_create_default_slots AFTER INSERT ON public.doctors
FOR EACH ROW EXECUTE FUNCTION public.create_default_slots();

-- A booking must use a free slot of the same doctor, and takes that slot.
CREATE FUNCTION public.claim_slot_for_booking() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  slot public.time_slots%ROWTYPE;
BEGIN
  SELECT * INTO slot FROM public.time_slots WHERE id = NEW.slot_id FOR UPDATE;
  IF NOT FOUND OR slot.doctor_id <> NEW.doctor_id THEN
    RAISE EXCEPTION 'slot does not belong to this doctor' USING ERRCODE = '23514';
  END IF;
  IF slot.is_booked THEN
    RAISE EXCEPTION 'slot already booked' USING ERRCODE = '23505';
  END IF;
  UPDATE public.time_slots SET is_booked = true WHERE id = NEW.slot_id;
  RETURN NEW;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.claim_slot_for_booking() FROM public, anon, authenticated;
CREATE TRIGGER bookings_claim_slot BEFORE INSERT ON public.bookings
FOR EACH ROW EXECUTE FUNCTION public.claim_slot_for_booking();

INSERT INTO public.doctors (id, name, specialty, focus, country, languages, fee_usd, years_experience, bio, verified) VALUES
('10000000-0000-4000-8000-000000000001', 'Dr. Maya Ellison', 'Psychiatrist', 'Anxiety, low mood, sleep difficulties', 'USA', ARRAY['English'], 120, 14, 'Dr. Maya Ellison is a board-certified psychiatrist who offers calm, unhurried conversations for adults dealing with anxiety, low mood and poor sleep. She focuses on listening first and helping people make sense of what they are going through.', true),
('10000000-0000-4000-8000-000000000002', 'Dr. Daniel Okafor', 'Therapist', 'Relationships, family conflict, life transitions', 'USA', ARRAY['English'], 70, 9, 'Dr. Daniel Okafor is a marriage and family therapist. He helps adults talk through relationship strain, family conflict and big life changes such as moving abroad or starting over.', true),
('10000000-0000-4000-8000-000000000003', 'Dr. Rachel Stein', 'Second-opinion specialist', 'Oncology second opinions', 'USA', ARRAY['English'], 150, 20, 'Dr. Rachel Stein is an oncologist who offers talk-based second opinions. She walks patients through their existing reports in plain language and helps them prepare questions for their own care team.', true),
('10000000-0000-4000-8000-000000000004', 'Dr. Oliver Bennett', 'Psychologist', 'Stress, burnout, work pressure', 'UK', ARRAY['English'], 90, 12, 'Dr. Oliver Bennett is a clinical psychologist based in Manchester. He works with adults facing work stress and burnout, with a practical, structured conversational style.', true),
('10000000-0000-4000-8000-000000000005', 'Dr. Aisha Rahman', 'Therapist', 'Grief, loneliness, cultural identity', 'UK', ARRAY['English','Urdu'], 60, 8, 'Dr. Aisha Rahman is a licensed counselling therapist in London who works in English and Urdu. She supports adults living between cultures through grief, loneliness and questions of identity.', true),
('10000000-0000-4000-8000-000000000006', 'Dr. Priya Nair-Hughes', 'Second-opinion specialist', 'Cardiology second opinions', 'UK', ARRAY['English'], 130, 17, 'Dr. Priya Nair-Hughes is a consultant cardiologist. In a second-opinion conversation she explains existing test results and options already proposed by your own doctors, so you can decide with confidence.', true),
('10000000-0000-4000-8000-000000000007', 'Dr. Lukas Brandt', 'Psychiatrist', 'Mood, attention, adjustment after relocation', 'Germany', ARRAY['German','English'], 110, 15, 'Dr. Lukas Brandt is a psychiatrist in Berlin who speaks German and English. He often talks with expats and students who are adjusting to a new country and a new pace of life.', true),
('10000000-0000-4000-8000-000000000008', 'Dr. Hannah Vogel', 'Psychologist', 'Self-esteem, perfectionism, exam stress', 'Germany', ARRAY['German','English'], 85, 10, 'Dr. Hannah Vogel is a psychologist from Munich. She helps adults who struggle with perfectionism, self-doubt and pressure around studies or career.', true),
('10000000-0000-4000-8000-000000000009', 'Dr. Farid Qureshi', 'Second-opinion specialist', 'Neurology second opinions', 'Germany', ARRAY['German','English','Urdu'], 140, 22, 'Dr. Farid Qureshi is a neurologist in Frankfurt who speaks German, English and Urdu. He reviews existing findings with patients and families and explains them clearly, without replacing their treating doctor.', true),
('10000000-0000-4000-8000-000000000010', 'Dr. Sana Malik', 'Psychiatrist', 'Anxiety, low mood, family pressure', 'Pakistan', ARRAY['Urdu','English'], 35, 11, 'Dr. Sana Malik is a psychiatrist in Lahore. She offers supportive conversations in Urdu and English for adults dealing with worry, low mood and family expectations.', true),
('10000000-0000-4000-8000-000000000011', 'Dr. Bilal Ahmed', 'Psychologist', 'Stress, anger, study and work pressure', 'Pakistan', ARRAY['Urdu','English'], 25, 7, 'Dr. Bilal Ahmed is a psychologist in Karachi who is comfortable with Roman Urdu, Urdu and English. He works with young adults on stress, anger and pressure from studies or work.', true),
('10000000-0000-4000-8000-000000000012', 'Dr. Hira Siddiqui', 'Therapist', 'Marriage, parenting, loneliness', 'Pakistan', ARRAY['Urdu','English'], 18, 6, 'Dr. Hira Siddiqui is a counselling therapist in Islamabad. She offers warm, confidential conversations in Urdu and English about marriage, parenting and feeling alone.', true);
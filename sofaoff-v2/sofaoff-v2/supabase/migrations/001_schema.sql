-- ============================================================
-- SofaOff v2 — Database Schema
-- Run this in Supabase → SQL Editor
-- ============================================================

-- Profiles (one per user, auto-created on sign-up)
CREATE TABLE public.profiles (
  id       UUID REFERENCES auth.users(id) ON DELETE CASCADE PRIMARY KEY,
  name     TEXT NOT NULL,
  email    TEXT NOT NULL UNIQUE,
  role     TEXT NOT NULL DEFAULT 'employee' CHECK (role IN ('manager', 'employee')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "All authenticated users can view profiles"
  ON public.profiles FOR SELECT TO authenticated USING (true);
CREATE POLICY "Users can update their own profile"
  ON public.profiles FOR UPDATE TO authenticated USING (auth.uid() = id);

-- Leave balances (one row per user × leave_type × year)
CREATE TABLE public.leave_balances (
  id         UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id    UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
  leave_type TEXT NOT NULL CHECK (leave_type IN ('annual','public_holiday','sick','birthday')),
  total_days INTEGER NOT NULL,
  used_days  INTEGER NOT NULL DEFAULT 0,
  year       INTEGER NOT NULL,
  UNIQUE(user_id, leave_type, year)
);
ALTER TABLE public.leave_balances ENABLE ROW LEVEL SECURITY;
CREATE POLICY "All authenticated users can view balances"
  ON public.leave_balances FOR SELECT TO authenticated USING (true);
CREATE POLICY "Service role can manage balances"
  ON public.leave_balances FOR ALL TO service_role USING (true);

-- Leave requests
CREATE TABLE public.leave_requests (
  id          UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id     UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
  leave_type  TEXT NOT NULL CHECK (leave_type IN ('annual','public_holiday','sick','birthday')),
  start_date  DATE NOT NULL,
  end_date    DATE NOT NULL,
  days        INTEGER NOT NULL,
  reason      TEXT,
  status      TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','approved','rejected')),
  reviewed_by UUID REFERENCES public.profiles(id),
  reviewed_at TIMESTAMPTZ,
  review_note TEXT,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
ALTER TABLE public.leave_requests ENABLE ROW LEVEL SECURITY;
CREATE POLICY "All authenticated users can view requests"
  ON public.leave_requests FOR SELECT TO authenticated USING (true);
CREATE POLICY "Users can insert their own requests"
  ON public.leave_requests FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Managers can update requests"
  ON public.leave_requests FOR UPDATE TO authenticated USING (
    EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'manager')
  );

-- ============================================================
-- Auto-create profile when user signs up via magic link
-- ============================================================
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, email, name, role)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'name', split_part(NEW.email, '@', 1)),
    COALESCE(NEW.raw_user_meta_data->>'role', 'employee')
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;

CREATE OR REPLACE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ============================================================
-- Init leave balances for a user (called on first login)
-- ============================================================
CREATE OR REPLACE FUNCTION public.init_leave_balances(
  p_user_id UUID,
  p_year    INTEGER DEFAULT EXTRACT(YEAR FROM NOW())::INTEGER
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  INSERT INTO public.leave_balances (user_id, leave_type, total_days, used_days, year)
  VALUES
    (p_user_id, 'annual',         12, 0, p_year),
    (p_user_id, 'public_holiday',  8, 0, p_year),
    (p_user_id, 'sick',           14, 0, p_year),
    (p_user_id, 'birthday',        1, 0, p_year)
  ON CONFLICT (user_id, leave_type, year) DO NOTHING;
END;
$$;

-- ============================================================
-- Deduct days from balance when leave is approved
-- ============================================================
CREATE OR REPLACE FUNCTION public.deduct_leave(
  p_user_id    UUID,
  p_leave_type TEXT,
  p_days       INTEGER,
  p_year       INTEGER
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  UPDATE public.leave_balances
  SET used_days = used_days + p_days
  WHERE user_id    = p_user_id
    AND leave_type = p_leave_type
    AND year       = p_year;
END;
$$;

-- ============================================================
-- Set Ola as manager (run AFTER first sign-in)
-- Replace the email if needed.
-- ============================================================
-- UPDATE public.profiles SET role = 'manager'
-- WHERE email IN ('ola@furnituremarketingpros.com', 'ahmet@furnituremarketingpros.com');

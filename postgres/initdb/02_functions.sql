SET search_path TO library, public;

-- Function 1: one definition of the library's three-week loan policy.
CREATE OR REPLACE FUNCTION loan_due_date(p_loaned_at timestamptz)
RETURNS timestamptz
LANGUAGE sql
IMMUTABLE
AS $$
    SELECT p_loaned_at + interval '21 days';
$$;

-- Function 2: answers a real catalogue question without exposing loan internals.
CREATE OR REPLACE FUNCTION available_copy_count(p_title_id bigint)
RETURNS integer
LANGUAGE sql
STABLE
AS $$
    SELECT count(*)::integer
    FROM copy
    WHERE title_id = p_title_id
      AND copy_status = 'available';
$$;

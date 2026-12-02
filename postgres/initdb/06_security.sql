SET search_path TO library, public;

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'library_reader') THEN
        CREATE ROLE library_reader NOLOGIN;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'library_writer') THEN
        CREATE ROLE library_writer NOLOGIN;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'library_manager') THEN
        CREATE ROLE library_manager NOLOGIN;
    END IF;
END;
$$;

REVOKE ALL ON SCHEMA library FROM PUBLIC;
REVOKE ALL ON ALL TABLES IN SCHEMA library FROM PUBLIC;

GRANT USAGE ON SCHEMA library TO library_reader, library_writer, library_manager;
GRANT SELECT ON branch, author, title, title_author, copy, current_loans TO library_reader;
GRANT SELECT ON loan TO library_reader;
GRANT EXECUTE ON PROCEDURE borrow_copy(bigint, bigint), return_copy(bigint) TO library_writer;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA library TO library_manager;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA library TO library_manager;
REVOKE ALL ON PROCEDURE borrow_copy(bigint, bigint), return_copy(bigint) FROM PUBLIC;

ALTER TABLE loan ENABLE ROW LEVEL SECURITY;

-- An application sets app.member_id after authenticating its reader.
DROP POLICY IF EXISTS loan_reader_own_rows ON loan;
CREATE POLICY loan_reader_own_rows ON loan
    FOR SELECT TO library_reader
    USING (member_id = NULLIF(current_setting('app.member_id', true), '')::bigint);

DROP POLICY IF EXISTS loan_manager_all_rows ON loan;
CREATE POLICY loan_manager_all_rows ON loan
    FOR ALL TO library_manager
    USING (true)
    WITH CHECK (true);

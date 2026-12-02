SET search_path TO library, public;

-- BEFORE trigger: derives a due date even if an application forgot to send it.
CREATE OR REPLACE FUNCTION set_missing_due_date()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
    IF NEW.due_at IS NULL THEN
        NEW.due_at := loan_due_date(NEW.loaned_at);
    END IF;
    RETURN NEW;
END;
$$;

CREATE TRIGGER trg_loan_set_due_date
BEFORE INSERT ON loan
FOR EACH ROW
EXECUTE FUNCTION set_missing_due_date();

-- AFTER trigger: retains an audit trail for the live-demo operations.
CREATE OR REPLACE FUNCTION audit_loan_event()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
    IF TG_OP = 'INSERT' THEN
        INSERT INTO loan_audit (loan_id, action, details)
        VALUES (NEW.loan_id, 'borrowed', jsonb_build_object('copy_id', NEW.copy_id, 'member_id', NEW.member_id));
    ELSIF OLD.returned_at IS NULL AND NEW.returned_at IS NOT NULL THEN
        INSERT INTO loan_audit (loan_id, action, details)
        VALUES (NEW.loan_id, 'returned', jsonb_build_object('copy_id', NEW.copy_id, 'member_id', NEW.member_id));
    END IF;
    RETURN NEW;
END;
$$;

CREATE TRIGGER trg_loan_audit
AFTER INSERT OR UPDATE OF returned_at ON loan
FOR EACH ROW
EXECUTE FUNCTION audit_loan_event();

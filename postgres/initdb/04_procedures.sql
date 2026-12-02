SET search_path TO library, public;

-- The row lock serializes competing attempts to borrow the same copy.
CREATE OR REPLACE PROCEDURE borrow_copy(p_member_id bigint, p_copy_id bigint)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = library, pg_temp
AS $$
DECLARE
    v_status text;
BEGIN
    PERFORM 1
    FROM member
    WHERE member_id = p_member_id
      AND membership_status = 'active';

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Member % is not active', p_member_id;
    END IF;

    SELECT copy_status INTO v_status
    FROM copy
    WHERE copy_id = p_copy_id
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Copy % does not exist', p_copy_id;
    ELSIF v_status <> 'available' THEN
        RAISE EXCEPTION 'Copy % is currently %', p_copy_id, v_status;
    END IF;

    INSERT INTO loan (copy_id, member_id) VALUES (p_copy_id, p_member_id);
    UPDATE copy SET copy_status = 'on_loan' WHERE copy_id = p_copy_id;
END;
$$;

CREATE OR REPLACE PROCEDURE return_copy(p_copy_id bigint)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = library, pg_temp
AS $$
DECLARE
    v_loan_id bigint;
BEGIN
    SELECT loan_id INTO v_loan_id
    FROM loan
    WHERE copy_id = p_copy_id AND returned_at IS NULL
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Copy % has no active loan', p_copy_id;
    END IF;

    UPDATE loan SET returned_at = clock_timestamp() WHERE loan_id = v_loan_id;
    UPDATE copy SET copy_status = 'available' WHERE copy_id = p_copy_id;
END;
$$;

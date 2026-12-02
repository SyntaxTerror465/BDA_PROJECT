SET search_path TO library, public;

DROP VIEW IF EXISTS current_loans;
CREATE VIEW current_loans AS
SELECT
    l.loan_id,
    m.member_number,
    m.full_name AS member_name,
    t.title_name,
    c.barcode,
    b.branch_name,
    l.loaned_at,
    l.due_at,
    l.due_at < clock_timestamp() AS is_overdue
FROM loan l
JOIN member m ON m.member_id = l.member_id
JOIN copy c ON c.copy_id = l.copy_id
JOIN title t ON t.title_id = c.title_id
JOIN branch b ON b.branch_id = c.branch_id
WHERE l.returned_at IS NULL;

DROP MATERIALIZED VIEW IF EXISTS branch_loan_summary;
CREATE MATERIALIZED VIEW branch_loan_summary AS
SELECT
    b.branch_id,
    b.branch_name,
    date_trunc('month', l.loaned_at)::date AS loan_month,
    count(*) AS loans_started,
    count(*) FILTER (WHERE l.returned_at IS NULL) AS still_open
FROM branch b
JOIN copy c ON c.branch_id = b.branch_id
JOIN loan l ON l.copy_id = c.copy_id
GROUP BY b.branch_id, b.branch_name, date_trunc('month', l.loaned_at)::date;

CREATE UNIQUE INDEX uq_branch_loan_summary
    ON branch_loan_summary (branch_id, loan_month);

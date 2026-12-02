BEGIN;

CREATE SCHEMA IF NOT EXISTS library;
SET search_path TO library, public;


CREATE TYPE contact_details AS (
    email text,
    phone text,
    street_address text
);

CREATE TABLE branch (
    branch_id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    branch_code varchar(10) NOT NULL UNIQUE,
    branch_name text NOT NULL UNIQUE,
    address text NOT NULL,
    opened_on date NOT NULL DEFAULT current_date,
    CHECK (branch_code ~ '^[A-Z0-9-]+$')
);

CREATE TABLE member (
    member_id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    member_number varchar(20) NOT NULL UNIQUE,
    full_name text NOT NULL,
    contact contact_details NOT NULL,
    joined_on date NOT NULL DEFAULT current_date,
    membership_status text NOT NULL DEFAULT 'active',
    preferred_genres text[] NOT NULL DEFAULT '{}',
    CHECK (membership_status IN ('active', 'suspended', 'expired')),
    CHECK (cardinality(preferred_genres) <= 8),
    CHECK ((contact).email ~* '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$')
);

CREATE TABLE author (
    author_id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    full_name text NOT NULL,
    birth_year integer,
    UNIQUE (full_name, birth_year),
    CHECK (birth_year IS NULL OR birth_year BETWEEN 1000 AND EXTRACT(YEAR FROM current_date)::integer)
);

CREATE TABLE title (
    title_id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    isbn13 char(13) NOT NULL UNIQUE,
    title_name text NOT NULL,
    publication_year integer NOT NULL,
    language_code char(2) NOT NULL DEFAULT 'en',
    genres text[] NOT NULL DEFAULT '{}',
    summary text,
    CHECK (isbn13 ~ '^[0-9]{13}$'),
    CHECK (publication_year BETWEEN 1450 AND EXTRACT(YEAR FROM current_date)::integer + 1),
    CHECK (cardinality(genres) <= 10)
);

CREATE TABLE title_author (
    title_id bigint NOT NULL REFERENCES title(title_id) ON DELETE CASCADE,
    author_id bigint NOT NULL REFERENCES author(author_id) ON DELETE RESTRICT,
    author_order smallint NOT NULL DEFAULT 1,
    PRIMARY KEY (title_id, author_id),
    UNIQUE (title_id, author_order),
    CHECK (author_order > 0)
);

CREATE TABLE copy (
    copy_id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    title_id bigint NOT NULL REFERENCES title(title_id) ON DELETE RESTRICT,
    branch_id bigint NOT NULL REFERENCES branch(branch_id) ON DELETE RESTRICT,
    barcode varchar(30) NOT NULL UNIQUE,
    acquired_on date NOT NULL DEFAULT current_date,
    copy_status text NOT NULL DEFAULT 'available',
    shelf_location varchar(30) NOT NULL,
    CHECK (copy_status IN ('available', 'on_loan', 'lost', 'maintenance'))
);

CREATE TABLE loan (
    loan_id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    copy_id bigint NOT NULL REFERENCES copy(copy_id) ON DELETE RESTRICT,
    member_id bigint NOT NULL REFERENCES member(member_id) ON DELETE RESTRICT,
    loaned_at timestamptz NOT NULL DEFAULT clock_timestamp(),
    due_at timestamptz,
    returned_at timestamptz,
    CHECK (due_at IS NULL OR due_at > loaned_at),
    CHECK (returned_at IS NULL OR returned_at >= loaned_at)
);


CREATE UNIQUE INDEX uq_loan_one_active_per_copy
    ON loan (copy_id) WHERE returned_at IS NULL;

CREATE TABLE reservation (
    reservation_id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    title_id bigint NOT NULL REFERENCES title(title_id) ON DELETE RESTRICT,
    member_id bigint NOT NULL REFERENCES member(member_id) ON DELETE RESTRICT,
    requested_at timestamptz NOT NULL DEFAULT clock_timestamp(),
    reservation_status text NOT NULL DEFAULT 'waiting',
    UNIQUE (title_id, member_id, reservation_status),
    CHECK (reservation_status IN ('waiting', 'fulfilled', 'cancelled'))
);

CREATE TABLE loan_audit (
    audit_id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    loan_id bigint NOT NULL,
    action text NOT NULL,
    happened_at timestamptz NOT NULL DEFAULT clock_timestamp(),
    changed_by text NOT NULL DEFAULT current_user,
    details jsonb NOT NULL DEFAULT '{}'::jsonb,
    CHECK (action IN ('borrowed', 'returned'))
);

COMMIT;

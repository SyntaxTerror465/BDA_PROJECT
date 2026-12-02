SET search_path TO library, public;

INSERT INTO branch (branch_code, branch_name, address, opened_on) VALUES
    ('CENTRAL', 'Central Library', '1 Knowledge Avenue', '2010-01-01'),
    ('EAST', 'East Branch', '22 Reader Street', '2018-06-15');

INSERT INTO member (member_number, full_name, contact, preferred_genres) VALUES
    ('M-1001', 'Amina Benali', ROW('amina@example.test', '+213-555-0101', '12 Cedar Road')::contact_details, ARRAY['History', 'Science fiction']),
    ('M-1002', 'Youssef Haddad', ROW('youssef@example.test', '+213-555-0102', '8 Palm Street')::contact_details, ARRAY['Mystery']);

INSERT INTO author (full_name, birth_year) VALUES
    ('Ursula K. Le Guin', 1929),
    ('Chinua Achebe', 1930),
    ('Mary Shelley', 1797);

INSERT INTO title (isbn13, title_name, publication_year, language_code, genres, summary) VALUES
    ('9780143111597', 'A Wizard of Earthsea', 1968, 'en', ARRAY['Fantasy', 'Coming of age'], 'A young wizard learns responsibility.'),
    ('9780385474542', 'Things Fall Apart', 1958, 'en', ARRAY['Literary fiction', 'History'], 'A novel of pre-colonial Igbo life.'),
    ('9780141439471', 'Frankenstein', 1818, 'en', ARRAY['Gothic', 'Science fiction'], 'A scientist creates a living being.');

INSERT INTO title_author (title_id, author_id, author_order) VALUES
    (1, 1, 1), (2, 2, 1), (3, 3, 1);

INSERT INTO copy (title_id, branch_id, barcode, acquired_on, shelf_location) VALUES
    (1, 1, 'CENT-0001', '2024-01-10', 'FAN-LEGUIN'),
    (1, 2, 'EAST-0001', '2024-02-12', 'FAN-LEGUIN'),
    (2, 1, 'CENT-0002', '2024-03-03', 'LIT-ACHEBE'),
    (3, 1, 'CENT-0003', '2024-03-20', 'GOT-SHELL');

CALL borrow_copy(1, 1);
REFRESH MATERIALIZED VIEW branch_loan_summary;

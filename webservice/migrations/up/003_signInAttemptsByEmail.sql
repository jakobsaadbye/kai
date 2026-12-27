-- Anyone with a Computicket profile can sign in, so a try is of an email, that need not be a user, and from an address
DROP TABLE sign_in_attempts;

-- A sign-in that was tried and hasn't succeeded. A PIN of Computicket is 4 digits, so only a few tries are let through.
-- Those that no longer count are deleted at the next sign-in
CREATE TABLE sign_in_attempts (
    id         bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    email      text NOT NULL,
    address    text NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX sign_in_attempts_email ON sign_in_attempts (email);
CREATE INDEX sign_in_attempts_address ON sign_in_attempts (address);

-- Who can sign in, who is signed in, how often a sign-in was tried, and when each user wants to go to KAI Wellness

CREATE TABLE users (
    id         bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    email      text NOT NULL UNIQUE CHECK (email = lower(email)),
    created_at timestamptz NOT NULL DEFAULT now()
);

-- The cookie holds a token; the table keeps only its SHA-256
CREATE TABLE sessions (
    token_hash text PRIMARY KEY,
    user_id    bigint NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    expires_at timestamptz NOT NULL
);

-- A sign-in that was tried and hasn't succeeded. A PIN of Computicket is 4 digits, so only a few tries are let through
CREATE TABLE sign_in_attempts (
    id         bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id    bigint NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX sign_in_attempts_user_id ON sign_in_attempts (user_id);

-- A day and the times a visit may start between, in the time of Copenhagen, also for a day KAI hasn't opened yet
CREATE TABLE wishes (
    id         bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id    bigint NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    day        date NOT NULL,
    from_time  time NOT NULL,
    to_time    time NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now(),
    CHECK (from_time < to_time),
    UNIQUE (user_id, day, from_time, to_time)
);
CREATE INDEX wishes_day ON wishes (day);

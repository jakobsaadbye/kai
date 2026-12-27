-- What a user watches is the start times of a day, not a range, and the times of KAI are kept so the website shows them

ALTER TABLE users ADD COLUMN name text NOT NULL DEFAULT '';   -- Of the Computicket profile, from the last sign-in

CREATE TABLE watches (
    id         bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id    bigint NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    day        date NOT NULL,
    start_time time NOT NULL,                        -- In the time of Copenhagen, also of a day KAI hasn't opened yet
    created_at timestamptz NOT NULL DEFAULT now(),
    UNIQUE (user_id, day, start_time)
);
CREATE INDEX watches_day ON watches (day);

-- A range becomes the usual times of KAI within it, or its start when there are none
INSERT INTO watches (user_id, day, start_time)
SELECT DISTINCT w.user_id, w.day, coalesce(u.start_time, w.from_time)
FROM wishes w
LEFT JOIN (VALUES (time '07:00'), ('09:30'), ('14:20'), ('16:40'), ('19:00')) u (start_time)
    ON u.start_time BETWEEN w.from_time AND w.to_time;

DROP TABLE free_times;
DROP TABLE wishes;

-- The times that opened for a watch. A time that is taken and opens again is a new row, so it is mailed again
CREATE TABLE free_times (
    id         bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    watch_id   bigint NOT NULL REFERENCES watches(id) ON DELETE CASCADE,
    slot_id    bigint NOT NULL,                      -- The id of the time at Computicket
    start_time time NOT NULL,                        -- On the day of the watch
    end_time   time NOT NULL,
    free_spots integer NOT NULL,
    found_at   timestamptz NOT NULL DEFAULT now(),
    gone_at    timestamptz,                          -- NULL while it is free
    mailed_at  timestamptz                           -- NULL until the user is told
);
CREATE UNIQUE INDEX free_times_free ON free_times (watch_id, slot_id) WHERE gone_at IS NULL;

-- The times KAI has open for booking, as the last check found them, also those that are full
CREATE TABLE kai_times (
    id         bigint PRIMARY KEY,                   -- The id of the time at Computicket
    day        date NOT NULL,
    start_time time NOT NULL,
    end_time   time NOT NULL,
    free_spots integer NOT NULL
);

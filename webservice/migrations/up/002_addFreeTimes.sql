-- The times that opened for a wish. A time that is taken and opens again is a new row, so it is mailed again

CREATE TABLE free_times (
    id         bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    wish_id    bigint NOT NULL REFERENCES wishes(id) ON DELETE CASCADE,
    slot_id    bigint NOT NULL,                      -- The id of the time at Computicket
    start_time time NOT NULL,                        -- On the day of the wish
    end_time   time NOT NULL,
    free_spots integer NOT NULL,
    found_at   timestamptz NOT NULL DEFAULT now(),
    gone_at    timestamptz,                          -- NULL while it is free
    mailed_at  timestamptz                           -- NULL until the user is told
);
CREATE UNIQUE INDEX free_times_free ON free_times (wish_id, slot_id) WHERE gone_at IS NULL;

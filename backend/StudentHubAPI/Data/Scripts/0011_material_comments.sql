CREATE TABLE komentar_gradiva (
    id SERIAL PRIMARY KEY,
    gradivo_id INTEGER NOT NULL REFERENCES gradivo (id) ON DELETE CASCADE,
    uporabnik_id INTEGER NOT NULL REFERENCES uporabnik (id) ON DELETE CASCADE,
    besedilo TEXT NOT NULL CHECK (char_length(besedilo) <= 512 AND besedilo ~ '[^[:space:]]'),
    ustvarjeno_dne TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX komentar_gradiva_vrstni_red_idx ON komentar_gradiva (gradivo_id, ustvarjeno_dne, id);
CREATE INDEX komentar_gradiva_uporabnik_idx ON komentar_gradiva (uporabnik_id);

import { connect } from './connect.js';
import upload from 'pg-upload';

const db = await connect();
const timestamp = (await db.query('select now() as timestamp')).rows[0]['timestamp'];
console.log(`Recreating database on ${timestamp}...`);

// Tabeller, der peger på andre, slettes først
await db.query('drop table if exists playlist_track');
await db.query('drop table if exists playlists');
await db.query('drop table if exists likes');
await db.query('drop table if exists tracks');
await db.query('drop table if exists albums');
await db.query('drop table if exists artists');
await db.query('drop table if exists genres');
await db.query('drop table if exists users');

// Tabeller, som andre peger på, oprettes først
await db.query(`
    create table artists (
        artist_id   integer primary key,                 -- entydighed
        stage_name  text not null,                       -- fuldstændighed
        nationality char(2)
    )
`);
await db.query(`
    create table genres (
        genre_id    integer primary key,                 -- entydighed
        name        text not null,                       -- fuldstændighed
        description text
    )
`);
await db.query(`
    create table users (
        user_id     bigint primary key,                  -- entydighed
        signed_up   timestamp,
        active      boolean,
        screen_name text not null,                       -- fuldstændighed
        email       text unique                          -- entydighed
    )
`);
await db.query(`
    create table albums (
        album_id         integer primary key,            -- entydighed
        artist_id        integer references artists,     -- konsistens (fremmednøgle)
        release_date     date,
        title            text not null,                  -- fuldstændighed
        riaa_certificate text
    )
`);
await db.query(`
    create table tracks (
        track_id      integer primary key,               -- entydighed
        album_id      integer references albums,         -- konsistens (fremmednøgle)
        media_type_id integer,
        genre_id      integer references genres,         -- konsistens (fremmednøgle)
        milliseconds  integer,
        bytes         bigint,
        unit_price    numeric(10, 2) constraint price_not_negative check (unit_price >= 0),  -- gyldighed
        title         text not null                      -- fuldstændighed
    )
`);
await db.query(`
    create table likes (
        user_id  bigint references users,                -- konsistens (fremmednøgle)
        track_id integer references tracks,              -- konsistens (fremmednøgle)
        liked_on timestamp default now(),
        primary key (user_id, track_id)                  -- entydighed: én like pr. sang pr. bruger
    )
`);
await db.query(`
    create table playlists (
        playlist_id bigint primary key,                  -- entydighed
        user_id     bigint references users,             -- konsistens (fremmednøgle)
        created     timestamp,
        name        text
    )
`);
await db.query(`
    create table playlist_track (
        playlist_id bigint references playlists,         -- konsistens (fremmednøgle)
        track_id    integer references tracks,           -- konsistens (fremmednøgle)
        primary key (playlist_id, track_id)              -- entydighed
    )
`);

// Data uploades i samme rækkefølge, som tabellerne er oprettet
await upload(db, 'db/artists.csv', `
    copy artists (artist_id, stage_name, nationality)
    from stdin
    with csv encoding 'UTF-8'
`);
await upload(db, 'db/genres.csv', `
    copy genres (name, genre_id, description)
    from stdin
    with csv encoding 'UTF-8'
`);
await upload(db, 'db/users.csv', `
    copy users (user_id, screen_name, email, active, signed_up)
    from stdin
    with csv encoding 'UTF-8'
`);
await upload(db, 'db/albums.csv', `
    copy albums (album_id, title, artist_id, release_date, riaa_certificate)
    from stdin
    with csv header encoding 'UTF-8'
`);
await upload(db, 'db/tracks.csv', `
    copy tracks (track_id, title, album_id, media_type_id, genre_id, milliseconds, bytes, unit_price)
    from stdin
    with csv header encoding 'win1252'
`);
await upload(db, 'db/playlists.csv', `
    copy playlists (playlist_id, created, user_id, name)
    from stdin
    with csv header encoding 'UTF-8'
`);
await upload(db, 'db/playlist_track.csv', `
    copy playlist_track (playlist_id, track_id)
    from stdin
    with csv header encoding 'UTF-8'
`);

// Indexes, så databasen ikke skal læse alle rækker igennem
await db.query('create index on tracks (title)');      // søgefeltet
await db.query('create index on tracks (album_id)');   // join med albums
await db.query('create index on tracks (genre_id)');   // playlisterne
await db.query('create index on albums (artist_id)');  // join med artists

await db.end();
console.log('Database successfully recreated.');
import { connect } from './connect.js';                           // bruges i 4
import upload from 'pg-upload';

const db = await connect();                                       // bruges i 5, 9–16, 19–99, 102–136, 138
const timestamp = (await db.query('select now() as timestamp')).rows[0]['timestamp'];
console.log(`Recreating database on ${timestamp}...`);

// Tabeller, der peger på andre, slettes først
await db.query('drop table if exists playlist_track');            // tabel i 94
await db.query('drop table if exists playlists');                 // tabel i 84
await db.query('drop table if exists likes');                     // tabel i 74
await db.query('drop table if exists tracks');                    // tabel i 60
await db.query('drop table if exists albums');                    // tabel i 49
await db.query('drop table if exists artists');                   // tabel i 20
await db.query('drop table if exists genres');                    // tabel i 29
await db.query('drop table if exists users');                     // tabel i 38

// artists: primærnøgle og navn må ikke være tomt
await db.query(`
    create table artists (                                        -- bruges af 51 · data fra 102
        artist_id        integer          primary key,
        stage_name       text             not null,
        nationality      char(2)
    )
`);

// genres: primærnøgle og navn må ikke være tomt
await db.query(`
    create table genres (                                         -- bruges af 64 · data fra 107
        genre_id         integer          primary key,
        name             text             not null,
        description      text
    )
`);

// users: primærnøgle, navn må ikke være tomt, ingen ens e-mails
await db.query(`
    create table users (                                          -- bruges af 75, 86 · data fra 112
        user_id          bigint           primary key,
        signed_up        timestamp,
        active           boolean,
        screen_name      text             not null,
        email            text             unique
    )
`);

// albums: primærnøgle og fremmednøgle til artists
await db.query(`
    create table albums (                                         -- bruges af 62 · data fra 117
        album_id         integer          primary key,
        artist_id        integer          references artists,     -- → 20
        release_date     date,
        title            text             not null,
        riaa_certificate text
    )
`);

// tracks: primærnøgle, fremmednøgler til albums og genres, prisen må ikke være negativ
await db.query(`
    create table tracks (                                         -- bruges af 76, 96 · data fra 122
        track_id         integer          primary key,
        album_id         integer          references albums,      -- → 49
        media_type_id    integer,
        genre_id         integer          references genres,      -- → 29
        milliseconds     integer,
        bytes            bigint,
        unit_price       numeric(10, 2)   check (unit_price >= 0),
        title            text             not null
    )
`);

// likes: fremmednøgler til users og tracks, samme sang kan kun likes én gang pr. bruger
await db.query(`
    create table likes (                                          -- bruges i server.js 84, 94, 104, 117
        user_id          bigint           references users,       -- → 38
        track_id         integer          references tracks,      -- → 60
        liked_on         timestamp        default now(),
        primary key (user_id, track_id)
    )
`);

// playlists: primærnøgle og fremmednøgle til users
await db.query(`
    create table playlists (                                      -- bruges af 95 · data fra 127
        playlist_id      bigint           primary key,
        user_id          bigint           references users,       -- → 38
        created          timestamp,
        name             text
    )
`);

// playlist_track: fremmednøgler til playlists og tracks, samme sang kun én gang pr. playliste
await db.query(`
    create table playlist_track (                                 -- data fra 132
        playlist_id      bigint           references playlists,   -- → 84
        track_id         integer          references tracks,      -- → 60
        primary key (playlist_id, track_id)
    )
`);

// Data uploades i samme rækkefølge, som tabellerne er oprettet
await upload(db, 'db/artists.csv', `
    copy artists (artist_id, stage_name, nationality)
    from stdin
    with csv encoding 'UTF-8'
`);                                                               // fylder tabellen i 20
await upload(db, 'db/genres.csv', `
    copy genres (name, genre_id, description)
    from stdin
    with csv encoding 'UTF-8'
`);                                                               // fylder tabellen i 29
await upload(db, 'db/users.csv', `
    copy users (user_id, screen_name, email, active, signed_up)
    from stdin
    with csv encoding 'UTF-8'
`);                                                               // fylder tabellen i 38
await upload(db, 'db/albums.csv', `
    copy albums (album_id, title, artist_id, release_date, riaa_certificate)
    from stdin
    with csv header encoding 'UTF-8'
`);                                                               // fylder tabellen i 49
await upload(db, 'db/tracks.csv', `
    copy tracks (track_id, title, album_id, media_type_id, genre_id, milliseconds, bytes, unit_price)
    from stdin
    with csv header encoding 'win1252'
`);                                                               // fylder tabellen i 60
await upload(db, 'db/playlists.csv', `
    copy playlists (playlist_id, created, user_id, name)
    from stdin
    with csv header encoding 'UTF-8'
`);                                                               // fylder tabellen i 84
await upload(db, 'db/playlist_track.csv', `
    copy playlist_track (playlist_id, track_id)
    from stdin
    with csv header encoding 'UTF-8'
`);                                                               // fylder tabellen i 94

await db.end();
console.log('Database successfully recreated.');
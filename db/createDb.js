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

// artists: primærnøgle og navn må ikke være tomt
await db.query(`
    create table artists (
        artist_id        integer          primary key,
        stage_name       text             not null,
        nationality      char(2)
    )
`);

// genres: primærnøgle og navn må ikke være tomt
await db.query(`
    create table genres (
        genre_id         integer          primary key,
        name             text             not null,
        description      text
    )
`);

// users: primærnøgle, navn må ikke være tomt, ingen ens e-mails
await db.query(`
    create table users (
        user_id          bigint           primary key,
        signed_up        timestamp,
        active           boolean,
        screen_name      text             not null,
        email            text             unique
    )
`);

// albums: primærnøgle og fremmednøgle til artists
await db.query(`
    create table albums (
        album_id         integer          primary key,
        artist_id        integer          references artists,
        release_date     date,
        title            text             not null,
        riaa_certificate text
    )
`);

// tracks: primærnøgle, fremmednøgler til albums og genres, prisen må ikke være negativ
await db.query(`
    create table tracks (
        track_id         integer          primary key,
        album_id         integer          references albums,
        media_type_id    integer,
        genre_id         integer          references genres,
        milliseconds     integer,
        bytes            bigint,
        unit_price       numeric(10, 2)   check (unit_price >= 0),
        title            text             not null
    )
`);

// likes: fremmednøgler til users og tracks, samme sang kan kun likes én gang pr. bruger
await db.query(`
    create table likes (
        user_id          bigint           references users,
        track_id         integer          references tracks,
        liked_on         timestamp        default now(),
        primary key (user_id, track_id)
    )
`);

// playlists: primærnøgle og fremmednøgle til users
await db.query(`
    create table playlists (
        playlist_id      bigint           primary key,
        user_id          bigint           references users,
        created          timestamp,
        name             text
    )
`);

// playlist_track: fremmednøgler til playlists og tracks, samme sang kun én gang pr. playliste
await db.query(`
    create table playlist_track (
        playlist_id      bigint           references playlists,
        track_id         integer          references tracks,
        primary key (playlist_id, track_id)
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

await db.end();
console.log('Database successfully recreated.');
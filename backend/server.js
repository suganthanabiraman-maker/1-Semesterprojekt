import express from 'express';
import { pool } from '../db/connect.js';                          // bruges i 4

const db = pool();                                                // bruges i 21, 33, 53, 67, 83, 93, 102, 115

const port = 3002;                                                // bruges i 18, 133
const server = express();
server.use(express.static('frontend'));
server.use(onEachRequest);                                        // går til 136
server.get('/api/nextTrack', onGetNextTrack);                     // går til 20 · kaldes fra script.js 144 (url 134)
server.get('/api/genre/:genre/nextTrack', onGetNextTrackForGenre);  // går til 31 · kaldes fra script.js 144 (url 137)
server.get('/api/genre/:genre/tracks', onGetTracksForGenre);      // går til 50 · kaldes fra script.js 163
server.get('/api/search', onGetSearch);                           // går til 65 · kaldes fra script.js 54
server.post('/api/user/:user/like/:track', onPostLike);           // går til 80 · kaldes fra script.js 213
server.delete('/api/user/:user/like/:track', onDeleteLike);    // NYT  // går til 90 · kaldes fra script.js 224
server.get('/api/user/:user/likes', onGetLikesForUser);           // går til 100 · kaldes fra script.js 231, 282
server.get('/api/user/:user/likedTrack', onGetLikedTrack);        // går til 113 · kaldes fra script.js 144 (url 141)
server.listen(port, onServerReady);                               // går til 132

async function onGetNextTrack(request, response) {                // kaldes fra 10
    const dbResult = await db.query(`
        select   tracks.track_id, tracks.title, stage_name, albums.title as album, milliseconds
        from     tracks
        join     albums using (album_id)
        join     artists using (artist_id)
        order by random()
        limit    1`);
    response.json(dbResult.rows[0]);                              // svar til script.js 151
}

async function onGetNextTrackForGenre(request, response) {        // kaldes fra 11
    const genre = request.params.genre;                           // bruges i 41
    const dbResult = await db.query(`
        select   tracks.track_id, tracks.title, stage_name, albums.title as album, milliseconds
        from     tracks
        join     albums using (album_id)
        join     artists using (artist_id)
        join     genres using (genre_id)
        where    genres.name = $1
        order by random()
        limit    1`, [genre]);
    const rows = dbResult.rows;
    if (rows.length === 0) {
        response.sendStatus(404);                                 // svar til script.js 146
    } else {
        response.json(rows[0]);                                   // svar til script.js 151
    }
}
// Hent alle sange fra en genre
async function onGetTracksForGenre(request, response) {           // kaldes fra 12
    const genre = request.params.genre;                           // bruges i 60

    const dbResult = await db.query(`
        select tracks.track_id, tracks.title, stage_name, albums.title as album
        from tracks
        join albums using (album_id)
        join artists using (artist_id)
        join genres using (genre_id)
        where genres.name = $1
        order by tracks.title asc`, [genre]);

    response.json(dbResult.rows);                                 // svar til script.js 164
}

async function onGetSearch(request, response) {                   // kaldes fra 13
    const text = request.query.text;                              // kommer fra script.js 54 · bruges i 76
    const dbResult = await db.query(`
        select   tracks.track_id, tracks.title, stage_name, albums.title as album
        from     tracks
        join     albums using (album_id)
        join     artists using (artist_id)
        where    tracks.title ilike $1
        or       stage_name ilike $1
        or       albums.title ilike $1
        order by tracks.title asc
        limit    10`, [text + '%']);          // ÆNDRET: før stod der ['%' + text + '%']
    response.json(dbResult.rows);                                 // svar til script.js 55
}

async function onPostLike(request, response) {                    // kaldes fra 14
    const user = request.params.user;                             // bruges i 85
    const track = request.params.track;                           // bruges i 85
    await db.query(`
        insert into likes (user_id, track_id)                     -- likes-tabellen: createDb.js 74
        values ($1, $2)`, [user, track]);
    response.sendStatus(201);                                     // svar til script.js 213
}

// NYT: slet et like
async function onDeleteLike(request, response) {                  // kaldes fra 15
    const user = request.params.user;                             // bruges i 96
    const track = request.params.track;                           // bruges i 96
    await db.query(`
        delete from likes                                         -- likes-tabellen: createDb.js 74
        where  user_id = $1
        and    track_id = $2`, [user, track]);
    response.sendStatus(200);                                     // svar til script.js 224
}

async function onGetLikesForUser(request, response) {             // kaldes fra 16
    const user = request.params.user;                             // bruges i 109
    const dbResult = await db.query(`
        select   tracks.track_id, tracks.title, stage_name
        from     likes
        join     tracks using (track_id)
        join     albums using (album_id)
        join     artists using (artist_id)
        where    user_id = $1
        order by tracks.title asc`, [user]);   // NYT: tracks.track_id tilføjet
    response.json(dbResult.rows);                                 // svar til script.js 232, 283
}

async function onGetLikedTrack(request, response) {               // kaldes fra 17
    const user = request.params.user;                             // bruges i 123
    const dbResult = await db.query(`
        select   tracks.track_id, tracks.title, stage_name, albums.title as album
        from     likes
        join     tracks using (track_id)
        join     albums using (album_id)
        join     artists using (artist_id)
        where    user_id = $1
        order by random()
        limit    1`, [user]);
    const rows = dbResult.rows;
    if (rows.length === 0) {
        response.sendStatus(404);                                 // svar til script.js 146
    } else {
        response.json(rows[0]);                                   // svar til script.js 151
    }
}

function onServerReady() {                                        // kaldes fra 18
    console.log('Webserver running on port', port);
}

function onEachRequest(request, response, next) {                 // kaldes fra 9
    console.log(new Date(), request.method, request.url);
    next();
}
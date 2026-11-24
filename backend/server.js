import express from 'express';
import { pool } from '../db/connect.js';

const db = pool();

const port = 3002;
const server = express();
server.use(express.static('frontend'));
server.use(onEachRequest);
server.get('/api/nextTrack', onGetNextTrack);
server.get('/api/genre/:genre/nextTrack', onGetNextTrackForGenre);
server.get('/api/genre/:genre/tracks', onGetTracksForGenre);
server.get('/api/search', onGetSearch);
server.post('/api/user/:user/like/:track', onPostLike);
server.delete('/api/user/:user/like/:track', onDeleteLike);    // NYT
server.get('/api/user/:user/likes', onGetLikesForUser);
server.get('/api/user/:user/likedTrack', onGetLikedTrack);
server.listen(port, onServerReady);

async function onGetNextTrack(request, response) {
    const dbResult = await db.query(`
        select   tracks.track_id, tracks.title, stage_name, albums.title as album, milliseconds
        from     tracks
        join     albums using (album_id)
        join     artists using (artist_id)
        order by random()
        limit    1`);
    response.json(dbResult.rows[0]);
}

async function onGetNextTrackForGenre(request, response) {
    const genre = request.params.genre;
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
        response.sendStatus(404);
    } else {
        response.json(rows[0]);
    }
}
// Hent alle sange fra en genre
async function onGetTracksForGenre(request, response) {
    const genre = request.params.genre;

    const dbResult = await db.query(`
        select tracks.track_id, tracks.title, stage_name, albums.title as album
        from tracks
        join albums using (album_id)
        join artists using (artist_id)
        join genres using (genre_id)
        where genres.name = $1
        order by tracks.title asc`, [genre]);

    response.json(dbResult.rows);
}

async function onGetSearch(request, response) {
    const text = request.query.text;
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
    response.json(dbResult.rows);
}

async function onPostLike(request, response) {
    const user = request.params.user;
    const track = request.params.track;
    await db.query(`
        insert into likes (user_id, track_id)
        values ($1, $2)`, [user, track]);
    response.sendStatus(201);
}

// NYT: slet et like
async function onDeleteLike(request, response) {
    const user = request.params.user;
    const track = request.params.track;
    await db.query(`
        delete from likes
        where  user_id = $1
        and    track_id = $2`, [user, track]);
    response.sendStatus(200);
}

async function onGetLikesForUser(request, response) {
    const user = request.params.user;
    const dbResult = await db.query(`
        select   tracks.track_id, tracks.title, stage_name
        from     likes
        join     tracks using (track_id)
        join     albums using (album_id)
        join     artists using (artist_id)
        where    user_id = $1
        order by tracks.title asc`, [user]);   // NYT: tracks.track_id tilføjet
    response.json(dbResult.rows);
}

async function onGetLikedTrack(request, response) {
    const user = request.params.user;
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
        response.sendStatus(404);
    } else {
        response.json(rows[0]);
    }
}

function onServerReady() {
    console.log('Webserver running on port', port);
}

function onEachRequest(request, response, next) {
    console.log(new Date(), request.method, request.url);
    next();
}
import express from 'express';
import { pool } from '../db/connect.js';

const db = pool();

const port = 3002;
const server = express();
server.use(express.static('frontend'));
server.use(onEachRequest);
server.get('/api/nextTrack', onGetNextTrack);
server.get('/api/genre/:genre/nextTrack', onGetNextTrackForGenre);
server.get('/api/search', onGetSearch); 
server.listen(port, onServerReady);

async function onGetNextTrack(request, response) {
    const dbResult = await db.query(`
        select   tracks.title, stage_name, albums.title as album, milliseconds
        from     tracks
        join     albums using (album_id)
        join     artists using (artist_id)
        order by random()                   
        limit    1`);
    response.json(dbResult.rows[0]);
    // det der order by random???? jeg ved ikke om det noget vi har lært.
}

async function onGetNextTrackForGenre(request, response) {
    const genre = request.params.genre;
    const dbResult = await db.query(`
        select   tracks.title, stage_name, albums.title as album, milliseconds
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

async function onGetSearch(request, response) {
    const text = request.query.text;
    const dbResult = await db.query(`
        select   tracks.title, stage_name, albums.title as album
        from     tracks
        join     albums using (album_id)
        join     artists using (artist_id)
        where    tracks.title ilike $1
        or       stage_name ilike $1
        or       albums.title ilike $1
        order by tracks.title asc
        limit    10`, ['%' + text + '%']);
    response.json(dbResult.rows);
}


function onServerReady() {
    console.log('Webserver running on port', port);
}

function onEachRequest(request, response, next) {
    console.log(new Date(), request.method, request.url);
    next();
}
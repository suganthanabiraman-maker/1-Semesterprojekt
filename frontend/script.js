// Find tingene på siden
const searchInput = document.getElementById('soegefelt');         // bruges i 47, 74
const suggestions = document.getElementById('forslag');           // bruges i 48, 61, 67, 73
const queue = document.getElementById('koe');                     // bruges i 122, 128–130, 161, 177, 197–201, 280, 295, 303, 322
const nowPlaying = document.getElementById('nu-spiller');         // bruges i 79, 82, 147, 169, 288, 304
const nextButton = document.getElementById('naeste');             // bruges i 28
const previousButton = document.getElementById('forrige');        // bruges i 29
const playButton = document.getElementById('afspil');             // bruges i 30, 86, 93, 96, 315
const userSelect = document.getElementById('bruger');             // bruges i 32, 141, 212, 223, 230, 282
const likeButton = document.getElementById('like');               // bruges i 31
const likesList = document.getElementById('mine-likes');          // bruges i 33, 219, 234, 240
const clearQueueButton = document.getElementById('ryd-koe');        // NYT: Ryd køen-knappen  // bruges i 34

// Appens hukommelse
let currentGenre = '';                                            // sættes i 157, 246–271, 277, 309 · bruges i 136, 140
let currentTrackId = '';                                          // sættes i 83, 310 · bruges i 80, 208, 213
let previousText = '';                                            // sættes i 79, 311 · bruges i 110, 114
let previousId = '';                                              // sættes i 80, 312 · bruges i 114
let isPlaying = false;                                            // sættes i 85, 92, 95, 314 · bruges i 91

// Husk sangene i den valgte playliste
let playlistTracks = [];                                          // sættes i 159, 166, 278, 285, 306, 323 · bruges i 102, 119–121, 186
let playlistIndex = 0;                                            // sættes i 104, 160, 279, 307, 324 · bruges i 103, 120–122, 186, 198

// Kobl handlinger til funktioner
searchInput.addEventListener('input', onSearch);                  // går til 46
suggestions.addEventListener('click', onClickSuggestion);         // går til 66
nextButton.addEventListener('click', onClickNext);                // går til 118
previousButton.addEventListener('click', onClickPrevious);        // går til 101
playButton.addEventListener('click', onClickPlay);                // går til 90
likeButton.addEventListener('click', onClickLike);                // går til 207
userSelect.addEventListener('change', onChangeUser);              // går til 302
likesList.addEventListener('click', onClickDeleteLike);           // går til 218
clearQueueButton.addEventListener('click', onClickClearQueue);         // NYT: klik på Ryd køen  // går til 321
document.getElementById('rolig-middag').addEventListener('click', onClickRoligMiddag);  // går til 245
document.getElementById('fest').addEventListener('click', onClickFest);  // går til 250
document.getElementById('loebetur').addEventListener('click', onClickLoebetur);  // går til 255
document.getElementById('studiefokus').addEventListener('click', onClickStudiefokus);  // går til 260
document.getElementById('late-night').addEventListener('click', onClickLateNight);  // går til 265
document.getElementById('chill-lounge').addEventListener('click', onClickChillLounge);  // går til 270
document.getElementById('mine-likes-playlist').addEventListener('click', onClickMineLikes);  // går til 276

showLikes();                                                      // går til 229

// Søgning: viser forslag under søgefeltet, mens man skriver
async function onSearch() {                                       // kaldes fra 26
    const text = searchInput.value;
    suggestions.innerHTML = '';

    if (text === '') {
        return;
    }

    const response = await fetch(`/api/search?text=${text}`);     // går til server.js 13 → 65
    const tracks = await response.json();

    for (let i = 0; i < tracks.length; i++) {
        const li = document.createElement('li');
        li.textContent = `${tracks[i].title} – ${tracks[i].stage_name}`;
        li.id = tracks[i].track_id;
        suggestions.appendChild(li);
    }
}

// Klik på et forslag: sangen spiller i afspilleren
function onClickSuggestion(event) {                               // kaldes fra 27
    if (event.target === suggestions) {
        return;
    }

    playTrack(event.target.textContent, event.target.id);         // går til 78

    suggestions.innerHTML = '';
    searchInput.value = '';
}

// Spil en sang – bruges af alle knapperne
function playTrack(text, id) {                                    // kaldes fra 71, 114, 129, 152, 194
    previousText = nowPlaying.textContent;
    previousId = currentTrackId;

    nowPlaying.textContent = text;
    currentTrackId = id;

    isPlaying = true;
    playButton.textContent = '⏸';
}

// ▶ / ⏸ – skift mellem afspil og pause
function onClickPlay() {                                          // kaldes fra 30
    if (isPlaying) {
        isPlaying = false;
        playButton.textContent = '▶';
    } else {
        isPlaying = true;
        playButton.textContent = '⏸';
    }
}

// ⏮ – gå tilbage til den forrige sang
function onClickPrevious() {                                      // kaldes fra 29
    if (playlistTracks.length > 0) {
        if (playlistIndex > 0) {
            playlistIndex--;
            playPlaylistTrack();                                  // går til 185
        }
        return;
    }

    if (previousText === '' || previousText === 'Nu spiller') {
        return;
    }

    playTrack(previousText, previousId);                          // går til 78
}

// ⏭ – næste sang: fjern den afspillede sang fra køen
async function onClickNext() {                                    // kaldes fra 28
    if (playlistTracks.length > 0) {
        if (playlistIndex < playlistTracks.length - 1) {
            playlistTracks.splice(playlistIndex, 1);
            queue.children[playlistIndex].remove();
            playPlaylistTrack();                                  // går til 185
        }
        return;
    }

    if (queue.children.length > 0) {
        playTrack(queue.children[0].textContent, queue.children[0].id);  // går til 78
        queue.children[0].remove();
        return;
    }

    let url = '/api/nextTrack';                                   // server.js 10 → 20

    if (currentGenre !== '') {
        url = `/api/genre/${currentGenre}/nextTrack`;             // server.js 11 → 31
    }

    if (currentGenre === 'likes') {
        url = `/api/user/${userSelect.value}/likedTrack`;         // server.js 17 → 113
    }

    const response = await fetch(url);                            // sender url fra 134 / 137 / 141

    if (response.status === 404) {                                // svar fra server.js 44 / 126
        nowPlaying.textContent = 'Du har ingen likes endnu';
        return;
    }

    const track = await response.json();
    playTrack(`${track.title} – ${track.stage_name} (${track.album})`, track.track_id);  // går til 78
}

// Hent sangene fra den valgte playliste
async function loadPlaylist(genre) {                              // kaldes fra 247, 252, 257, 262, 267, 272
    currentGenre = genre;

    playlistTracks = [];
    playlistIndex = 0;
    queue.innerHTML = '';

    const response = await fetch(`/api/genre/${genre}/tracks`);   // går til server.js 12 → 50
    const tracks = await response.json();

    playlistTracks = tracks;

    if (tracks.length === 0) {
        nowPlaying.textContent = 'Ingen sange i playlisten';
        return;
    }

    // Vis sangene i køen
    for (let i = 0; i < tracks.length; i++) {
        const li = document.createElement('li');
        li.textContent = `${tracks[i].title} – ${tracks[i].stage_name}`;
        queue.appendChild(li);
    }

    // Start den første sang
    playPlaylistTrack();                                          // går til 185
}

// Spil sangen fra playlisten
function playPlaylistTrack() {                                    // kaldes fra 105, 123, 181, 298
    const track = playlistTracks[playlistIndex];

    let text = `${track.title} – ${track.stage_name}`;

    if (track.album) {
        text += ` (${track.album})`;
    }

    playTrack(text, track.track_id);                              // går til 78

    // Marker den aktuelle sang med grøn tekst
    for (let i = 0; i < queue.children.length; i++) {
        if (i === playlistIndex) {
            queue.children[i].style.color = '#1db954';
        } else {
            queue.children[i].style.color = 'white';
        }
    }
}

// Gem et like og opdatér listen
async function onClickLike() {                                    // kaldes fra 31
    if (currentTrackId === '') {
        return;
    }

    const user = userSelect.value;
    await fetch(`/api/user/${user}/like/${currentTrackId}`, { method: 'POST' });  // går til server.js 14 → 80
    showLikes();                                                  // går til 229
}

// Klik på en sang i "Mine likes" for at slette den
async function onClickDeleteLike(event) {                         // kaldes fra 33
    if (event.target === likesList) {
        return;
    }

    const user = userSelect.value;
    await fetch(`/api/user/${user}/like/${event.target.id}`, { method: 'DELETE' });  // går til server.js 15 → 90
    showLikes();                                                  // går til 229
}

// Vis brugerens likes i listen
async function showLikes() {                                      // kaldes fra 43, 214, 225, 317
    const user = userSelect.value;
    const response = await fetch(`/api/user/${user}/likes`);      // går til server.js 16 → 100
    const tracks = await response.json();

    likesList.innerHTML = '';

    for (let i = 0; i < tracks.length; i++) {
        const li = document.createElement('li');
        li.textContent = `${tracks[i].title} – ${tracks[i].stage_name}`;
        li.id = tracks[i].track_id;
        likesList.appendChild(li);
    }
}

// Playlisterne: hver vælger en genre og henter sangene
function onClickRoligMiddag() {                                   // kaldes fra 35
    currentGenre = 'Jazz';
    loadPlaylist(currentGenre);                                   // går til 156
}

function onClickFest() {                                          // kaldes fra 36
    currentGenre = 'Pop';
    loadPlaylist(currentGenre);                                   // går til 156
}

function onClickLoebetur() {                                      // kaldes fra 37
    currentGenre = 'Rock';
    loadPlaylist(currentGenre);                                   // går til 156
}

function onClickStudiefokus() {                                   // kaldes fra 38
    currentGenre = 'Classical';
    loadPlaylist(currentGenre);                                   // går til 156
}

function onClickLateNight() {                                     // kaldes fra 39
    currentGenre = 'Blues';
    loadPlaylist(currentGenre);                                   // går til 156
}

function onClickChillLounge() {                                   // kaldes fra 40
    currentGenre = 'Reggae';
    loadPlaylist(currentGenre);                                   // går til 156
}

// "Mine likes" virker som en playliste
async function onClickMineLikes() {                               // kaldes fra 41
    currentGenre = 'likes';
    playlistTracks = [];
    playlistIndex = 0;
    queue.innerHTML = '';

    const response = await fetch(`/api/user/${userSelect.value}/likes`);  // går til server.js 16 → 100
    const tracks = await response.json();

    playlistTracks = tracks;

    if (tracks.length === 0) {
        nowPlaying.textContent = 'Du har ingen likes endnu';
        return;
    }

    for (let i = 0; i < tracks.length; i++) {
        const li = document.createElement('li');
        li.textContent = `${tracks[i].title} – ${tracks[i].stage_name}`;
        queue.appendChild(li);
    }

    playPlaylistTrack();                                          // går til 185
}

// Når man skifter bruger, nulstilles afspilleren og køen
function onChangeUser() {                                         // kaldes fra 32
    queue.innerHTML = '';
    nowPlaying.textContent = 'Nu spiller';

    playlistTracks = [];
    playlistIndex = 0;

    currentGenre = '';
    currentTrackId = '';
    previousText = '';
    previousId = '';

    isPlaying = false;
    playButton.textContent = '▶';

    showLikes();                                                  // går til 229
}

// NYT: Ryd køen-knappen sletter alle sange i køen på én gang
function onClickClearQueue() {                                    // kaldes fra 34
    queue.innerHTML = '';      // fjern alle sange fra skærmen
    playlistTracks = [];       // glem playlistens sange
    playlistIndex = 0;         // start forfra
}
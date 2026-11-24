// Find tingene på siden
const searchInput = document.getElementById('soegefelt');
const suggestions = document.getElementById('forslag');
const queue = document.getElementById('koe');
const nowPlaying = document.getElementById('nu-spiller');
const nextButton = document.getElementById('naeste');
const previousButton = document.getElementById('forrige');
const playButton = document.getElementById('afspil');
const userSelect = document.getElementById('bruger');
const likeButton = document.getElementById('like');
const likesList = document.getElementById('mine-likes');

// Appens hukommelse
let currentGenre = '';
let currentTrackId = '';
let previousText = '';
let previousId = '';
let isPlaying = false;

// Husk sangene i den valgte playliste
let playlistTracks = [];
let playlistIndex = 0;

// Kobl handlinger til funktioner
searchInput.addEventListener('input', onSearch);
suggestions.addEventListener('click', onClickSuggestion);
queue.addEventListener('click', onClickQueue);
nextButton.addEventListener('click', onClickNext);
previousButton.addEventListener('click', onClickPrevious);
playButton.addEventListener('click', onClickPlay);
likeButton.addEventListener('click', onClickLike);
userSelect.addEventListener('change', onChangeUser);                    // ÆNDRET
likesList.addEventListener('click', onClickDeleteLike);
document.getElementById('rolig-middag').addEventListener('click', onClickRoligMiddag);
document.getElementById('fest').addEventListener('click', onClickFest);
document.getElementById('loebetur').addEventListener('click', onClickLoebetur);
document.getElementById('studiefokus').addEventListener('click', onClickStudiefokus);
document.getElementById('late-night').addEventListener('click', onClickLateNight);
document.getElementById('chill-lounge').addEventListener('click', onClickChillLounge);
document.getElementById('mine-likes-playlist').addEventListener('click', onClickMineLikes);

showLikes();

// Søgning: viser forslag under søgefeltet, mens man skriver
async function onSearch() {
    const text = searchInput.value;
    suggestions.innerHTML = '';

    if (text === '') {
        return;
    }

    const response = await fetch(`/api/search?text=${text}`);
    const tracks = await response.json();

    for (let i = 0; i < tracks.length; i++) {
        const li = document.createElement('li');
        li.textContent = `${tracks[i].title} – ${tracks[i].stage_name}`;
        li.id = tracks[i].track_id;                 // NYT: sangens id, så den kan likes
        suggestions.appendChild(li);
    }
}

// Klik på et forslag: sangen lægges i køen
// Klik på et forslag: sangen lægges i køen og spiller
function onClickSuggestion(event) {
    if (event.target === suggestions) {
        return;
    }

    if (playlistTracks.length > 0) {
        playlistTracks = [];
        playlistIndex = 0;
        currentGenre = '';
        queue.innerHTML = '';
    }

    const li = document.createElement('li');
    li.textContent = event.target.textContent;
    li.id = event.target.id;                                     // NYT: sangen i køen får også id
    queue.appendChild(li);

    playTrack(event.target.textContent, event.target.id);        // NYT: sangen spiller med det samme

    suggestions.innerHTML = '';
    searchInput.value = '';
}


// Fjern en sang fra playlisten
function onClickQueue(event) {
    if (event.target === queue) {
        return;
    }

    if (playlistTracks.length === 0) {
        return;
    }

    const index = Array.from(queue.children).indexOf(event.target);

    if (index === -1) {
        return;
    }

    playlistTracks.splice(index, 1);
    event.target.remove();

    if (index < playlistIndex) {
        playlistIndex--;
    }

    if (index === playlistIndex) {
        if (playlistIndex >= playlistTracks.length) {
            playlistIndex = playlistTracks.length - 1;
        }

        if (playlistTracks.length > 0) {
            playPlaylistTrack();
        } else {
            playlistIndex = 0;
            nowPlaying.textContent = 'Nu spiller';
            currentTrackId = '';
            isPlaying = false;
            playButton.textContent = '▶';
        }
    }
}

// Spil en sang – bruges af alle knapperne
function playTrack(text, id) {
    previousText = nowPlaying.textContent;
    previousId = currentTrackId;

    nowPlaying.textContent = text;
    currentTrackId = id;

    isPlaying = true;
    playButton.textContent = '⏸';
}

// ▶ / ⏸ – skift mellem afspil og pause
function onClickPlay() {
    if (isPlaying) {
        isPlaying = false;
        playButton.textContent = '▶';
    } else {
        isPlaying = true;
        playButton.textContent = '⏸';
    }
}

// ⏮ – gå tilbage til den forrige sang
function onClickPrevious() {
    if (playlistTracks.length > 0) {
        if (playlistIndex > 0) {
            playlistIndex--;
            playPlaylistTrack();
        }
        return;
    }

    if (previousText === '' || previousText === 'Nu spiller') {
        return;
    }

    playTrack(previousText, previousId);
}

// ⏭ – næste sang: fjern den afspillede sang fra køen
async function onClickNext() {
    if (playlistTracks.length > 0) {
        if (playlistIndex < playlistTracks.length - 1) {
            playlistTracks.splice(playlistIndex, 1);
            queue.children[playlistIndex].remove();
            playPlaylistTrack();
        }
        return;
    }

    if (queue.children.length > 0) {
        playTrack(queue.children[0].textContent, queue.children[0].id);   // NYT: id med fra køen
        queue.children[0].remove();
        return;
    }

    let url = '/api/nextTrack';

    if (currentGenre !== '') {
        url = `/api/genre/${currentGenre}/nextTrack`;
    }

    if (currentGenre === 'likes') {
        url = `/api/user/${userSelect.value}/likedTrack`;
    }

    const response = await fetch(url);

    if (response.status === 404) {
        nowPlaying.textContent = 'Du har ingen likes endnu';
        return;
    }

    const track = await response.json();
    playTrack(`${track.title} – ${track.stage_name} (${track.album})`, track.track_id);
}

// Hent sangene fra den valgte playliste
async function loadPlaylist(genre) {
    currentGenre = genre;

    playlistTracks = [];
    playlistIndex = 0;
    queue.innerHTML = '';

    const response = await fetch(`/api/genre/${genre}/tracks`);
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
    playPlaylistTrack();
}

// Spil sangen fra playlisten
function playPlaylistTrack() {
    const track = playlistTracks[playlistIndex];

    let text = `${track.title} – ${track.stage_name}`;

    if (track.album) {
        text += ` (${track.album})`;
    }

    playTrack(text, track.track_id);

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
async function onClickLike() {
    if (currentTrackId === '') {
        return;
    }

    const user = userSelect.value;
    await fetch(`/api/user/${user}/like/${currentTrackId}`, { method: 'POST' });
    showLikes();
}

// Klik på en sang i "Mine likes" for at slette den
async function onClickDeleteLike(event) {
    if (event.target === likesList) {
        return;
    }

    const user = userSelect.value;
    await fetch(`/api/user/${user}/like/${event.target.id}`, { method: 'DELETE' });
    showLikes();
}

// NYT: når man skifter bruger, nulstilles afspilleren og køen
function onChangeUser() {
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

    showLikes();
}

// Vis brugerens likes i listen
async function showLikes() {
    const user = userSelect.value;
    const response = await fetch(`/api/user/${user}/likes`);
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
function onClickRoligMiddag() {
    currentGenre = 'Jazz';
    loadPlaylist(currentGenre);
}

function onClickFest() {
    currentGenre = 'Pop';
    loadPlaylist(currentGenre);
}

function onClickLoebetur() {
    currentGenre = 'Rock';
    loadPlaylist(currentGenre);
}

function onClickStudiefokus() {
    currentGenre = 'Classical';
    loadPlaylist(currentGenre);
}

function onClickLateNight() {
    currentGenre = 'Blues';
    loadPlaylist(currentGenre);
}

function onClickChillLounge() {
    currentGenre = 'Reggae';
    loadPlaylist(currentGenre);
}

// "Mine likes" virker som en playliste
async function onClickMineLikes() {
    currentGenre = 'likes';
    playlistTracks = [];
    playlistIndex = 0;
    queue.innerHTML = '';

    const response = await fetch(`/api/user/${userSelect.value}/likes`);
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

    playPlaylistTrack();
}

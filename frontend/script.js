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

// Kobl handlinger til funktioner
searchInput.addEventListener('input', onSearch);
suggestions.addEventListener('click', onClickSuggestion);
nextButton.addEventListener('click', onClickNext);
previousButton.addEventListener('click', onClickPrevious);
playButton.addEventListener('click', onClickPlay);
likeButton.addEventListener('click', onClickLike);
userSelect.addEventListener('change', showLikes);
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
        suggestions.appendChild(li);
    }
}

// Klik på et forslag: sangen lægges i køen
function onClickSuggestion(event) {
    if (event.target === suggestions) {
        return;
    }

    const li = document.createElement('li');
    li.textContent = event.target.textContent;
    queue.appendChild(li);

    suggestions.innerHTML = '';
    searchInput.value = '';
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
    if (previousText === '' || previousText === 'Nu spiller') {
        return;
    }

    playTrack(previousText, previousId);
}

// ⏭ – næste sang: først fra køen, ellers fra den valgte playliste
async function onClickNext() {
    if (queue.children.length > 0) {
        playTrack(queue.children[0].textContent, '');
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

// Playlisterne: hver vælger en genre og henter en sang
function onClickRoligMiddag() {
    currentGenre = 'Jazz';
    onClickNext();
}

function onClickFest() {
    currentGenre = 'Pop';
    onClickNext();
}

function onClickLoebetur() {
    currentGenre = 'Rock';
    onClickNext();
}

function onClickStudiefokus() {
    currentGenre = 'Classical';
    onClickNext();
}

function onClickLateNight() {
    currentGenre = 'Blues';
    onClickNext();
}

function onClickChillLounge() {
    currentGenre = 'Reggae';
    onClickNext();
}

// "Mine likes" virker som en playliste
function onClickMineLikes() {
    currentGenre = 'likes';
    onClickNext();
}
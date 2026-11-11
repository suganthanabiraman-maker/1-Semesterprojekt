// Find tingene på siden
const searchInput = document.getElementById('soegefelt');
const suggestions = document.getElementById('forslag');
const queue = document.getElementById('koe');
const nowPlaying = document.getElementById('nu-spiller');
const nextButton = document.getElementById('naeste');

// Appens hukommelse: hvilken genre er valgt
let currentGenre = '';

// Kobl handlinger til funktioner
searchInput.addEventListener('input', onSearch);
suggestions.addEventListener('click', onClickSuggestion);
nextButton.addEventListener('click', onClickNext);
document.getElementById('rolig-middag').addEventListener('click', onClickRoligMiddag);
document.getElementById('fest').addEventListener('click', onClickFest);
document.getElementById('loebetur').addEventListener('click', onClickLoebetur);
document.getElementById('studiefokus').addEventListener('click', onClickStudiefokus);
document.getElementById('late-night').addEventListener('click', onClickLateNight);
document.getElementById('chill-lounge').addEventListener('click', onClickChillLounge);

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

// Næste sang: først fra køen, ellers fra den valgte genre
async function onClickNext() {
    if (queue.children.length > 0) {
        nowPlaying.textContent = queue.children[0].textContent;
        queue.children[0].remove();
        return;
    }

    let url = '/api/nextTrack';

    if (currentGenre !== '') {
        url = `/api/genre/${currentGenre}/nextTrack`;
    }

    const response = await fetch(url);
    const track = await response.json();
    nowPlaying.textContent = `${track.title} – ${track.stage_name} (${track.album})`;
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
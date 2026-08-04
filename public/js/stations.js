const form = document.getElementById('search-form');
const queryInput = document.getElementById('query');
const status = document.getElementById('status');
const resultsList = document.getElementById('results');
const player = document.getElementById('player');
const nowPlayingLabel = document.getElementById('now-playing-label');

async function fetchStations(params) {
  status.textContent = 'Buscando...';
  resultsList.innerHTML = '';

  try {
    const response = await fetch(`/api/stations/search?${params}`);
    if (!response.ok) throw new Error('Error del servidor');
    const stations = await response.json();
    renderResults(stations);
  } catch (err) {
    status.textContent = `No se pudo buscar: ${err.message}`;
  }
}

function searchByName(name) {
  fetchStations(new URLSearchParams({ name }));
}

function searchByTag(tag) {
  fetchStations(new URLSearchParams({ tag }));
}

function renderResults(stations) {
  if (stations.length === 0) {
    status.textContent = 'Sin resultados. Probá con otro término.';
    return;
  }
  status.textContent = `${stations.length} emisoras encontradas`;

  for (const station of stations) {
    const li = document.createElement('li');
    li.className = 'station-item';

    const img = document.createElement('img');
    img.src = station.favicon || '';
    img.alt = '';
    img.onerror = () => { img.style.display = 'none'; };

    const info = document.createElement('div');
    info.className = 'info';
    const name = document.createElement('div');
    name.className = 'name';
    name.textContent = station.name.trim();
    const meta = document.createElement('div');
    meta.className = 'meta';
    meta.textContent = [station.country, station.codec, station.bitrate ? `${station.bitrate}kbps` : null]
      .filter(Boolean)
      .join(' · ');
    info.append(name, meta);

    const playBtn = document.createElement('button');
    playBtn.className = 'play-btn';
    playBtn.textContent = '▶';
    playBtn.setAttribute('aria-label', `Escuchar ${station.name.trim()}`);
    playBtn.addEventListener('click', () => playStation(station));

    li.append(img, info, playBtn);
    resultsList.appendChild(li);
  }
}

function playStation(station) {
  player.src = station.url_resolved || station.url;
  player.play().catch((err) => {
    status.textContent = `No se pudo reproducir esta emisora: ${err.message}`;
  });
  nowPlayingLabel.innerHTML = `<span class="dot"></span> ${station.name.trim()}`;
}

form.addEventListener('submit', (event) => {
  event.preventDefault();
  const query = queryInput.value.trim();
  if (query) searchByName(query);
});

searchByTag('talk,news,politics');

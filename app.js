const form = document.querySelector('#game-form');
const input = document.querySelector('#game-url');
const error = document.querySelector('#error');
const stats = document.querySelector('#stats');
const refreshButton = document.querySelector('#refresh-btn');

let universeId = null;
let refreshTimer = null;

const ids = {
  playing: document.querySelector('#playing-count'),
  favorites: document.querySelector('#favorites-count'),
  visits: document.querySelector('#visits-count'),
  servers: document.querySelector('#servers-count'),
  name: document.querySelector('#game-name'),
  universe: document.querySelector('#game-id'),
  link: document.querySelector('#game-link'),
  art: document.querySelector('#game-art'),
  updated: document.querySelector('#last-updated'),
  totalCcu: document.querySelector('#total-ccu'),
  totalVisits: document.querySelector('#total-visits')
};

const formatNumber = (number) => new Intl.NumberFormat('en-US', {
  notation: 'compact',
  maximumFractionDigits: 1
}).format(number || 0);

function getUniverseFromUrl(value) {
  const text = value.trim();
  if (/^\d+$/.test(text)) return text;

  try {
    const url = new URL(text.startsWith('http') ? text : `https://${text}`);
    const match = url.href.match(/(?:games|universes)/(\d+)/i);
    if (match) return match[1];
  } catch (_) {}

  return null;
}

async function resolveUniverseId(value) {
  const detected = getUniverseFromUrl(value);
  if (!detected) throw new Error('Enter a valid Roblox game URL or numeric Universe/Place ID.');

  try {
    const universeResponse = await fetch(`https://apis.roblox.com/universes/v1/universes/${detected}`);
    if (universeResponse.ok) return detected;
  } catch (_) {}

  const placeResponse = await fetch(`https://apis.roblox.com/universes/v1/places/${detected}/universe`);
  if (placeResponse.ok) {
    const data = await placeResponse.json();
    if (data.universeId) return String(data.universeId);
  }

  return detected;
}

async function fetchGameData(id) {
  const [gamesResponse, universeResponse, serversResponse] = await Promise.all([
    fetch(`https://games.roblox.com/v1/games?universeIds=${id}`),
    fetch(`https://apis.roblox.com/universes/v1/universes/${id}`),
    fetch(`https://games.roblox.com/v1/games/${id}/servers/Public?sortOrder=Asc&limit=100`)
  ]);

  if (!gamesResponse.ok) throw new Error('Roblox could not find this game.');

  const gamesData = await gamesResponse.json();
  const game = gamesData.data?.[0];
  if (!game) throw new Error('No public game data was found for this ID.');

  const universeData = universeResponse.ok ? await universeResponse.json() : {};
  const serversData = serversResponse.ok ? await serversResponse.json() : { data: [] };

  const thumbnailResponse = await fetch(`https://thumbnails.roblox.com/v1/games/icons?universeIds=${id}&returnPolicy=PlaceHolder&size=512x512&format=Png&isCircular=false`);
  const thumbnails = thumbnailResponse.ok ? await thumbnailResponse.json() : { data: [] };

  return { game, universeData, serversData, thumbnail: thumbnails.data?.[0]?.imageUrl };
}

function updatePortfolioTotals(game) {
  const ccu = Number(game.playing) || 0;
  const visits = Number(game.visits) || 0;
  ids.totalCcu.textContent = formatNumber(ccu);
  ids.totalVisits.textContent = formatNumber(visits);
}

async function updateData() {
  if (!universeId) return;

  try {
    const data = await fetchGameData(universeId);
    const game = data.game;

    ids.name.textContent = game.name;
    ids.universe.textContent = `Universe ID: ${universeId}`;
    ids.playing.textContent = formatNumber(game.playing);
    ids.favorites.textContent = formatNumber(game.favoritedCount);
    ids.visits.textContent = formatNumber(game.visits);
    ids.servers.textContent = formatNumber(data.serversData.data?.length || 0);
    ids.link.href = `https://www.roblox.com/games/${game.rootPlaceId}`;

    updatePortfolioTotals(game);

    if (data.thumbnail) {
      ids.art.innerHTML = `<img src="${data.thumbnail}" alt="${game.name}">`;
    } else {
      ids.art.innerHTML = `<div class="game-placeholder">${game.name[0] || 'R'}</div>`;
    }

    ids.updated.textContent = new Intl.DateTimeFormat('en-US', {
      hour: 'numeric', minute: '2-digit', second: '2-digit'
    }).format(new Date());
  } catch (err) {
    error.textContent = err.message || 'Unable to load live game data.';
  }
}

async function trackGame(value) {
  error.textContent = '';
  refreshButton.disabled = true;

  try {
    universeId = await resolveUniverseId(value);
    stats.classList.remove('hidden');
    await updateData();

    clearInterval(refreshTimer);
    refreshTimer = setInterval(updateData, 30000);
  } catch (err) {
    error.textContent = err.message;
  } finally {
    refreshButton.disabled = false;
  }
}

form.addEventListener('submit', (event) => {
  event.preventDefault();
  trackGame(input.value);
});

refreshButton.addEventListener('click', async () => {
  refreshButton.disabled = true;
  await updateData();
  refreshButton.disabled = false;
});

document.querySelectorAll('[data-universe]').forEach((button) => {
  button.addEventListener('click', () => {
    const names = { 'Adopt Me!': '920587', 'Blox Fruits': '994732' };
    input.value = names[button.textContent] || '';
  });
});

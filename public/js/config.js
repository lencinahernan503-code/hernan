const RADIO_CONFIG = {
  name: 'Radio Patria',
  frequency: '88.9 FM',
};

document.addEventListener('DOMContentLoaded', () => {
  document.title = document.title.replace('Mi Radio', RADIO_CONFIG.name);

  const nameEl = document.querySelector('[data-brand-name]');
  if (nameEl) nameEl.textContent = RADIO_CONFIG.name;

  const freqEl = document.querySelector('[data-brand-frequency]');
  if (freqEl) {
    freqEl.textContent = RADIO_CONFIG.frequency;
    freqEl.style.display = RADIO_CONFIG.frequency ? '' : 'none';
  }
});

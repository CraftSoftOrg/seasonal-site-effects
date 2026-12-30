(() => {
  const DEFAULT_OPACITY = 60;
  const url = new URL(document.currentScript.dataset.config || 'decor.config.json', document.baseURI);
  const details = document.getElementById('details');

  const show = (opacity, message) => {
    document.getElementById('opacity').textContent = String(opacity);
    document.getElementById('message').textContent = message;
  };
  const addDetail = (name, value) => {
    const term = document.createElement('dt');
    const description = document.createElement('dd');
    term.textContent = name;
    description.textContent = value || '(none)';
    details.append(term, description);
  };

  async function read() {
    if (url.origin !== location.origin) throw new Error('The config file must be on the same site');
    // no-cache: always ask the server whether the stored copy is still current.
    const response = await fetch(url, { cache: 'no-cache' });
    for (const name of ['cache-control', 'last-modified', 'age', 'server']) addDetail(name, response.headers.get(name));
    if (!response.ok) throw new Error(`The server answered ${response.status}`);
    const config = JSON.parse(await response.text());
    const opacity = config?.style?.opacity;
    if (typeof opacity !== 'number') throw new Error('style.opacity is missing or is not a number');
    return opacity;
  }

  addDetail('file', url.href);
  addDetail('read at', new Date().toISOString());
  read().then(
    (opacity) => show(opacity, 'Read from the config file.'),
    (error) => show(DEFAULT_OPACITY, `Using the default value. Reason: ${error.message}`),
  );
})();

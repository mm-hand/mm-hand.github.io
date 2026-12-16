// The graph is identical in both languages. All descriptions live in the page.
for (const wheel of document.querySelectorAll('[data-wheel]')) {
  const buttons = [...wheel.querySelectorAll('[data-loop]')];
  const edges = [...wheel.querySelectorAll('[data-edge]')];
  const nodes = [...wheel.querySelectorAll('[data-point]')];
  const heading = document.createElement('p');
  heading.className = 'edge-info';
  wheel.querySelector('.readout').prepend(heading);
  let active = 'all';

  function show(loop, selected) {
    active = loop;
    const connected = new Set();
    for (const edge of edges) {
      const visible = loop === 'all' || edge.dataset.loops.split(' ').includes(loop);
      edge.classList.toggle('dim', !visible);
      edge.classList.toggle('selected', edge === selected);
      if (visible) for (const key of edge.dataset.edge) connected.add(key);
    }
    for (const node of nodes) node.classList.toggle('dim', !connected.has(node.dataset.point));
    for (const button of buttons) button.setAttribute('aria-pressed', button.dataset.loop === loop);
    for (const panel of wheel.querySelectorAll('[data-panel]')) panel.hidden = panel.dataset.panel !== loop;
    heading.textContent = selected ? selected.dataset.caption + ' · ' + selected.dataset.info : '';
  }
  function choose(item) {
    if (item.dataset.loop) return show(item.dataset.loop);
    const edge = item.dataset.edge ? item : edges.find(e => e.dataset.edge.startsWith(item.dataset.point));
    // Shared arrows keep the current loop in focus, then cycle on repeated activation.
    const options = edge.dataset.loops.split(' ');
    const index = options.indexOf(active);
    const next = index < 0 ? 0 : (index + Number(edge.classList.contains('selected'))) % options.length;
    show(options[next], edge);
  }
  for (const item of [...buttons, ...edges, ...nodes]) {
    item.addEventListener('click', () => choose(item));
    if (item.dataset.loop) continue;
    item.addEventListener('keydown', event => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        choose(item);
      }
    });
  }
}

for (const checklist of document.querySelectorAll('.checklist')) {
  const output = checklist.querySelector('output');
  const fields = checklist.querySelectorAll('input');
  const update = () => {
    output.value = checklist.querySelectorAll('input:checked').length + ' / ' + fields.length;
  };
  checklist.addEventListener('change', update);
  update();
}

const anchors = [...document.querySelectorAll('.toc a[href^="#"]')];
if (anchors.length) {
  const sections = anchors.map(a => document.getElementById(a.hash.slice(1)));
  function updateReadingPosition() {
    let current = 0;
    while (sections[current + 1]?.getBoundingClientRect().top <= 148) current++;
    const atBottom = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 3;
    const index = atBottom ? anchors.length - 1 : Math.max(current, 0);
    anchors.forEach((a, i) => {
      if (index === i) a.setAttribute('aria-current', 'location');
      else a.removeAttribute('aria-current');
    });
  }
  updateReadingPosition();
  addEventListener('scroll', updateReadingPosition, {passive: true});
  addEventListener('resize', updateReadingPosition);
}

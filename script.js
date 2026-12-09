/**
 * Certificate generator.
 *
 * Builds a nameplate badge as SVG from the form values, then offers it as an
 * SVG download or a PNG render. User text is set with textContent only, so a
 * name like "<script>" is displayed as text and never parsed as markup.
 */

const SVG_NS = 'http://www.w3.org/2000/svg';
const WIDTH = 800;
const HEIGHT = 300;

const form = document.getElementById('badge-form');
const preview = document.getElementById('preview');
const status = document.getElementById('status');

const STYLES = {
  classic: { bg: '#ffffff', border: '#1b2a4b', band: '#1b2a4b', bandWidth: 14, nameColor: '#0f172a', subColor: '#3f4a5c', muted: '#5d6b80' },
  minimal: { bg: '#ffffff', border: '#cbd5e1', band: null, bandWidth: 0, nameColor: '#0f172a', subColor: '#3f4a5c', muted: '#5d6b80' },
  accent: { bg: '#ffffff', border: '#e2e8f0', band: '#1b2a4b', bandWidth: 8, nameColor: '#0f172a', subColor: '#3f4a5c', muted: '#5d6b80' },
};

function el(tag, attrs = {}, text) {
  const node = document.createElementNS(SVG_NS, tag);
  for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, value);
  if (text !== undefined) node.textContent = text;
  return node;
}

function initials(name) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0].toUpperCase())
    .join('');
}

function formatDate(value) {
  if (!value) return '';
  const date = new Date(value + 'T00:00:00');
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' });
}

function buildBadge() {
  const data = new FormData(form);
  const name = (data.get('name') || 'Your Name').trim() || 'Your Name';
  const role = (data.get('role') || '').trim();
  const event = (data.get('event') || '').trim();
  const date = formatDate(data.get('date'));
  const style = STYLES[data.get('style')] || STYLES.classic;
  const showInitials = data.get('photo') === 'on';

  const svg = el('svg', {
    xmlns: SVG_NS,
    viewBox: `0 0 ${WIDTH} ${HEIGHT}`,
    role: 'img',
    'aria-label': `Nameplate badge for ${name}`,
  });

  svg.appendChild(el('rect', { x: 1, y: 1, width: WIDTH - 2, height: HEIGHT - 2, rx: 14, fill: style.bg, stroke: style.border, 'stroke-width': 2 }));

  if (style.band) {
    if (data.get('style') === 'accent') {
      svg.appendChild(el('rect', { x: 1, y: 1, width: WIDTH - 2, height: style.bandWidth, rx: 3, fill: style.band }));
    } else {
      svg.appendChild(el('rect', { x: 1, y: 1, width: style.bandWidth, height: HEIGHT - 2, rx: 3, fill: style.band }));
    }
  }

  const centerX = WIDTH / 2 + 20;
  let textTop = 96;

  if (showInitials) {
    svg.appendChild(el('circle', { cx: centerX, cy: 66, r: 30, fill: '#eef1f5', stroke: style.border, 'stroke-width': 1.5 }));
    svg.appendChild(el('text', { x: centerX, y: 75, 'text-anchor': 'middle', 'font-family': 'ui-sans-serif, system-ui, sans-serif', 'font-size': 24, 'font-weight': 700, fill: style.border }, initials(name)));
    textTop = 140;
  }

  svg.appendChild(el('text', { x: centerX, y: textTop, 'text-anchor': 'middle', 'font-family': 'ui-sans-serif, system-ui, sans-serif', 'font-size': 40, 'font-weight': 800, fill: style.nameColor, 'letter-spacing': -0.5 }, name));

  let y = textTop + 34;
  if (role) {
    svg.appendChild(el('text', { x: centerX, y: y, 'text-anchor': 'middle', 'font-family': 'ui-sans-serif, system-ui, sans-serif', 'font-size': 20, 'font-weight': 500, fill: style.subColor }, role));
    y += 30;
  }
  if (event) {
    svg.appendChild(el('text', { x: centerX, y: y, 'text-anchor': 'middle', 'font-family': 'ui-sans-serif, system-ui, sans-serif', 'font-size': 16, fill: style.muted }, event));
    y += 26;
  }
  if (date) {
    svg.appendChild(el('text', { x: centerX, y: y, 'text-anchor': 'middle', 'font-family': 'ui-sans-serif, system-ui, sans-serif', 'font-size': 14, fill: style.muted }, date));
  }

  return { svg, name };
}

function render() {
  const { svg } = buildBadge();
  preview.replaceChildren(svg);
}

function download(blob, filename) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

function fileBase(name) {
  return 'badge-' + name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

document.getElementById('download-svg').addEventListener('click', () => {
  const { svg, name } = buildBadge();
  const source = '<?xml version="1.0" encoding="UTF-8"?>\n' + new XMLSerializer().serializeToString(svg);
  download(new Blob([source], { type: 'image/svg+xml' }), fileBase(name) + '.svg');
  status.textContent = 'SVG downloaded.';
});

document.getElementById('download-png').addEventListener('click', () => {
  const { svg, name } = buildBadge();
  const source = new XMLSerializer().serializeToString(svg);
  const image = new Image();
  image.onload = () => {
    const scale = 2;
    const canvas = document.createElement('canvas');
    canvas.width = WIDTH * scale;
    canvas.height = HEIGHT * scale;
    const context = canvas.getContext('2d');
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    canvas.toBlob((blob) => {
      download(blob, fileBase(name) + '.png');
      status.textContent = 'PNG downloaded.';
    }, 'image/png');
  };
  image.onerror = () => {
    status.textContent = 'PNG export failed in this browser. The SVG download still works.';
  };
  image.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(source);
});

form.addEventListener('input', render);
form.addEventListener('submit', (event) => event.preventDefault());
render();

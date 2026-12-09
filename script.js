/**
 * LinkedIn badge generator.
 *
 * Builds a badge as SVG from the form values, then offers it as an SVG
 * download, a PNG render, or clipboard SVG. User text is set with textContent
 * only, so a name like "<script>" is displayed as text and never parsed.
 */

const SVG_NS = 'http://www.w3.org/2000/svg';

const FORMATS = {
  nameplate: { width: 800, height: 300, name: 40, role: 20, meta: 16, date: 14, monogram: 30, pad: 26 },
  square: { width: 1080, height: 1080, name: 64, role: 32, meta: 26, date: 22, monogram: 64, pad: 60 },
  banner: { width: 1584, height: 396, name: 52, role: 26, meta: 20, date: 17, monogram: 40, pad: 36 },
};

const STYLES = {
  linkedin: { bg: '#ffffff', border: '#0a66c2', band: '#0a66c2', name: '#0f172a', sub: '#1e3a5f', muted: '#5d6b80', monogramBg: '#e8f1fb' },
  classic: { bg: '#ffffff', border: '#1b2a4b', band: '#1b2a4b', name: '#0f172a', sub: '#3f4a5c', muted: '#5d6b80', monogramBg: '#eef1f5' },
  minimal: { bg: '#ffffff', border: '#cbd5e1', band: '#cbd5e1', name: '#0f172a', sub: '#3f4a5c', muted: '#5d6b80', monogramBg: '#f4f6f9' },
};

const form = document.getElementById('badge-form');
const preview = document.getElementById('preview');
const status = document.getElementById('status');
const photoInput = document.getElementById('photo-file');

/* The photo is embedded as a data URL so a downloaded SVG is self-contained.
   It is downscaled first, otherwise a phone photo adds megabytes to the file. */
let photoDataUrl = '';
let bgDataUrl = '';
const bgInput = document.getElementById('bg-file');
const styleInput = document.getElementById('style');
const accentInput = document.getElementById('accent');
const bgColorInput = document.getElementById('bg');

/* Picking a style resets the two colour pickers to that style's values, so the
   presets stay meaningful while both are still freely editable afterwards. */
styleInput.addEventListener('change', () => {
  const style = STYLES[styleInput.value] || STYLES.linkedin;
  accentInput.value = style.border;
  bgColorInput.value = style.bg;
  render();
});

function readImage(file, maxSize, onDone) {
  const reader = new FileReader();
  reader.onload = () => {
    const image = new Image();
    image.onload = () => {
      const scale = Math.min(1, maxSize / Math.max(image.width, image.height));
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(image.width * scale);
      canvas.height = Math.round(image.height * scale);
      canvas.getContext('2d').drawImage(image, 0, 0, canvas.width, canvas.height);
      onDone(canvas.toDataURL('image/jpeg', 0.85));
    };
    image.onerror = () => onDone('');
    image.src = reader.result;
  };
  reader.readAsDataURL(file);
}

bgInput.addEventListener('change', () => {
  const file = bgInput.files[0];
  if (!file) {
    bgDataUrl = '';
    render();
    return;
  }
  readImage(file, 1200, (url) => {
    bgDataUrl = url;
    status.textContent = url ? 'Background image added.' : 'That file is not an image the browser can read.';
    render();
  });
});

photoInput.addEventListener('change', () => {
  const file = photoInput.files[0];
  if (!file) {
    photoDataUrl = '';
    render();
    return;
  }
  const reader = new FileReader();
  reader.onload = () => {
    const image = new Image();
    image.onload = () => {
      const max = 400;
      const scale = Math.min(1, max / Math.max(image.width, image.height));
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(image.width * scale);
      canvas.height = Math.round(image.height * scale);
      canvas.getContext('2d').drawImage(image, 0, 0, canvas.width, canvas.height);
      photoDataUrl = canvas.toDataURL('image/jpeg', 0.85);
      status.textContent = 'Photo added.';
      render();
    };
    image.onerror = () => {
      photoDataUrl = '';
      status.textContent = 'That file is not an image the browser can read.';
      render();
    };
    image.src = reader.result;
  };
  reader.readAsDataURL(file);
});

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

function badgeLines(type, data) {
  const name = data.name;
  const role = data.role;
  const event = data.event;
  const location = data.location;
  const date = formatDate(data.date);

  if (type === 'open-to-work') {
    return [
      { text: 'OPEN TO WORK', kind: 'label' },
      { text: name, kind: 'name' },
      { text: role, kind: 'role' },
      { text: location, kind: 'meta' },
    ].filter((line) => line.text);
  }
  if (type === 'certificate') {
    return [
      { text: 'CERTIFICATE', kind: 'label' },
      { text: name, kind: 'name' },
      { text: event, kind: 'role' },
      { text: date, kind: 'date' },
    ].filter((line) => line.text);
  }
  return [
    { text: name, kind: 'name' },
    { text: role, kind: 'role' },
    { text: event, kind: 'meta' },
    { text: date, kind: 'date' },
  ].filter((line) => line.text);
}

function buildBadge() {
  const data = new FormData(form);
  const name = (data.get('name') || 'Your Name').trim() || 'Your Name';
  const type = data.get('type') || 'nameplate';
  const format = FORMATS[data.get('format')] || FORMATS.nameplate;
  const base = STYLES[data.get('style')] || STYLES.linkedin;
  const accent = data.get('accent') || base.border;
  const style = { ...base, border: accent, band: accent, bg: data.get('bg') || base.bg };
  const { width, height } = format;

  const svg = el('svg', {
    xmlns: SVG_NS,
    viewBox: `0 0 ${width} ${height}`,
    role: 'img',
    'aria-label': `LinkedIn badge for ${name}`,
  });

  const defs = el('defs');
  const cardClip = el('clipPath', { id: 'card-clip' });
  cardClip.appendChild(el('rect', { x: 1, y: 1, width: width - 2, height: height - 2, rx: 16 }));
  defs.appendChild(cardClip);
  svg.appendChild(defs);

  svg.appendChild(el('rect', { x: 1, y: 1, width: width - 2, height: height - 2, rx: 16, fill: style.bg, stroke: style.border, 'stroke-width': 3 }));
  if (bgDataUrl) {
    svg.appendChild(el('image', {
      href: bgDataUrl,
      x: 1, y: 1, width: width - 2, height: height - 2,
      preserveAspectRatio: 'xMidYMid slice',
      'clip-path': 'url(#card-clip)',
      opacity: 0.15,
    }));
  }
  // The band is clipped to the card outline, so it follows the rounded corners
  // instead of overlapping them with square ends.
  svg.appendChild(el('rect', { x: 1, y: 1, width: 12, height: height - 2, fill: style.band, 'clip-path': 'url(#card-clip)' }));

  const centerX = width / 2 + 6;
  const lines = badgeLines(type, {
    name,
    role: (data.get('role') || '').trim(),
    event: (data.get('event') || '').trim(),
    location: (data.get('location') || '').trim(),
    date: data.get('date'),
  });

  const sizeOf = { label: format.role, name: format.name, role: format.role, meta: format.meta, date: format.date };
  const gapOf = { label: 14, name: 16, role: 12, meta: 10, date: 10 };
  const colorOf = { label: style.border, name: style.name, role: style.sub, meta: style.muted, date: style.muted };
  const weightOf = { label: 700, name: 800, role: 500, meta: 400, date: 400 };

  const monogramHeight = format.monogram * 2 + 24;
  const linesHeight = lines.reduce((sum, line) => sum + sizeOf[line.kind] + gapOf[line.kind], 0);
  let y = (height - (monogramHeight + linesHeight)) / 2 + format.pad;

  const r = format.monogram;
  const cy = y + r;
  if (photoDataUrl) {
    const clipId = 'photo-clip';
    const clip = el('clipPath', { id: clipId });
    clip.appendChild(el('circle', { cx: centerX, cy: cy, r: r }));
    defs.appendChild(clip);
    svg.appendChild(el('image', {
      href: photoDataUrl,
      x: centerX - r, y: cy - r, width: r * 2, height: r * 2,
      'clip-path': `url(#${clipId})`,
      preserveAspectRatio: 'xMidYMid slice',
    }));
    svg.appendChild(el('circle', { cx: centerX, cy: cy, r: r, fill: 'none', stroke: style.border, 'stroke-width': 2 }));
  } else {
    svg.appendChild(el('circle', { cx: centerX, cy: cy, r: r, fill: style.monogramBg, stroke: style.border, 'stroke-width': 2 }));
    svg.appendChild(el('text', {
      x: centerX, y: cy + r * 0.3, 'text-anchor': 'middle',
      'font-family': 'ui-sans-serif, system-ui, sans-serif',
      'font-size': r * 0.8, 'font-weight': 700, fill: style.border,
    }, initials(name)));
  }
  y += monogramHeight;

  for (const line of lines) {
    const size = sizeOf[line.kind];
    y += size;
    const attrs = {
      x: centerX, y: y, 'text-anchor': 'middle',
      'font-family': 'ui-sans-serif, system-ui, sans-serif',
      'font-size': size, 'font-weight': weightOf[line.kind], fill: colorOf[line.kind],
    };
    if (line.kind === 'label') attrs['letter-spacing'] = 2;
    svg.appendChild(el('text', attrs, line.text));
    y += gapOf[line.kind];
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
  const format = new FormData(form).get('format') || 'nameplate';
  return (
    'linkedin-badge-' +
    name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') +
    '-' + format
  );
}

function serialise(svg) {
  return '<?xml version="1.0" encoding="UTF-8"?>\n' + new XMLSerializer().serializeToString(svg);
}

document.getElementById('download-svg').addEventListener('click', () => {
  const { svg, name } = buildBadge();
  download(new Blob([serialise(svg)], { type: 'image/svg+xml' }), fileBase(name) + '.svg');
  status.textContent = 'SVG downloaded.';
});

document.getElementById('download-png').addEventListener('click', () => {
  const { svg, name } = buildBadge();
  const viewBox = svg.getAttribute('viewBox').split(' ').map(Number);
  const width = viewBox[2];
  const height = viewBox[3];
  const source = new XMLSerializer().serializeToString(svg);
  const image = new Image();
  image.onload = () => {
    const scale = 2;
    const canvas = document.createElement('canvas');
    canvas.width = width * scale;
    canvas.height = height * scale;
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

document.getElementById('copy-svg').addEventListener('click', async () => {
  const { svg } = buildBadge();
  try {
    await navigator.clipboard.writeText(serialise(svg));
    status.textContent = 'SVG code copied to clipboard.';
  } catch {
    status.textContent = 'Clipboard blocked by the browser. Use Download SVG instead.';
  }
});

document.getElementById('download-pdf').addEventListener('click', () => {
  status.textContent = 'In the print dialog choose "Save as PDF" as the destination.';
  window.print();
});

document.getElementById('fullscreen').addEventListener('click', () => {
  if (document.fullscreenElement) {
    document.exitFullscreen();
    return;
  }
  if (!preview.requestFullscreen) {
    status.textContent = 'This browser has no full screen support.';
    return;
  }
  preview.requestFullscreen().catch(() => {
    status.textContent = 'Full screen was blocked by the browser.';
  });
});

form.addEventListener('input', render);
form.addEventListener('submit', (event) => event.preventDefault());
render();

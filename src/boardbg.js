// Calm 2D backgrounds for the board games (instead of the race track behind them):
//   street: a sunny street with little houses, for the mailbox;
//   orchard: apple trees on green hills, for addition and subtraction.
// Soft colours and a light wash on top, so the parcels, boxes and apples stay the brightest things on screen.
const sky = `<defs><linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8fd3ff"/><stop offset="1" stop-color="#e3f6ff"/></linearGradient></defs>
<rect width="1600" height="900" fill="url(#s)"/><circle cx="1420" cy="130" r="70" fill="#ffe066"/>
<g fill="#fff" opacity=".9"><ellipse cx="260" cy="150" rx="110" ry="38"/><ellipse cx="330" cy="125" rx="70" ry="40"/><ellipse cx="900" cy="95" rx="120" ry="34"/><ellipse cx="970" cy="75" rx="70" ry="36"/><ellipse cx="1180" cy="230" rx="90" ry="28"/></g>
<path d="M0 560 Q200 470 420 540 T860 520 T1300 530 T1600 500 V900 H0Z" fill="#b8e4a3"/>`;
const wash = '<rect width="1600" height="900" fill="#fff" opacity=".22"/>';

function house(x, w, h, wall, roof) {
  const y = 640 - h;
  return `<g stroke="#2a1a1e" stroke-width="4" stroke-linejoin="round"><rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${wall}" rx="6"/>
<path d="M${x - 14} ${y + 4} L${x + w / 2} ${y - h * 0.55} L${x + w + 14} ${y + 4}Z" fill="${roof}"/>
<rect x="${x + w * 0.38}" y="${640 - h * 0.45}" width="${w * 0.24}" height="${h * 0.45}" fill="#8a5a33" rx="4"/>
<rect x="${x + w * 0.1}" y="${y + h * 0.18}" width="${w * 0.2}" height="${w * 0.2}" fill="#e3f6ff"/>
<rect x="${x + w * 0.7}" y="${y + h * 0.18}" width="${w * 0.2}" height="${w * 0.2}" fill="#e3f6ff"/></g>`;
}
function tree(x, s) {
  return `<g stroke="#2a1a1e" stroke-width="4" stroke-linejoin="round"><rect x="${x - 10 * s}" y="${640 - 90 * s}" width="${20 * s}" height="${90 * s}" fill="#8a5a33" rx="5"/>
<circle cx="${x}" cy="${640 - 120 * s}" r="${62 * s}" fill="#58b84f"/><circle cx="${x - 45 * s}" cy="${640 - 95 * s}" r="${40 * s}" fill="#4caf50"/><circle cx="${x + 45 * s}" cy="${640 - 95 * s}" r="${40 * s}" fill="#4caf50"/>
<g fill="#ff4d4d"><circle cx="${x - 30 * s}" cy="${640 - 130 * s}" r="${9 * s}"/><circle cx="${x + 20 * s}" cy="${640 - 150 * s}" r="${9 * s}"/><circle cx="${x + 35 * s}" cy="${640 - 100 * s}" r="${9 * s}"/><circle cx="${x - 10 * s}" cy="${640 - 100 * s}" r="${9 * s}"/><circle cx="${x - 55 * s}" cy="${640 - 90 * s}" r="${8 * s}"/></g></g>`;
}
const svg = body => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMax slice">${sky}${body}${wash}</svg>`;

export const STREET = svg(
  [[60, 170, 150, '#ffd8a8', '#e8590c'], [290, 150, 190, '#d0ebff', '#1c7ed6'], [500, 180, 140, '#ffe3e3', '#e03131'],
   [1020, 160, 170, '#fff3bf', '#f08c00'], [1240, 150, 140, '#e5dbff', '#7048e8'], [1440, 170, 180, '#d3f9d8', '#2f9e44']]
    .map(a => house(...a)).join('')
  + tree(800, 0.9)
  + '<rect y="640" width="1600" height="260" fill="#8fd46a"/><rect y="690" width="1600" height="70" fill="#efe2c4"/>'
  + '<g fill="#e0d0a8">' + Array.from({ length: 16 }, (_, i) => `<rect x="${i * 100 + 10}" y="722" width="60" height="6" rx="3"/>`).join('') + '</g>'
);
export const ORCHARD = svg(
  [130, 420, 1180, 1460].map((x, i) => tree(x, i % 2 ? 1.1 : 1.3)).join('')
  + '<rect y="640" width="1600" height="260" fill="#8fd46a"/>'
  + '<g fill="#7bc659">' + Array.from({ length: 22 }, (_, i) => `<path d="M${i * 75 + 20} 700 l8 -22 l8 22z"/>`).join('') + '</g>'
);
// for a CSS background-image
export const bgUrl = s => `url("data:image/svg+xml,${encodeURIComponent(s)}")`;

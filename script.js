// script.js - fixed CSV loader and wiring

const SAMPLE_CSV = `RegistrationNo,CustomerName,Company,Model,Year,MileageKM,PreviousRepairs,MonthsSinceService,EngineWarning,ServiceCost
DL 01 AB 1234,Rohan Agarwal,BMW,M340i,2023,18500,1,7,No,18500
MH 02 CD 5678,Kunal Jindal,Ford,Mustang Shelby GT500,2022,24000,1,9,No,22000
HR 26 EF 9012,Arjun Bansal,Nissan,GT-R,2020,42000,3,14,Yes,36500
KA 03 GH 4567,Yash Goel,Porsche,911 GT3 RS,2024,9000,0,5,No,15000
DL 04 JK 7890,Aditya Singhal,Ferrari,488 Spider,2019,31000,2,11,No,32000
UP 16 LM 2345,Rishabh Goyal,Lamborghini,Huracán,2021,17000,1,8,No,28000
RJ 14 NP 6789,Anmol Mittal,Lamborghini,Aventador,2018,56000,4,19,Yes,45000
PB 10 QR 3456,Varun Gupta,McLaren,720S,2020,29000,2,13,No,30000
GJ 01 ST 8901,Harsh Agarwal,Audi,R8 V10,2019,47000,3,16,Yes,34000
DL 08 UV 4567,Shivam Jindal,Mercedes-Benz,AMG GT,2022,21000,1,10,No,24000
`;

/* Robust CSV parser: handles quoted cells (including escaped ""), CR/LF */
function parseCSV(text) {
  if (!text) return [];
  text = text.replace(/\r\n/g, '\n').replace(/\r/g, '\n').replace(/^\uFEFF/, '');
  const rows = [];
  let cur = '';
  let row = [];
  let inQuotes = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (ch === '"') {
      if (inQuotes && text[i + 1] === '"') {
        cur += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
      continue;
    }
    if (ch === ',' && !inQuotes) {
      row.push(cur);
      cur = '';
      continue;
    }
    if (ch === '\n' && !inQuotes) {
      row.push(cur);
      rows.push(row);
      row = [];
      cur = '';
      continue;
    }
    cur += ch;
  }
  // push remaining
  if (cur !== '' || row.length) {
    row.push(cur);
    rows.push(row);
  }
  if (!rows.length) return [];
  const headers = rows[0].map(h => h.trim());
  const out = [];
  for (let i = 1; i < rows.length; i++) {
    const r = rows[i];
    // skip purely empty trailing lines
    if (r.length === 1 && r[0].trim() === '') continue;
    const obj = {};
    for (let j = 0; j < headers.length; j++) {
      obj[headers[j]] = (r[j] !== undefined) ? r[j].trim() : '';
    }
    out.push(obj);
  }
  return out;
}

/* DOM references (explicit) */
const $ = id => document.getElementById(id);
const totalEl = $('total');
const highEl = $('high');
const mediumEl = $('medium');
const costEl = $('cost');
const recentEl = $('recent');
const rowsEl = $('rows');
const airowsEl = $('airows');
const titleEl = $('title');
const shEl = $('sh');
const smEl = $('sm');
const slEl = $('sl');
const resultEl = $('result');
const msgEl = $('msg');

const rInput = $('r');
const nInput = $('n');
const cInput = $('c');
const mInput = $('m');
const yInput = $('y');
const miInput = $('mi');
const repInput = $('rep');
const monInput = $('mon');
const warnInput = $('warn');
const scInput = $('sc');
const regqInput = $('regq');
const nameqInput = $('nameq');
const csvInput = $('csv');
const resetBtn = $('reset');
const costCanvas = $('costchart');
const mileCanvas = $('milechart');

let data = parseCSV(SAMPLE_CSV);

/* Utils */
function priority(v) {
  let s = 0;
  if (+v.MileageKM >= 60000) s += 2;
  else if (+v.MileageKM >= 40000) s++;
  if (+v.PreviousRepairs >= 4) s += 2;
  else if (+v.PreviousRepairs >= 2) s++;
  if (+v.MonthsSinceService >= 18) s += 2;
  else if (+v.MonthsSinceService >= 12) s++;
  if ((v.EngineWarning || '').toString().toLowerCase() === 'yes') s += 3;
  return s >= 6 ? 'HIGH' : s >= 3 ? 'MEDIUM' : 'LOW';
}
function vehicleName(v) { return ((v.Company || '') + ' ' + (v.Model || '')).trim(); }
function money(n) { return '₹' + (+n || 0).toLocaleString('en-IN'); }
function esc(x) { return String(x || '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }

/* Render UI */
function render() {
  const prList = data.map(priority);
  const highCount = prList.filter(x => x === 'HIGH').length;
  const medCount = prList.filter(x => x === 'MEDIUM').length;
  const lowCount = prList.filter(x => x === 'LOW').length;
  totalEl.textContent = data.length;
  highEl.textContent = highCount;
  mediumEl.textContent = medCount;
  costEl.textContent = money(data.reduce((a, v) => a + (+v.ServiceCost || 0), 0));
  shEl.textContent = highCount;
  smEl.textContent = medCount;
  slEl.textContent = lowCount;

  recentEl.innerHTML = data.slice(0, 5).map(v =>
    `<div style="padding:12px 0;border-bottom:1px solid #242b35"><b>${esc(vehicleName(v))}</b> — ${esc(v.CustomerName)} <span class="badge ${priority(v)}">${priority(v)}</span><br><small>${esc(v.RegistrationNo)}</small></div>`
  ).join('');

  rowsEl.innerHTML = data.map((v, i) =>
    `<tr>
      <td>${esc(v.RegistrationNo)}</td>
      <td>${esc(v.CustomerName)}</td>
      <td><b>${esc(vehicleName(v))}</b></td>
      <td>${esc(v.Year)}</td>
      <td>${(+v.MileageKM).toLocaleString()} km</td>
      <td><span class="badge ${priority(v)}">${priority(v)}</span></td>
      <td><button class="link" onclick="del(${i})">Delete</button></td>
    </tr>`
  ).join('');

  airowsEl.innerHTML = data.map(v =>
    `<tr>
      <td><b>${esc(vehicleName(v))}</b><br><small>${esc(v.RegistrationNo)}</small></td>
      <td>${(+v.MileageKM).toLocaleString()} km</td>
      <td>${esc(v.PreviousRepairs)}</td>
      <td>${esc(v.MonthsSinceService)}</td>
      <td>${esc(v.EngineWarning)}</td>
      <td><span class="badge ${priority(v)}">${priority(v)}</span></td>
    </tr>`
  ).join('');
}

/* Navigation */
function go(id) {
  document.querySelectorAll('.page').forEach(x => x.classList.remove('active'));
  const el = document.getElementById(id);
  if (el) el.classList.add('active');
  document.querySelectorAll('nav button').forEach(b => b.classList.toggle('active', b.dataset.page === id));
  const titles = { home: 'Smart Service Dashboard', vehicles: 'All Vehicle Records', search: 'Search Records', add: 'Add Vehicle Record', ai: 'AI Service Priority', graphs: 'Statistical Graphs', summary: 'Priority Summary' };
  titleEl.textContent = titles[id] || titleEl.textContent;
  if (id === 'graphs') setTimeout(drawGraphs, 30);
}
document.querySelectorAll('nav button').forEach(x => x.onclick = () => go(x.dataset.page));
document.querySelectorAll('[data-open]').forEach(x => x.onclick = () => go(x.dataset.open));

/* delete - expose to global for inline onclick */
window.del = function(i) {
  if (!Number.isInteger(i)) return;
  if (confirm('Delete this vehicle record?')) {
    data.splice(i, 1);
    render();
  }
};

/* add vehicle - exposed globally for inline onclick */
function addVehicle() {
  const v = {
    RegistrationNo: (rInput.value || '').trim(),
    CustomerName: (nInput.value || '').trim(),
    Company: (cInput.value || '').trim(),
    Model: (mInput.value || '').trim(),
    Year: (yInput.value || '').trim(),
    MileageKM: (miInput.value || '').trim(),
    PreviousRepairs: (repInput.value || '').trim(),
    MonthsSinceService: (monInput.value || '').trim(),
    EngineWarning: (warnInput.value || '').trim(),
    ServiceCost: (scInput.value || '').trim()
  };
  if (Object.values(v).some(x => x === '')) {
    msgEl.textContent = 'Please complete all fields.';
    return;
  }
  if (data.some(x => (x.RegistrationNo || '').toLowerCase() === v.RegistrationNo.toLowerCase())) {
    msgEl.textContent = 'Registration number already exists.';
    return;
  }
  data.push(v);
  render();
  msgEl.textContent = 'Record added successfully. Changes are temporary and are not saved to the CSV.';
}
window.addVehicle = addVehicle;

/* search */
function searchBy(type) {
  const q = (type === 'reg' ? (regqInput.value || '') : (nameqInput.value || '')).toLowerCase().trim();
  const a = data.filter(v => ((type === 'reg' ? v.RegistrationNo : v.CustomerName) || '').toLowerCase().includes(q));
  resultEl.innerHTML = `<div class="panel">${a.length ? a.map(v => `<p><b>${esc(vehicleName(v))}</b> — ${esc(v.CustomerName)}<br>${esc(v.RegistrationNo)} • ${(+v.MileageKM).toLocaleString()} km • ${priority(v)} priority • ${money(v.ServiceCost)}</p>`).join('') : 'No matching record found.'}</div>`;
}
window.searchBy = searchBy;

/* CSV file input handling */
if (csvInput) {
  csvInput.addEventListener('change', async (e) => {
    const f = e.target.files && e.target.files[0];
    if (!f) return;
    try {
      const text = await f.text();
      const parsed = parseCSV(text);
      if (parsed.length) {
        data = parsed;
        render();
        go('vehicles');
        if (msgEl) msgEl.textContent = '';
      } else {
        alert('No valid rows found in the CSV file.');
      }
    } catch (err) {
      console.error('CSV read error:', err);
      alert('Failed to read CSV file: ' + (err && err.message ? err.message : err));
    }
  });
}

/* Reset dataset */
if (resetBtn) {
  resetBtn.addEventListener('click', () => {
    data = parseCSV(SAMPLE_CSV);
    render();
  });
}

/* Canvas helpers and drawing */
function ctx(c) {
  if (!c) return [null, 0, 0];
  const r = c.getBoundingClientRect();
  const d = window.devicePixelRatio || 1;
  c.width = Math.max(300, Math.floor(r.width * d));
  c.height = Math.floor(330 * d);
  const x = c.getContext('2d');
  x.scale(d, d);
  return [x, r.width, 330];
}
function bar(c, labels, numbers) {
  if (!c) return;
  const [x, w, h] = ctx(c);
  if (!x) return;
  const L = 45, B = 65, T = 20;
  const W = w - L - 10;
  const H = h - T - B;
  const max = Math.max(...numbers, 1) * 1.15;
  x.clearRect(0, 0, w, h);
  x.strokeStyle = '#303946';
  x.beginPath(); x.moveTo(L, T); x.lineTo(L, h - B); x.lineTo(w - 8, h - B); x.stroke();
  numbers.forEach((v, i) => {
    const bw = W / numbers.length * 0.6;
    const bx = L + i * W / numbers.length + (W / numbers.length - bw) / 2;
    const bh = v / max * H;
    x.fillStyle = '#cbd2dc';
    x.fillRect(bx, h - B - bh, bw, bh);
    x.fillStyle = '#778292';
    x.save();
    x.translate(bx + bw / 2, h - B + 10);
    x.rotate(-0.7);
    x.textAlign = 'right';
    x.fillText(labels[i], 0, 0);
    x.restore();
  });
}
function line(c, labels, numbers) {
  if (!c) return;
  const [x, w, h] = ctx(c);
  if (!x) return;
  const L = 45, B = 65, T = 20;
  const W = w - L - 10;
  const H = h - T - B;
  const max = Math.max(...numbers, 1) * 1.15;
  x.clearRect(0, 0, w, h);
  x.strokeStyle = '#303946';
  x.beginPath(); x.moveTo(L, T); x.lineTo(L, h - B); x.lineTo(w - 8, h - B); x.stroke();
  x.strokeStyle = '#cbd2dc';
  x.beginPath();
  numbers.forEach((v, i) => {
    const px = L + i * W / (numbers.length - 1 || 1);
    const py = h - B - v / max * H;
    if (i) x.lineTo(px, py); else x.moveTo(px, py);
  });
  x.stroke();
  numbers.forEach((v, i) => {
    const px = L + i * W / (numbers.length - 1 || 1);
    const py = h - B - v / max * H;
    x.fillStyle = '#edf1f6';
    x.beginPath(); x.arc(px, py, 4, 0, Math.PI * 2); x.fill();
    x.fillStyle = '#778292';
    x.save();
    x.translate(px, h - B + 10);
    x.rotate(-0.7);
    x.textAlign = 'right';
    x.fillText(labels[i], 0, 0);
    x.restore();
  });
}

/* Draw graphs */
function drawGraphs() {
  try {
    const labels = data.map(vehicleName);
    const costs = data.map(d => +d.ServiceCost || 0);
    const miles = data.map(d => +d.MileageKM || 0);
    bar(costCanvas, labels, costs);
    line(mileCanvas, labels, miles);
  } catch (e) {
    console.error('Graph drawing error:', e);
  }
}

/* Initial render on DOM ready */
document.addEventListener('DOMContentLoaded', () => {
  render();
});
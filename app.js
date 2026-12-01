let houses = [];
let currentIdx = 0;
let currentMode = 'day';
let adminPass = '';

async function init() {
  const res = await fetch('/api/houses');
  houses = await res.json();
  renderProjects();
  calcPrice();
}

function renderProjects() {
  const list = document.getElementById('projectList');
  list.innerHTML = '';
  if (houses.length === 0) return;

  houses.forEach((h, idx) => {
    const btn = document.createElement('button');
    btn.className = idx === currentIdx ? 'btn' : 'btn btn-outline';
    btn.innerText = h.title;
    btn.onclick = () => { currentIdx = idx; renderProjects(); };
    list.appendChild(btn);
  });

  const active = houses[currentIdx];
  document.getElementById('houseTitle').innerText = active.title;
  document.getElementById('renderImg').src = active[currentMode] || active.day || '';
}

function setMode(mode) {
  currentMode = mode;
  renderProjects();
}

function calcPrice() {
  const area = Number(document.getElementById('areaInput').value) || 0;
  const rate = Number(document.getElementById('tierSelect').value) || 0;
  const total = area * rate;
  document.getElementById('totalPrice').innerText = total.toLocaleString('ru-RU') + ' ₽';
}

async function sendLead() {
  const name = document.getElementById('clientName').value.trim();
  const phone = document.getElementById('clientPhone').value.trim();
  if (!name || !phone) return alert('Введите имя и телефон');

  const lead = {
    name,
    phone,
    project: houses[currentIdx] ? houses[currentIdx].title : 'Не выбран',
    price: document.getElementById('totalPrice').innerText
  };

  await fetch('/api/lead', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(lead)
  });

  document.getElementById('leadStatus').innerText = '✅ Заявка отправлена! Мы скоро свяжемся.';
  document.getElementById('clientName').value = '';
  document.getElementById('clientPhone').value = '';
}

async function toggleAdmin() {
  const panel = document.getElementById('adminPanel');
  if (!panel.classList.contains('hidden')) {
    return panel.classList.add('hidden');
  }
  const pass = prompt('Введите пароль администратора:');
  if (!pass) return;

  const res = await fetch('/api/leads', { headers: { 'X-Password': pass } });
  if (!res.ok) return alert('Неверный пароль!');

  adminPass = pass;
  panel.classList.remove('hidden');
  const leads = await res.json();
  const box = document.getElementById('leadsList');
  box.innerHTML = leads.length ? '' : 'Заявок пока нет';
  leads.forEach(l => {
    box.innerHTML += `<div class="lead-item"><b>${l.name}</b> (${l.phone}) — ${l.project} | ${l.price}</div>`;
  });
}

async function uploadFile(inputId) {
  const file = document.getElementById(inputId).files[0];
  if (!file) return '';
  const res = await fetch('/api/upload', {
    method: 'POST',
    headers: { 'X-Password': adminPass, 'X-Filename': Date.now() + '_' + file.name },
    body: file
  });
  const data = await res.json();
  return data.url;
}

async function addProject() {
  const title = document.getElementById('newTitle').value.trim();
  if (!title) return alert('Введите название проекта');

  const day = await uploadFile('fileDay');
  const night = await uploadFile('fileNight');
  const dark = await uploadFile('fileDark');

  houses.push({ title, day, night, dark });
  await fetch('/api/houses', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Password': adminPass },
    body: JSON.stringify(houses)
  });

  alert('Проект добавлен!');
  document.getElementById('newTitle').value = '';
  renderProjects();
}

init();
function toggleChat() {
  document.getElementById('chatBox').classList.toggle('hidden');
}

async function sendChat() {
  const inp = document.getElementById('chatInput');
  const text = inp.value.trim();
  if (!text) return;

  const box = document.getElementById('chatMsgs');
  box.innerHTML += `<div class="msg-user">${text}</div>`;
  inp.value = '';
  box.scrollTop = box.scrollHeight;

  const res = await fetch('/api/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text })
  });
  const data = await res.json();
  box.innerHTML += `<div class="msg-bot">${data.reply}</div>`;
  box.scrollTop = box.scrollHeight;
}

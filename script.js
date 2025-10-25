// Book Recommendation Blog - client-side logic with API-first approach and localStorage fallback
const LS_KEY = 'book_recs_v1';

// DOM
const postsEl = document.getElementById('posts');
const addBtn = document.getElementById('addBtn');
const formSection = document.getElementById('formSection');
const postForm = document.getElementById('postForm');
const cancelBtn = document.getElementById('cancelBtn');
const searchInput = document.getElementById('searchInput');
const tagFilter = document.getElementById('tagFilter');
const sortSelect = document.getElementById('sortSelect');
const exportBtn = document.getElementById('exportBtn');
const importInput = document.getElementById('importInput');

let posts = [];
let editId = null;
let useApi = false;

async function detectApi(){
  try{
    const res = await fetch('/api/ping', {cache: 'no-cache'});
    useApi = res.ok;
  }catch(err){
    useApi = false;
  }
}

function genId(){
  return 'b_'+Math.random().toString(36).slice(2,9);
}

// Local storage helpers (fallback)
function loadLocal(){
  try{
    const raw = localStorage.getItem(LS_KEY);
    posts = raw ? JSON.parse(raw) : [];
  }catch(e){
    console.error('Failed to load posts', e);
    posts = [];
  }
  if(!posts || posts.length===0) seedSampleLocal();
}

function saveLocal(){
  localStorage.setItem(LS_KEY, JSON.stringify(posts));
}

function seedSampleLocal(){
  posts = [
    {id: genId(), title: 'Atomic Habits', author: 'James Clear', notes: 'Practical, actionable systems to build habits.', tags:['self-help','productivity'], rating:5, created: Date.now()},
    {id: genId(), title: 'The Hobbit', author: 'J.R.R. Tolkien', notes: 'A timeless fantasy adventure.', tags:['fantasy','classic'], rating:5, created: Date.now()-1000*60*60*24*30},
    {id: genId(), title: 'Deep Work', author: 'Cal Newport', notes: 'Focus strategies for professional success.', tags:['productivity','non-fiction'], rating:4, created: Date.now()-1000*60*60*24*200}
  ];
  saveLocal();
}

// API helpers
async function fetchPostsFromApi(){
  const res = await fetch('/api/books');
  if(!res.ok) throw new Error('Failed to fetch');
  return res.json();
}

async function createPostApi(data){
  const res = await fetch('/api/books', {method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify(data)});
  if(!res.ok) throw new Error('Create failed');
  return res.json();
}

async function updatePostApi(id, data){
  const res = await fetch('/api/books/'+id, {method:'PUT', headers:{'Content-Type':'application/json'}, body: JSON.stringify(data)});
  if(!res.ok) throw new Error('Update failed');
  return res.json();
}

async function deletePostApi(id){
  const res = await fetch('/api/books/'+id, {method:'DELETE'});
  if(!res.ok && res.status!==204) throw new Error('Delete failed');
}

function escapeHtml(s){
  if(!s && s!==0) return '';
  return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
}

function renderPosts(){
  const q = searchInput.value.trim().toLowerCase();
  const tag = tagFilter.value;
  const sort = sortSelect.value;

  let out = posts.slice();

  if(q){
    out = out.filter(p => (p.title||'').toLowerCase().includes(q) || (p.author||'').toLowerCase().includes(q) || (p.notes||'').toLowerCase().includes(q) || (p.tags||[]).join(' ').toLowerCase().includes(q));
  }
  if(tag){
    out = out.filter(p => (p.tags||[]).includes(tag));
  }

  if(sort==='newest') out.sort((a,b)=>b.created - a.created);
  else if(sort==='oldest') out.sort((a,b)=>a.created - b.created);
  else if(sort==='ratingDesc') out.sort((a,b)=> (b.rating||0) - (a.rating||0));
  else if(sort==='ratingAsc') out.sort((a,b)=> (a.rating||0) - (b.rating||0));

  postsEl.innerHTML = '';
  if(out.length===0){
    postsEl.innerHTML = '<p class="muted">No recommendations yet. Add one!</p>';
    updateTagOptions();
    return;
  }

  out.forEach(p=>{
    const el = document.createElement('article');
    el.className = 'post';
    el.innerHTML = `
      <div>
        <h3>${escapeHtml(p.title)}</h3>
        <div class="meta">${escapeHtml(p.author||'Unknown')} • ${new Date(p.created).toLocaleDateString()}</div>
        <p>${escapeHtml(p.notes||'')}</p>
        <div class="tags">${(p.tags||[]).map(t=>`<span class="tag">${escapeHtml(t)}</span>`).join('')}</div>
      </div>
      <div style="margin-top:.5rem;display:flex;gap:.5rem;justify-content:flex-end;align-items:center">
        <div class="meta">${p.rating? '★'.repeat(p.rating) : ''}</div>
        <button data-id="${p.id}" class="edit">Edit</button>
        <button data-id="${p.id}" class="del">Delete</button>
      </div>
    `;
    postsEl.appendChild(el);
  });
  updateTagOptions();
}

function updateTagOptions(){
  const all = new Set();
  posts.forEach(p => (p.tags||[]).forEach(t=>all.add(t)));
  const prev = tagFilter.value;
  tagFilter.innerHTML = '<option value="">All tags</option>' + Array.from(all).sort().map(t=>`<option value="${escapeHtml(t)}">${escapeHtml(t)}</option>`).join('');
  if(prev) tagFilter.value = prev;
}

function showForm(edit=null){
  formSection.classList.remove('hidden');
  formSection.setAttribute('aria-hidden','false');
  document.getElementById('formTitle').textContent = edit ? 'Edit Recommendation' : 'Add Recommendation';
  if(edit){
    editId = edit.id;
    document.getElementById('title').value = edit.title || '';
    document.getElementById('author').value = edit.author || '';
    document.getElementById('notes').value = edit.notes || '';
    document.getElementById('tags').value = (edit.tags||[]).join(', ');
    document.getElementById('rating').value = edit.rating || '';
  } else {
    editId = null;
    postForm.reset();
  }
}

function hideForm(){
  formSection.classList.add('hidden');
  formSection.setAttribute('aria-hidden','true');
  editId = null;
}

postForm.addEventListener('submit', async (e)=>{
  e.preventDefault();
  const title = document.getElementById('title').value.trim();
  if(!title) return alert('Title required');
  const author = document.getElementById('author').value.trim();
  const notes = document.getElementById('notes').value.trim();
  const tags = document.getElementById('tags').value.split(',').map(s=>s.trim()).filter(Boolean);
  const ratingRaw = document.getElementById('rating').value;
  const rating = ratingRaw ? Number(ratingRaw) : null;

  try{
    if(editId){
      if(useApi){
        const updated = await updatePostApi(editId, {title, author, notes, tags, rating});
        const idx = posts.findIndex(p=>p.id===editId);
        if(idx!==-1) posts[idx] = updated;
      } else {
        const idx = posts.findIndex(p=>p.id===editId);
        if(idx!==-1){
          posts[idx] = {...posts[idx], title, author, notes, tags, rating};
          saveLocal();
        }
      }
    } else {
      if(useApi){
        const created = await createPostApi({title, author, notes, tags, rating});
        posts.unshift(created);
      } else {
        const p = {id: genId(), title, author, notes, tags, rating, created: Date.now()};
        posts.unshift(p);
        saveLocal();
      }
    }
    renderPosts();
    hideForm();
  }catch(err){
    console.error(err);
    alert('Failed to save: '+err.message);
  }
});

cancelBtn.addEventListener('click', ()=>hideForm());
addBtn.addEventListener('click', ()=>showForm());

postsEl.addEventListener('click', async (e)=>{
  const id = e.target.getAttribute('data-id');
  if(!id) return;
  if(e.target.classList.contains('del')){
    if(confirm('Delete this recommendation?')){
      try{
        if(useApi){
          await deletePostApi(id);
          posts = posts.filter(p=>p.id!==id);
        } else {
          posts = posts.filter(p=>p.id!==id);
          saveLocal();
        }
        renderPosts();
      }catch(err){
        console.error(err);
        alert('Delete failed');
      }
    }
  } else if(e.target.classList.contains('edit')){
    const p = posts.find(x=>x.id===id);
    if(p) showForm(p);
  }
});

searchInput.addEventListener('input', ()=>renderPosts());
tagFilter.addEventListener('change', ()=>renderPosts());
sortSelect.addEventListener('change', ()=>renderPosts());

exportBtn.addEventListener('click', ()=>{
  const dataStr = JSON.stringify(posts, null, 2);
  const blob = new Blob([dataStr], {type:'application/json'});
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'book_recommendations.json';
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
});

importInput.addEventListener('change', (e)=>{
  const f = e.target.files && e.target.files[0];
  if(!f) return;
  const r = new FileReader();
  r.onload = ()=>{
    try{
      const data = JSON.parse(r.result);
      if(Array.isArray(data)){
        // merge by id, or append if new
        const map = new Map(posts.map(p=>[p.id,p]));
        data.forEach(d=>{ if(d.id && !map.has(d.id)) map.set(d.id,d); });
        posts = Array.from(map.values());
        if(!useApi) saveLocal();
        renderPosts();
        alert('Imported '+data.length+' items (merged).');
      } else alert('Invalid JSON format (expected array)');
    }catch(err){ alert('Failed to parse JSON: '+err) }
  };
  r.readAsText(f);
  e.target.value = '';
});

// Initialization
(async function init(){
  await detectApi();
  if(useApi){
    try{
      posts = await fetchPostsFromApi();
    }catch(err){
      console.warn('API detect failed, falling back to localStorage', err);
      useApi = false;
      loadLocal();
    }
  } else {
    loadLocal();
  }
  renderPosts();
})();

// Expose for debugging
window._bookApp = {get posts(){return posts}, useApi};

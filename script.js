const STORAGE_KEY = 'um_expense_tracker_v1';
let data = load();

function load(){
  try{ return JSON.parse(localStorage.getItem(STORAGE_KEY)) || { tx: [] }; }catch(e){ return { tx: [] }; }
}
function save(){ localStorage.setItem(STORAGE_KEY, JSON.stringify(data)); }

const $ = (id)=>document.getElementById(id);
function fmt(n){ return Number(n).toLocaleString(undefined,{minimumFractionDigits:2, maximumFractionDigits:2}); }
function todayISO(){ const d=new Date(); return d.toISOString().slice(0,10); }

let type = 'income';
const incomePill = $('type-income');
const expensePill = $('type-expense');
function setType(t){ type = t; incomePill.classList.toggle('active', t==='income'); incomePill.setAttribute('aria-checked', t==='income'); expensePill.classList.toggle('active', t==='expense'); expensePill.setAttribute('aria-checked', t==='expense'); }

incomePill.addEventListener('click', ()=>setType('income'));
expensePill.addEventListener('click', ()=>setType('expense'));
incomePill.addEventListener('keydown', (e)=>{ if(e.key==='Enter' || e.key===' '){ e.preventDefault(); setType('income'); }});
expensePill.addEventListener('keydown', (e)=>{ if(e.key==='Enter' || e.key===' '){ e.preventDefault(); setType('expense'); }});

function validate(){
  const date = $('date').value.trim();
  const desc = $('desc').value.trim();
  const cat  = $('cat').value.trim();
  const amount = $('amount').value.trim();
  const err = $('form-error');
  if(!date || !desc || !cat || !amount){ err.textContent = 'All fields are required.'; err.style.display='inline'; return null; }
  const n = Number(amount);
  if(Number.isNaN(n) || n <= 0){ err.textContent = 'Amount must be a positive number.'; err.style.display='inline'; return null; }
  err.style.display='none';
  return { id: crypto.randomUUID(), date, desc, cat, type, amount: n };
}

function render(){
  const tbody = $('tbody');
  const filter = $('filter-cat').value;
  tbody.innerHTML = '';
  let tin=0, tex=0;

  data.tx
    .filter(t => !filter || t.cat === filter)
    .sort((a,b)=> a.date.localeCompare(b.date) )
    .forEach(t=>{
      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td>${t.date}</td>
        <td>${escapeHTML(t.desc)}</td>
        <td>${escapeHTML(t.cat)}</td>
        <td>${t.type === 'income' ? 'Income' : 'Expense'}</td>
        <td class="amt ${t.type==='income'?'pos':'neg'}">${t.type==='income'?'':'-'}${fmt(t.amount)}</td>
        <td style="text-align:right">
          <button class="btn ghost" data-id="${t.id}">Delete</button>
        </td>`;
      tbody.appendChild(tr);
      if(t.type==='income') tin += t.amount; else tex += t.amount;
    });

  $('sum-income').textContent = fmt(tin);
  $('sum-expense').textContent = fmt(tex);
  const net = tin - tex; $('sum-net').textContent = fmt(net);
}

function escapeHTML(str){ const d=document.createElement('div'); d.textContent=str; return d.innerHTML; }

$('date').value = todayISO();
$('btn-add').addEventListener('click', ()=>{ const t = validate(); if(!t) return; data.tx.push(t); save(); clearForm(); render(); });
$('tbody').addEventListener('click', (e)=>{ const btn = e.target.closest('button[data-id]'); if(!btn) return; const id = btn.getAttribute('data-id'); data.tx = data.tx.filter(t=>t.id!==id); save(); render(); });
$('filter-cat').addEventListener('change', render);
$('btn-clear').addEventListener('click', ()=>{ if(confirm('Clear all transactions?')){ data.tx=[]; save(); render(); }});
$('btn-export').addEventListener('click', ()=>{ const blob = new Blob([JSON.stringify(data,null,2)], {type:'application/json'}); const url = URL.createObjectURL(blob); const a = document.createElement('a'); a.href=url; a.download='expense-data.json'; a.click(); URL.revokeObjectURL(url); });
$('import-file').addEventListener('change', (e)=>{ const file = e.target.files[0]; if(!file) return; const reader = new FileReader(); reader.onload = ()=>{ try{ const obj = JSON.parse(reader.result); if(!obj || !Array.isArray(obj.tx)) throw new Error('Invalid file'); data = obj; save(); render(); }catch(err){ alert('Import failed: ' + err.message); } }; reader.readAsText(file); e.target.value = ''; });
function clearForm(){ $('desc').value=''; $('amount').value=''; $('cat').selectedIndex = 0; setType('income'); $('date').value=todayISO(); }
render();

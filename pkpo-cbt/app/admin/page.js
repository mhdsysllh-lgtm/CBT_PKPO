'use client';
import {useState} from 'react';
const formatDate=v=>v?new Date(v).toLocaleString('id-ID',{timeZone:'Asia/Jakarta',day:'2-digit',month:'2-digit',year:'numeric',hour:'2-digit',minute:'2-digit',second:'2-digit'}):'-';
const toLocal=v=>v?new Date(new Date(v).getTime()-new Date(v).getTimezoneOffset()*60000).toISOString().slice(0,16):'';
const csvCell=value=>{let s=String(value??'');if(/^[\s]*[=+@\-\t\r]/.test(s))s="'"+s;return '"'+s.replaceAll('"','""')+'"'};
export default function Admin(){
 const [password,setPassword]=useState(''),[rows,setRows]=useState(null),[settings,setSettings]=useState(null),[error,setError]=useState(''),[info,setInfo]=useState(''),[count,setCount]=useState(10),[busy,setBusy]=useState(false),[search,setSearch]=useState(''),[filter,setFilter]=useState('all');
 async function action(kind='list',payload={}){
  setBusy(true);setError('');setInfo('');
  try{
   const response=await fetch('/api/admin',{method:'POST',headers:{'Content-Type':'application/json'},cache:'no-store',body:JSON.stringify({password,action:kind,...payload})});
   const result=await response.json();if(!response.ok)throw Error(result.error||'Permintaan gagal.');
   if(result.rows)setRows(result.rows);if(result.settings)setSettings(result.settings);
   if(kind==='sync')setInfo(`Sinkronisasi selesai: ${result.synced??0} peserta difinalisasi, ${result.skipped??0} gagal. Peserta tanpa deadline tidak diproses.`);
   else if(kind==='generate')setInfo(`${result.created?.length??0} kode peserta baru berhasil dibuat.`);
   else if(kind!=='list')setInfo('Perubahan berhasil disimpan.');
  }catch(e){setError(e.message)}finally{setBusy(false)}
 }
 const all=rows||[];
 const finished=all.filter(r=>r.finished_at&&Number.isFinite(r.score));
 const passing=Number(settings?.passing_score??75);
 const scores=finished.map(r=>r.score);
 const shown=all.filter(r=>[r.code,r.name,r.unit].some(v=>String(v||'').toLowerCase().includes(search.toLowerCase()))&&(filter==='all'||(filter==='done'?!!r.finished_at:filter==='active'?!!r.started_at&&!r.finished_at:!r.started_at)));
 function exportCsv(){const fields=['code','name','unit','score','started_at','finished_at','active'];const text=[fields.join(','),...shown.map(r=>fields.map(f=>csvCell(r[f])).join(','))].join('\r\n');const url=URL.createObjectURL(new Blob(['\ufeff'+text],{type:'text/csv;charset=utf-8'}));const a=document.createElement('a');a.href=url;a.download='rekap-pkpo.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}
 const stats=[['Terdaftar',all.length],['Selesai',finished.length],['Rata-rata',scores.length?(scores.reduce((a,b)=>a+b,0)/scores.length).toFixed(1):'-'],['Tertinggi',scores.length?Math.max(...scores):'-'],['Terendah',scores.length?Math.min(...scores):'-'],['Kelulusan',finished.length?Math.round(finished.filter(r=>r.score>=passing).length/finished.length*100)+'%':'-']];
 return <main style={{maxWidth:1000}}><div className="card"><h1>Admin CBT PKPO 2.5</h1><p className="muted">Manajemen peserta, pengaturan ujian, dan sinkronisasi hasil.</p>
 <form onSubmit={e=>{e.preventDefault();action()}}><label htmlFor="pass">Kata sandi admin</label><input id="pass" type="password" required autoComplete="current-password" value={password} onChange={e=>setPassword(e.target.value)}/><button className="primary" disabled={busy} style={{marginTop:12}}>Lihat / Segarkan Rekap</button></form>
 {error&&<p role="alert" className="error">{error}</p>}{info&&<p role="status" style={{color:'#087442'}}>{info}</p>}
 {rows&&settings&&<>
 <h2>Ringkasan Hasil</h2><div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(140px,1fr))',gap:10}}>{stats.map(([title,value])=><div key={title} style={{border:'1px solid #dbe5f1',borderRadius:10,padding:14}}><div className="muted" style={{fontSize:13}}>{title}</div><strong style={{fontSize:24,color:'#175ba3'}}>{value}</strong></div>)}</div>
 <h2>Manajemen Peserta</h2><label htmlFor="count">Jumlah kode baru (1–100)</label><input id="count" type="number" min="1" max="100" value={count} onChange={e=>setCount(e.target.value)}/><button type="button" disabled={busy} style={{marginTop:10}} onClick={()=>action('generate',{count:Number(count)})}>Buat Kode Otomatis</button>
 <h2>Pengaturan Ujian</h2><p className="muted">Waktu mengikuti zona perangkat admin. Durasi baru tidak mengubah deadline peserta yang sudah memulai.</p><label htmlFor="opens">Dibuka pada</label><input id="opens" type="datetime-local" value={toLocal(settings.opens_at)} onChange={e=>setSettings({...settings,opens_at:e.target.value?new Date(e.target.value).toISOString():null})}/><label htmlFor="closes">Ditutup pada</label><input id="closes" type="datetime-local" value={toLocal(settings.closes_at)} onChange={e=>setSettings({...settings,closes_at:e.target.value?new Date(e.target.value).toISOString():null})}/><label htmlFor="duration">Durasi (menit)</label><input id="duration" type="number" min="5" max="240" value={settings.duration_minutes} onChange={e=>setSettings({...settings,duration_minutes:e.target.value})}/><label htmlFor="passing">Batas nilai kelulusan</label><input id="passing" type="number" min="0" max="100" value={settings.passing_score} onChange={e=>setSettings({...settings,passing_score:e.target.value})}/><button type="button" className="primary" disabled={busy} style={{marginTop:12}} onClick={()=>action('settings',settings)}>Simpan Pengaturan</button>
 <h2>Sinkronisasi Hasil Ujian</h2><p className="muted">Hanya memfinalisasi peserta yang sudah melewati deadline individual dan belum memiliki hasil. Peserta aktif dan peserta tanpa deadline tidak diubah.</p><button type="button" className="primary" disabled={busy} onClick={()=>{if(window.confirm('Finalisasi peserta yang deadline-nya sudah lewat?'))action('sync')}}>🔄 Sinkronkan Hasil Ujian</button>
 <h2>Daftar Peserta</h2><label htmlFor="search">Cari nama, unit, atau kode</label><input id="search" value={search} onChange={e=>setSearch(e.target.value)} placeholder="Cari peserta..."/><label htmlFor="filter">Filter status</label><select id="filter" value={filter} onChange={e=>setFilter(e.target.value)} style={{padding:12,border:'1px solid #b7c8db',borderRadius:8,width:'100%',background:'white',color:'#17263d'}}><option value="all">Semua</option><option value="done">Selesai</option><option value="active">Sedang ujian</option><option value="new">Belum mulai</option></select><div className="row" style={{margin:'12px 0'}}><span>{shown.length} peserta ditampilkan</span><button type="button" onClick={exportCsv}>Unduh CSV</button></div>
 <div style={{display:'grid',gap:10}}>{shown.map(r=><div key={r.code} style={{border:'1px solid #dbe5f1',borderRadius:10,padding:14,overflowWrap:'anywhere'}}><div className="row"><strong>{r.name||'Belum mengisi nama'}</strong><strong style={{color:'#175ba3'}}>{r.score??'-'} / 100</strong></div><div className="muted" style={{fontSize:13,marginTop:4}}>{r.unit||'-'} • {r.code}</div><div style={{fontSize:13,margin:'9px 0'}}>{r.finished_at?(r.score>=passing?'Lulus':'Belum lulus'):(r.started_at?'Sedang ujian':'Belum mulai')} • Selesai: {formatDate(r.finished_at)}</div><button type="button" disabled={busy} onClick={()=>action('toggle',{code:r.code,active:!r.active})}>{r.active?'Nonaktifkan':'Aktifkan'}</button></div>)}</div>
 </>}</div></main>
}

const $=id=>document.getElementById(id);
const fmt=n=>n.toLocaleString('pt-BR');
const storage='atlas-mapas-v1';
let saved={};try{saved=JSON.parse(localStorage.getItem(storage)||'{}')||{}}catch{}
let config={world:'Meu mundo',x:0,z:0,level:0,cols:5,rows:5,...saved.config};
let completed=saved.completed||{}, selected=null, zoom=1, result, toastTimer, draftLevel=config.level;
function save(){try{localStorage.setItem(storage,JSON.stringify({config,completed}));$('saveStatus').textContent='● Salvo neste navegador'}catch{$('saveStatus').textContent='Não foi possível salvar'}}
function toast(text){$('toast').textContent=text;$('toast').classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').classList.remove('show'),2600)}
function worldKey(){return 'world:'+(config.world.trim().toLowerCase()||'meu mundo')}
function bucket(){return completed[worldKey()]||(completed[worldKey()]={})}
function isDone(c){return Boolean(bucket()[c.key])}
function setDone(c,checked){if(checked)bucket()[c.key]=true;else delete bucket()[c.key];save();render()}
function drawOptions(){const s=128*2**draftLevel;$('scales').innerHTML=[0,1,2,3,4].map(i=>'<button type="button" data-level="'+i+'" class="'+(i===draftLevel?'active':'')+'" aria-pressed="'+(i===draftLevel)+'">'+i+'</button>').join('');$('scaleSize').textContent=fmt(s)+' × '+fmt(s)+' blocos';$('scaleDetail').textContent=(s/16)+' × '+(s/16)+' chunks · '+2**draftLevel+' bloco'+(draftLevel?'s':'')+'/pixel';document.querySelectorAll('[data-dim]').forEach(b=>b.classList.toggle('active',Number(b.dataset.dim)===Number($('rows').value)&&Number(b.dataset.dim)===Number($('cols').value)))}
function initForm(){for(const k of ['world','x','z','cols','rows'])$(k).value=config[k];drawOptions()}
$('scales').addEventListener('click',e=>{if(e.target.dataset.level!==undefined){draftLevel=Number(e.target.dataset.level);drawOptions()}});
$('presets').addEventListener('click',e=>{if(e.target.dataset.dim){$('rows').value=$('cols').value=e.target.dataset.dim;drawOptions()}});
for(const k of ['rows','cols'])$(k).addEventListener('input',drawOptions);
$('configForm').addEventListener('submit',e=>{e.preventDefault();config={world:$('world').value.trim()||'Meu mundo',x:Math.floor(Number($('x').value)),z:Math.floor(Number($('z').value)),cols:Number($('cols').value),rows:Number($('rows').value),level:draftLevel};selected=null;save();render();toast('Painel gerado!')});
function sizing(){const width=$('mapScroll').clientWidth-85;const base=Math.max(76,Math.min(125,Math.floor(width/config.cols)-4));$('mapGrid').style.setProperty('--cell',Math.round(base*zoom)+'px');$('zoomLabel').textContent=Math.round(zoom*100)+'%'}
$('minus').onclick=()=>{zoom=Math.max(.8,zoom-.2);sizing()};$('plus').onclick=()=>{zoom=Math.min(2,zoom+.2);sizing()};window.addEventListener('resize',sizing);
function render(){
result=Atlas.plan(config);const {size,cells,order,left,top,right,bottom}=result;const count=cells.length,done=cells.filter(isDone).length;
if(!cells.some(c=>c.key===selected))selected=cells.find(c=>c.home).key;
$('area').textContent=fmt(size*config.cols)+' × '+fmt(size*config.rows);$('count').textContent=count;$('chunks').textContent=fmt(size/16*config.cols)+' × '+fmt(size/16*config.rows)+' chunks';$('progress').textContent=done+' / '+count;$('bar').style.width=(100*done/count)+'%';
$('coverage').textContent='X: '+fmt(left)+' a '+fmt(right)+'  ·  Z: '+fmt(top)+' a '+fmt(bottom)+'  ·  nível '+config.level;
$('materials').innerHTML=[['Papel',count*(8+config.level)],['Bússolas',count],['Molduras',count]].map(([n,v])=>'<div class="material"><span><b></b>'+n+'</span><strong>'+fmt(v)+'</strong></div>').join('');
$('mapGrid').style.gridTemplateColumns='repeat('+config.cols+',var(--cell))';
$('mapGrid').innerHTML=cells.map(c=>'<button class="cell '+(c.home?'home ':'')+(isDone(c)?'completed ':'')+(selected===c.key?'selected':'')+'" data-key="'+c.key+'" aria-label="Mapa '+c.id+', X '+c.x+', Z '+c.z+(c.home?', base':'')+(isDone(c)?', concluído':'')+'" aria-pressed="'+(selected===c.key)+'"><span class="id">#'+String(c.id).padStart(2,'0')+'</span><span class="state">'+(isDone(c)?'✓':c.home?'⌂':'')+'</span><span class="coords">X '+c.x+'</span><span class="coords">Z '+c.z+'</span>'+(c.home?'<span class="home-dot" title="Posição da base" style="left:'+((config.x-c.minX+.5)/size*100)+'%;top:'+((config.z-c.minZ+.5)/size*100)+'%"></span>':'')+'</button>').join('');
$('route').innerHTML=order.map((c,i)=>'<tr class="'+(isDone(c)?'row-done':'')+'"><td><input type="checkbox" aria-label="Concluir mapa '+c.id+'" data-check="'+c.key+'" '+(isDone(c)?'checked':'')+'></td><td>'+String(i+1).padStart(2,'0')+'</td><td>#'+String(c.id).padStart(2,'0')+(c.home?' · Base':'')+'</td><td>'+c.x+'</td><td>'+c.z+'</td><td><button data-copy="'+c.key+'">Copiar</button></td></tr>').join('');
detail();sizing();
}
function detail(){const c=result.cells.find(c=>c.key===selected);$('detail').innerHTML='<div class="panel-head"><div><div class="detail-title"><h2>Mapa #'+String(c.id).padStart(2,'0')+'</h2>'+(c.home?'<span class="badge">Sua base</span>':'')+'</div><p class="muted">Abra um mapa vazio nestas coordenadas'+(config.level?', depois amplie até o nível '+config.level:'')+'.</p></div><button class="'+(isDone(c)?'secondary':'primary')+'" id="mark">'+(isDone(c)?'✓ Concluído — desfazer':'Marcar como concluído')+'</button></div><div class="detail-grid"><div class="data"><span>Coordenada X</span><strong>'+c.x+'</strong></div><div class="data"><span>Coordenada Z</span><strong>'+c.z+'</strong></div><div class="data"><span>Limites de exploração</span><strong>X '+c.minX+' a '+c.maxX+'</strong><strong>Z '+c.minZ+' a '+c.maxZ+'</strong></div></div><div class="detail-actions"><button id="copyOne" class="secondary">Copiar X / Z</button><p class="tiny">Explore os limites do mapa para preencher toda a imagem. Não é necessário alterar Y.</p></div>';$('mark').onclick=()=>setDone(c,!isDone(c));$('copyOne').onclick=()=>copy('X: '+c.x+' Z: '+c.z)}
$('mapGrid').onclick=e=>{const b=e.target.closest('[data-key]');if(b){selected=b.dataset.key;document.querySelectorAll('.cell').forEach(c=>{const v=c.dataset.key===selected;c.classList.toggle('selected',v);c.setAttribute('aria-pressed',v)});detail()}};
$('mapGrid').ondblclick=e=>{const b=e.target.closest('[data-key]');if(b){e.preventDefault();const c=result.cells.find(c=>c.key===b.dataset.key);if(c)setDone(c,!isDone(c))}};
$('route').onchange=e=>{if(e.target.dataset.check)setDone(result.cells.find(c=>c.key===e.target.dataset.check),e.target.checked)};
$('route').onclick=e=>{if(e.target.dataset.copy){let c=result.cells.find(c=>c.key===e.target.dataset.copy);copy('X: '+c.x+' Z: '+c.z)}};
async function copy(t){try{await navigator.clipboard.writeText(t);toast('Copiado!')}catch{const area=document.createElement('textarea');area.value=t;document.body.append(area);area.select();const ok=document.execCommand('copy');area.remove();toast(ok?'Copiado!':'Não foi possível copiar')}}
$('copyAll').onclick=()=>copy(result.order.map((c,i)=>(i+1)+'. Mapa #'+c.id+' | X: '+c.x+' Z: '+c.z+' | '+(isDone(c)?'Concluído':'Pendente')).join('\n'));
$('export').onclick=()=>{const data='Ordem;Mapa;X;Z;Escala;X mínimo;X máximo;Z mínimo;Z máximo;Concluído\n'+result.order.map((c,i)=>[i+1,c.id,c.x,c.z,config.level,c.minX,c.maxX,c.minZ,c.maxZ,isDone(c)?'Sim':'Não'].join(';')).join('\n');const url=URL.createObjectURL(new Blob(['\ufeff',data],{type:'text/csv;charset=utf-8;'}));const a=document.createElement('a');a.href=url;a.download='atlas-mapas.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);toast('CSV exportado')};
$('reset').onclick=()=>{if(confirm('Limpar o progresso dos mapas deste painel?')){result.cells.forEach(c=>delete bucket()[c.key]);save();render();toast('Progresso limpo')}};
$('help').onclick=()=>$('helpDialog').showModal();$('closeHelp').onclick=()=>$('helpDialog').close();
initForm();render();

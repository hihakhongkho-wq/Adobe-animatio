// Xưởng tạo nhân vật theo bộ phận + thư viện kéo thả + kéo dài timeline.
window.CharacterMaker=(()=>{
const $=id=>document.getElementById(id), W=600, H=900;
// id, tên, cha, tâm x, tâm y, cao mặc định, khớp (tỉ lệ so với ảnh, tính từ tâm), thứ tự vẽ
const S=[
['torso','Thân','',300,340,220,0,.4,8],['hip','Hông','torso',300,465,80,0,-.4,7],
['head','Đầu','torso',300,160,150,0,.4,12],['face','Mặt','head',300,170,80,0,0,13],['hair','Tóc trước','head',300,115,100,0,0,14],['hairBack','Tóc sau','head',300,180,190,0,-.3,0],
['upperL','Bắp tay trái','torso',200,310,135,0,-.4,2],['foreL','Cẳng tay trái','upperL',180,425,125,0,-.4,3],['handL','Bàn tay trái','foreL',175,515,65,0,-.4,4],
['upperR','Bắp tay phải','torso',400,310,135,0,-.4,15],['foreR','Cẳng tay phải','upperR',420,425,125,0,-.4,16],['handR','Bàn tay phải','foreR',425,515,65,0,-.4,17],
['thighL','Đùi trái','hip',260,560,160,0,-.4,5],['shinL','Bắp chân trái','thighL',255,700,160,0,-.4,5.1],['shoeL','Giày trái','shinL',245,800,65,0,-.3,5.2],
['thighR','Đùi phải','hip',340,560,160,0,-.4,6],['shinR','Bắp chân phải','thighR',345,700,160,0,-.4,6.1],['shoeR','Giày phải','shinR',355,800,65,0,-.3,6.2],
['shirt','Áo','torso',300,340,230,0,0,9],['pants','Quần / váy','hip',300,490,130,0,-.3,8.5],['acc','Phụ kiện','head',300,80,80,0,.3,18]
].map(([id,name,parent,x,y,h,jx,jy,z])=>({id,name,parent,x,y,h,jx,jy,z}));
const def=id=>S.find(s=>s.id===id);
let api,parts={},cur='torso',editId=null,src=null,view=null,lasso=null,drag=null;

function load(data){return new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=no;i.src=data})}
function read(file){return new Promise(ok=>{const r=new FileReader();r.onload=()=>ok(r.result);r.readAsDataURL(file)})}
async function setPart(id,data,pos){
 const img=await load(data),d=def(id),old=parts[id];
 parts[id]={img,src:data,x:d.x,y:d.y,s:d.h/img.height,jx:d.jx*img.width,jy:d.jy*img.height,z:d.z,...(old?{x:old.x,y:old.y,z:old.z,s:old.s*old.img.height/img.height}:{}),...pos};
 cur=id;draw();
}
function draw(){
 const c=$('cmCanvas'),g=c.getContext('2d');g.clearRect(0,0,W,H);
 if(src){g.drawImage(src,view.x,view.y,src.width*view.s,src.height*view.s);
  if(lasso){g.strokeStyle='#ff7897';g.lineWidth=3;g.beginPath();lasso.forEach((p,i)=>i?g.lineTo(p.x,p.y):g.moveTo(p.x,p.y));g.stroke()}}
 else{
  Object.values(parts).sort((a,b)=>a.z-b.z).forEach(p=>g.drawImage(p.img,p.x-p.img.width*p.s/2,p.y-p.img.height*p.s/2,p.img.width*p.s,p.img.height*p.s));
  const p=parts[cur];
  if(p){const w=p.img.width*p.s,h=p.img.height*p.s;g.strokeStyle='#a58aff';g.lineWidth=2;g.strokeRect(p.x-w/2,p.y-h/2,w,h);
   g.fillStyle='#58d7e8';g.beginPath();g.arc(p.x+p.jx*p.s,p.y+p.jy*p.s,11,0,7);g.fill()}
 }
 $('cmSlots').innerHTML=S.map(s=>`<button class="small-btn ${s.id===cur?'active':''}" data-slot="${s.id}">${parts[s.id]?'✓ ':''}${s.name}</button>`).join('');
 $('cmHint').textContent=src?`Chọn bộ phận, rồi vẽ một vòng quanh "${def(cur).name}" trên ảnh`:'Kéo ảnh để xếp. Kéo chấm xanh để đặt khớp xương.';
 $('cmCut').textContent=src?'✓ Cắt xong, xem nhân vật':'✂ Cắt từ 1 ảnh gốc';
 if(parts[cur])$('cmSize').value=parts[cur].s*parts[cur].img.height;
}
const pt=e=>{const b=$('cmCanvas').getBoundingClientRect();return{x:(e.clientX-b.left)*W/b.width,y:(e.clientY-b.top)*H/b.height}};
function down(e){
 const p=pt(e);$('cmCanvas').setPointerCapture(e.pointerId);
 if(src){lasso=[p];return}
 const c=parts[cur];
 if(c&&Math.hypot(p.x-c.x-c.jx*c.s,p.y-c.y-c.jy*c.s)<24){drag={joint:true,c};return}
 const inside=q=>Math.abs(p.x-q.x)<q.img.width*q.s/2&&Math.abs(p.y-q.y)<q.img.height*q.s/2;
 const hit=c&&inside(c)?[cur,c]:Object.entries(parts).sort((a,b)=>b[1].z-a[1].z).find(([,q])=>inside(q));
 if(hit){cur=hit[0];drag={c:hit[1],dx:p.x-hit[1].x,dy:p.y-hit[1].y};draw()}
}
function move(e){
 const p=pt(e);
 if(lasso){lasso.push(p);draw()}
 else if(drag){const c=drag.c;if(drag.joint){c.jx=(p.x-c.x)/c.s;c.jy=(p.y-c.y)/c.s}else{c.x=p.x-drag.dx;c.y=p.y-drag.dy}draw()}
}
async function up(){
 drag=null;if(!lasso)return;const L=lasso;lasso=null;
 const xs=L.map(p=>(p.x-view.x)/view.s),ys=L.map(p=>(p.y-view.y)/view.s);
 const x0=Math.max(0,Math.floor(Math.min(...xs))),y0=Math.max(0,Math.floor(Math.min(...ys)));
 const w=Math.min(src.width,Math.ceil(Math.max(...xs)))-x0,h=Math.min(src.height,Math.ceil(Math.max(...ys)))-y0;
 if(L.length<8||w<4||h<4){draw();return}
 const out=document.createElement('canvas');out.width=w;out.height=h;const g=out.getContext('2d');
 g.beginPath();xs.forEach((x,i)=>g.lineTo(x-x0,ys[i]-y0));g.closePath();g.clip();g.drawImage(src,-x0,-y0);
 const id=cur,d=def(id);delete parts[id];
 await setPart(id,out.toDataURL('image/png'),{x:view.x+(x0+w/2)*view.s,y:view.y+(y0+h/2)*view.s,s:view.s,jx:d.jx*w,jy:d.jy*h});
 api.toast('Đã cắt: '+d.name);
}
function save(){
 const ids=Object.keys(parts).sort((a,b)=>parts[a].z-parts[b].z);
 if(!ids.length){api.toast('Hãy thêm ít nhất một bộ phận');return}
 const name=$('cmName').value.trim()||'Nhân vật của tôi';
 const layers=ids.map(k=>{const p=parts[k];return{id:'part_'+k,slot:k,name:name+' · '+def(k).name,src:p.src,x:p.x,y:p.y,rotation:0,scaleX:p.s,scaleY:p.s,opacity:100,pivotX:0,pivotY:0,visible:true,keys:[],easing:'linear',joint:{x:p.jx,y:p.jy},z:p.z}});
 // Tự gắn xương: nếu thiếu bộ phận cha thì nối lên cấp trên
 layers.forEach(l=>{let up=def(l.slot).parent;while(up&&!parts[up])up=def(up).parent;
  if(!up&&l.slot!=='torso'&&parts.torso)up='torso';
  if(up){const p=parts[up];l.parentId='part_'+up;l.bind=[p.s,0,0,p.s,p.x,p.y]}});
 const prev=document.createElement('canvas');prev.width=200;prev.height=300;const g=prev.getContext('2d');
 ids.forEach(k=>{const p=parts[k],w=p.img.width*p.s,h=p.img.height*p.s;g.drawImage(p.img,(p.x-w/2)/3,(p.y-h/2)/3,w/3,h/3)});
 const ch={id:editId||'char_'+Date.now().toString(36),name,layers,preview:prev.toDataURL(),built:true};
 const list=api.state.characters,i=list.findIndex(c=>c.id===ch.id);i<0?list.push(ch):list[i]=ch;
 editId=ch.id;api.autosave();shelf();api.toast('Đã lưu vào thư viện. Kéo nhân vật ra sân khấu để dùng.');
}
async function edit(ch){
 reset();editId=ch.id;$('cmName').value=ch.name;
 for(const l of ch.layers)await setPart(l.slot,l.src,{x:l.x,y:l.y,s:l.scaleX,jx:l.joint.x,jy:l.joint.y,z:l.z});
 open();
}
function reset(){parts={};src=null;editId=null;cur='torso';$('cmName').value=''}
function open(){$('cmModal').classList.remove('hidden');draw();shelf()}
function close(){$('cmModal').classList.add('hidden')}
function shelf(){
 $('cmShelf').innerHTML=api.state.characters.map(c=>`<div class="cm-card" data-id="${c.id}"><img src="${c.preview||''}" draggable="false"><b>${api.escapeHtml(c.name)}</b><div><button class="small-btn" data-act="use">＋ Dùng</button>${c.built?'<button class="small-btn" data-act="edit">Sửa</button>':''}<button class="small-btn" data-act="del">✕</button></div></div>`).join('')||'<span class="muted">Chưa có nhân vật nào được lưu.</span>';
}
// Kéo ảnh nhân vật từ thư viện (cột trái hoặc trong xưởng) rồi thả lên sân khấu
function dragOut(e){
 const img=e.target.closest('.character-card img,.cm-card img');if(!img)return;e.preventDefault();
 const card=img.closest('[data-id],[data-character]'),id=card.dataset.id||card.dataset.character;
 const ghost=img.cloneNode();ghost.className='cm-ghost';document.body.append(ghost);
 const follow=ev=>{ghost.style.left=ev.clientX+'px';ghost.style.top=ev.clientY+'px';if(Math.hypot(ev.clientX-e.clientX,ev.clientY-e.clientY)>12)close()};
 const end=ev=>{ghost.remove();removeEventListener('pointermove',follow);removeEventListener('pointerup',end);removeEventListener('pointercancel',end);
  const c=$('stageCanvas'),b=c.getBoundingClientRect();
  if(ev.type==='pointerup'&&ev.clientX>b.left&&ev.clientX<b.right&&ev.clientY>b.top&&ev.clientY<b.bottom)api.useCharacter(id,{x:(ev.clientX-b.left)*c.width/b.width,y:(ev.clientY-b.top)*c.height/b.height})};
 follow(e);addEventListener('pointermove',follow);addEventListener('pointerup',end);addEventListener('pointercancel',end);
}
// Thu phóng cả bộ xương cho vừa sân khấu và đặt vào điểm thả
function place(ch,layers,at){
 if(!ch.built&&!at)return;
 const xs=[],ys=[];layers.forEach((l,i)=>{const im=ch.built?l.img:null,w=im?im.width*l.scaleX/2:0,h=im?im.height*l.scaleY/2:0;xs.push(l.x-w,l.x+w);ys.push(l.y-h,l.y+h)});
 const c=$('stageCanvas'),x=(Math.min(...xs)+Math.max(...xs))/2,y=(Math.min(...ys)+Math.max(...ys))/2;
 const k=ch.built?c.height*.85/(Math.max(...ys)-Math.min(...ys)):1,to=at||{x:c.width/2,y:c.height/2},tx=to.x-k*x,ty=to.y-k*y;
 layers.forEach(l=>{l.x=k*l.x+tx;l.y=k*l.y+ty;l.scaleX*=k;l.scaleY*=k;if(l.bind){const m=l.bind;l.bind=[k*m[0],k*m[1],k*m[2],k*m[3],k*m[4]+tx,k*m[5]+ty]}});
}
function setDuration(v){
 const last=Math.max(1,...api.state.layers.flatMap(l=>l.keys.map(k=>k.t)));
 api.state.duration=Math.min(600,Math.max(Math.ceil(last),Math.round(v)||10));
 if(api.state.time>api.state.duration)api.state.time=api.state.duration;
 api.renderTimeline();
}
function timelineRendered(){
 const d=api.state.duration,px=50*api.state.zoom;
 if(document.activeElement!==$('durInput'))$('durInput').value=d;
 const h=document.createElement('button');h.className='dur-handle';h.textContent='⇔';h.title='Kéo để thay đổi độ dài';h.style.left=d*px+'px';
 h.onpointerdown=e=>{e.preventDefault();e.stopPropagation();const x=e.clientX,start=d;
  const mv=ev=>setDuration(start+(ev.clientX-x)/px),end=()=>{removeEventListener('pointermove',mv);removeEventListener('pointerup',end);removeEventListener('pointercancel',end);api.autosave()};
  addEventListener('pointermove',mv);addEventListener('pointerup',end);addEventListener('pointercancel',end)};
 $('ruler').append(h);
}
function init(a){
 api=a;
 document.querySelector('.center-area').insertAdjacentHTML('beforeend','<button class="small-btn cm-toggle" id="cmToggle">🧍 Tạo nhân vật</button>');
 document.querySelector('.timeline-top').insertAdjacentHTML('afterend','<div class="dur-bar">Độ dài phim <button class="small-btn" id="durMinus">−5s</button><input id="durInput" type="number" min="1" max="600"><span>giây</span><button class="small-btn" id="durPlus">＋5s</button></div>');
 document.querySelector('.app-shell').insertAdjacentHTML('beforeend',`<div class="cm-modal hidden" id="cmModal"><div class="cm-dialog">
<div class="cm-row"><input id="cmName" placeholder="Tên nhân vật"><button class="small-btn" id="cmNew">Mới</button><button class="small-btn" id="cmClose">✕</button></div>
<div class="cm-main"><div><canvas id="cmCanvas" width="${W}" height="${H}"></canvas><p class="muted" id="cmHint"></p></div>
<div><div class="cm-slots" id="cmSlots"></div>
<div class="cm-row"><button class="primary-btn" id="cmAdd">＋ Ảnh bộ phận</button><button class="small-btn" id="cmCut"></button></div>
<label class="cm-row">Cỡ<input type="range" id="cmSize" min="10" max="800"></label>
<div class="cm-row"><button class="small-btn" id="cmFront">Lên trên</button><button class="small-btn" id="cmBack">Xuống dưới</button><button class="small-btn" id="cmDel">Bỏ bộ phận</button></div>
<button class="primary-btn" id="cmSave">💾 Lưu nhân vật</button></div></div>
<b>Thư viện (kéo ảnh ra sân khấu)</b><div class="cm-shelf" id="cmShelf"></div>
<input type="file" id="cmFile" accept="image/png,image/webp,image/jpeg" hidden></div></div>`);
 let mode='part';
 $('cmToggle').onclick=open;$('cmClose').onclick=close;$('cmNew').onclick=()=>{reset();draw()};$('cmSave').onclick=save;
 $('cmSlots').onclick=e=>{const b=e.target.closest('[data-slot]');if(b){cur=b.dataset.slot;draw()}};
 $('cmAdd').onclick=()=>{mode='part';src=null;$('cmFile').click()};
 $('cmCut').onclick=()=>{if(src){src=null;draw()}else{mode='source';$('cmFile').click()}};
 $('cmFile').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;
  try{let img=await load(await read(f));
   const k=Math.min(1,1600/Math.max(img.width,img.height)),c=document.createElement('canvas');c.width=Math.round(img.width*k);c.height=Math.round(img.height*k);c.getContext('2d').drawImage(img,0,0,c.width,c.height);
   const data=c.toDataURL('image/png');
   if(mode==='part')await setPart(cur,data);else{src=await load(data);const s=Math.min(W/src.width,H/src.height);view={s,x:(W-src.width*s)/2,y:(H-src.height*s)/2};draw()}
  }catch(err){api.toast('Không đọc được ảnh')}};
 $('cmSize').oninput=e=>{const p=parts[cur];if(p){p.s=+e.target.value/p.img.height;draw()}};
 const depth=n=>{if(parts[cur]){parts[cur].z+=n;draw()}};
 $('cmFront').onclick=()=>depth(1.5);$('cmBack').onclick=()=>depth(-1.5);$('cmDel').onclick=()=>{delete parts[cur];draw()};
 const c=$('cmCanvas');c.onpointerdown=down;c.onpointermove=move;c.onpointerup=up;c.onpointercancel=()=>{drag=lasso=null};
 $('cmShelf').onclick=e=>{const b=e.target.closest('[data-act]');if(!b)return;const id=b.closest('[data-id]').dataset.id,ch=api.state.characters.find(x=>x.id===id);
  if(b.dataset.act==='use'){close();api.useCharacter(id)}else if(b.dataset.act==='edit')edit(ch);
  else if(confirm('Xóa “'+ch.name+'” khỏi thư viện?')){api.state.characters.splice(api.state.characters.indexOf(ch),1);if(editId===id)editId=null;api.autosave();shelf()}};
 document.addEventListener('pointerdown',dragOut);
 $('durMinus').onclick=()=>{setDuration(api.state.duration-5);api.autosave()};$('durPlus').onclick=()=>{setDuration(api.state.duration+5);api.autosave()};
 $('durInput').onchange=e=>{setDuration(+e.target.value);e.target.value=api.state.duration;api.autosave()};
 $('timelineScroll').addEventListener('scroll',e=>$('trackLabels').scrollTop=e.target.scrollTop);
}
return{init,place,timelineRendered};
})();

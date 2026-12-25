(() => {
const $ = id => document.getElementById(id);
const canvas = $('stageCanvas'), ctx = canvas.getContext('2d');
const state = {layers:[], selected:null, assets:[], characters:[], fps:30, ratio:'16:9', duration:10, time:0, playing:false, zoom:1, grid:false, onion:false, tool:'select', drag:null, raf:0};
const slotNames = ['head','hair_back','torso','arm_L','arm_R','hand_L','hand_R','leg_L','leg_R','face','weapon'];
let toastTimer;
function toast(msg){const el=$('toast');el.textContent=msg;el.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove('show'),2200)}
function uid(){return 'layer_'+Math.random().toString(36).slice(2,9)}
function selected(){return state.layers.find(l=>l.id===state.selected)}
function deleteSelectedLayer(){
 const index=state.layers.findIndex(l=>l.id===state.selected);
 if(index<0){toast('Hãy chọn layer muốn xóa trước');return}
 const layer=state.layers[index];
 if(!confirm('Bạn có chắc muốn xóa layer “'+layer.name+'” không?'))return;
 Rig.removeChildren(layer);
 state.layers.splice(index,1);
 state.selected=state.layers[Math.min(index,state.layers.length-1)]?.id||null;
 renderAll();autosave();toast('Đã xóa layer: '+layer.name);
}

function makeLayer(asset){
 const img=new Image();
 const layer={id:uid(),name:asset.name.replace(/\.[^.]+$/,''),src:asset.data,img,x:canvas.width/2,y:canvas.height/2,rotation:0,scaleX:1,scaleY:1,opacity:100,pivotX:0,pivotY:0,visible:true,keys:[],easing:'linear'};
 state.layers.push(layer);state.selected=layer.id;
 img.onload=()=>{
   const iw=img.naturalWidth||img.width, ih=img.naturalHeight||img.height;
   if(!iw||!ih){toast('Không đọc được ảnh. Hãy dùng PNG hoặc JPG.');return}
   const fit=Math.min(1,(canvas.width*.78)/iw,(canvas.height*.78)/ih);
   layer.scaleX=fit;layer.scaleY=fit;
   renderAll();autosave();toast('Đã thêm ảnh và tự căn vừa sân khấu: '+layer.name);
 };
 img.onerror=()=>{toast('Ảnh không hỗ trợ hoặc bị lỗi. Hãy chuyển sang PNG/JPG rồi nhập lại.');state.layers=state.layers.filter(x=>x.id!==layer.id);state.selected=state.layers[0]?.id||null;renderAll()};
 img.src=asset.data;
 renderAll();autosave();
}
function importFiles(files){[...files].forEach(file=>{if(!file.type.startsWith('image/'))return;const reader=new FileReader();reader.onload=()=>{const asset={id:uid(),name:file.name,data:reader.result};state.assets.push(asset);makeLayer(asset);renderAssets()};reader.readAsDataURL(file)})}
function resizeStage(){const ratio=state.ratio.split(':').map(Number);canvas.width=state.ratio==='9:16'?720:state.ratio==='1:1'?900:1280;canvas.height=Math.round(canvas.width*ratio[1]/ratio[0]);$('stageBoard').style.aspectRatio=state.ratio.replace(':','/');$('stageResolution').textContent=canvas.width+' × '+canvas.height;state.layers.forEach(l=>{if(!l.x)l.x=canvas.width/2;if(!l.y)l.y=canvas.height/2});draw()}
function drawLayer(l,alpha=1){if(!l.visible||!l.img||!l.img.complete)return;ctx.save();ctx.globalAlpha=(l.opacity/100)*alpha;ctx.transform(...Rig.world(l));ctx.drawImage(l.img,-l.img.width/2,-l.img.height/2);ctx.restore()}
function draw(){ctx.clearRect(0,0,canvas.width,canvas.height);ctx.fillStyle='#202431';ctx.fillRect(0,0,canvas.width,canvas.height);if(state.grid){ctx.strokeStyle='#ffffff12';ctx.lineWidth=1;ctx.beginPath();for(let x=0;x<canvas.width;x+=64){ctx.moveTo(x,0);ctx.lineTo(x,canvas.height)}for(let y=0;y<canvas.height;y+=64){ctx.moveTo(0,y);ctx.lineTo(canvas.width,y)}ctx.stroke()}
 if(state.onion&&selected()){const l=selected();drawLayer({...l,x:l.x-14,y:l.y+8,opacity:20},.35)}
 state.layers.forEach(drawLayer);const l=selected();if(l&&l.img?.complete&&Rig.rigged(l))Rig.drawSelection(ctx,l);else if(l&&l.img?.complete){const w=l.img.width*Math.abs(l.scaleX),h=l.img.height*Math.abs(l.scaleY);ctx.save();ctx.translate(l.x,l.y);ctx.rotate(l.rotation*Math.PI/180);ctx.strokeStyle='#a78bfa';ctx.lineWidth=2;ctx.setLineDash([7,5]);ctx.strokeRect(-w/2,-h/2,w,h);ctx.setLineDash([]);ctx.fillStyle='#bcaaff';ctx.beginPath();ctx.arc(l.pivotX,l.pivotY,6,0,Math.PI*2);ctx.fill();ctx.strokeStyle='#fff';ctx.stroke();ctx.restore()}
 Rig.drawBones(ctx);
 $('stageHint').style.display=state.layers.length?'none':'flex';}
function renderAssets(){
 const box=$('assetList');$('assetCount').textContent=state.assets.length;
 if(!state.assets.length){box.innerHTML='<div class="empty-state"><div class="empty-icon">▧</div><b>Chưa có hình ảnh</b><p>Nhập PNG/WebP để bắt đầu dựng nhân vật.</p><button class="outline-btn" id="emptyImportBtn2">＋ Import images</button></div>';const b=$('emptyImportBtn2');if(b)b.onclick=()=>$('imageFiles').click();return}
 box.innerHTML=state.assets.map(a=>`<div class="asset-item" data-asset="${a.id}"><img class="asset-thumb" src="${a.data}"><div class="asset-meta"><b>${escapeHtml(a.name)}</b><small>IMAGE ASSET</small></div><button class="small-btn crop-asset" data-crop="${a.id}">✂ Cắt</button><span class="add-asset">＋</span></div>`).join('');
 box.querySelectorAll('.asset-item').forEach(el=>{el.onclick=e=>{if(e.target.closest('[data-crop]'))return;const a=state.assets.find(x=>x.id===el.dataset.asset);if(a)makeLayer(a)}});
 box.querySelectorAll('[data-crop]').forEach(btn=>btn.onclick=e=>{e.stopPropagation();const a=state.assets.find(x=>x.id===btn.dataset.crop);if(a)openCrop(a)});
}

// Crop a selected rectangle from a sprite sheet or multi-part character image.
let cropSource=null,cropImage=null,cropView={scale:1,ox:0,oy:0,rect:null,drag:null};
function openCrop(asset){
 cropSource=asset;cropImage=new Image();cropImage.onload=()=>{
  const c=$('cropCanvas'),g=c.getContext('2d'),maxW=640,maxH=480,scale=Math.min(maxW/cropImage.width,maxH/cropImage.height,1);
  c.width=Math.max(1,Math.round(cropImage.width*scale));c.height=Math.max(1,Math.round(cropImage.height*scale));
  cropView={scale,ox:0,oy:0,rect:{x:c.width*.25,y:c.height*.25,w:c.width*.5,h:c.height*.5},drag:null};
  drawCrop();syncCropFields();$('cropModal').classList.remove('hidden');
 };cropImage.onerror=()=>toast('Không mở được ảnh để cắt');cropImage.src=asset.data;
}
function drawCrop(){
 const c=$('cropCanvas'),g=c.getContext('2d');g.clearRect(0,0,c.width,c.height);g.drawImage(cropImage,0,0,c.width,c.height);
 const r=cropView.rect;if(!r)return;g.save();g.fillStyle='#05071199';g.fillRect(0,0,c.width,c.height);g.clearRect(r.x,r.y,r.w,r.h);g.drawImage(cropImage,r.x/cropView.scale,r.y/cropView.scale,r.w/cropView.scale,r.h/cropView.scale,r.x,r.y,r.w,r.h);g.strokeStyle='#b9a6ff';g.lineWidth=2;g.setLineDash([7,4]);g.strokeRect(r.x,r.y,r.w,r.h);g.setLineDash([]);g.fillStyle='#b9a6ff';[[r.x,r.y],[r.x+r.w,r.y],[r.x,r.y+r.h],[r.x+r.w,r.y+r.h]].forEach(([x,y])=>{g.fillRect(x-4,y-4,8,8)});g.restore();
}
function syncCropFields(){const r=cropView.rect;if(!r)return;[['cropX',r.x],['cropY',r.y],['cropW',r.w],['cropH',r.h]].forEach(([id,v])=>$(id).value=Math.round(v/cropView.scale))}
function cropPoint(e){const c=$('cropCanvas'),b=c.getBoundingClientRect();return {x:(e.clientX-b.left)*c.width/b.width,y:(e.clientY-b.top)*c.height/b.height}}
$('cropCanvas').addEventListener('pointerdown',e=>{const p=cropPoint(e);cropView.rect={x:p.x,y:p.y,w:1,h:1};cropView.drag=p;$('cropCanvas').setPointerCapture(e.pointerId);drawCrop();syncCropFields()});
$('cropCanvas').addEventListener('pointermove',e=>{if(!cropView.drag)return;const p=cropPoint(e),s=cropView.drag;cropView.rect={x:Math.max(0,Math.min(s.x,p.x)),y:Math.max(0,Math.min(s.y,p.y)),w:Math.max(1,Math.min($('cropCanvas').width,Math.max(s.x,p.x))-Math.max(0,Math.min(s.x,p.x))),h:Math.max(1,Math.min($('cropCanvas').height,Math.max(s.y,p.y))-Math.max(0,Math.min(s.y,p.y)))};drawCrop();syncCropFields()});
$('cropCanvas').addEventListener('pointerup',()=>{cropView.drag=null});
['cropX','cropY','cropW','cropH'].forEach(id=>$(id).addEventListener('change',()=>{const s=cropView.scale,r=cropView.rect||{x:0,y:0,w:100*s,h:100*s};r.x=Math.max(0,Math.min(cropImage.width*s-1,(+$('cropX').value||0)*s));r.y=Math.max(0,Math.min(cropImage.height*s-1,(+$('cropY').value||0)*s));r.w=Math.max(1,Math.min(cropImage.width*s-r.x,(+$('cropW').value||1)*s));r.h=Math.max(1,Math.min(cropImage.height*s-r.y,(+$('cropH').value||1)*s));cropView.rect=r;drawCrop()}));
$('cropReset').onclick=()=>{cropView.rect={x:0,y:0,w:$('cropCanvas').width,h:$('cropCanvas').height};drawCrop();syncCropFields()};
$('cropClose').onclick=()=>$('cropModal').classList.add('hidden');
$('cropApply').onclick=()=>{const r=cropView.rect;if(!r||r.w<2||r.h<2){toast('Hãy khoanh vùng cần cắt trước');return}const sx=Math.round(r.x/cropView.scale),sy=Math.round(r.y/cropView.scale),sw=Math.max(1,Math.round(r.w/cropView.scale)),sh=Math.max(1,Math.round(r.h/cropView.scale));const out=document.createElement('canvas');out.width=sw;out.height=sh;out.getContext('2d').drawImage(cropImage,sx,sy,sw,sh,0,0,sw,sh);const data=out.toDataURL('image/png'),asset={id:uid(),name:cropSource.name.replace(/\.[^.]+$/,'')+' - crop '+(state.assets.length+1),data};state.assets.push(asset);$('cropModal').classList.add('hidden');makeLayer(asset);renderAssets();autosave();toast('Đã cắt riêng bộ phận và thêm vào sân khấu')};
// Character presets store a whole assembled multi-layer character for reuse.
function renderCharacters(){const box=$('assetList');$('assetCount').textContent=state.characters.length;if(!state.characters.length){box.innerHTML='<div class="empty-state"><div class="empty-icon">♙</div><b>Chưa có nhân vật lưu</b><p>Dựng nhân vật từ nhiều bộ phận, sau đó nhấn “Lưu nhân vật”.</p></div>';return}box.innerHTML=state.characters.map(ch=>`<div class="character-card" data-character="${ch.id}"><img src="${ch.preview||''}"><div class="character-meta"><b>${escapeHtml(ch.name)}</b><small>${ch.layers.length} bộ phận · nhân vật đã lưu</small></div><button class="small-btn" data-use-character="${ch.id}">＋ Dùng</button></div>`).join('');box.querySelectorAll('[data-use-character]').forEach(b=>b.onclick=()=>useCharacter(b.dataset.useCharacter))}
function saveCharacter(){if(!state.layers.length){toast('Hãy nhập và sắp xếp các bộ phận trước');return}const name=prompt('Đặt tên cho nhân vật:','Nhân vật mới');if(!name)return;const saved=state.layers.map(({img,...l})=>({...l,id:uid()}));Rig.remap(state.layers,saved);const preview=selected()?.src||saved[0]?.src;state.characters.push({id:uid(),name,layers:saved,preview});renderCharacters();autosave();toast('Đã lưu nhân vật vào thư viện trên thiết bị')}
function useCharacter(id,at){const ch=state.characters.find(x=>x.id===id);if(!ch)return;const clones=ch.layers.map(l=>{const img=new Image();img.src=l.src;img.onload=draw;return {...l,id:uid(),x:l.x,y:l.y,img,keys:[]}});Rig.remap(ch.layers,clones);Promise.all(clones.map(l=>l.img.decode().catch(()=>{}))).then(()=>{CharacterMaker.place(ch,clones,at);state.layers.push(...clones);state.selected=clones[0]?.id||null;renderAll();autosave();toast('Đã thêm nhân vật: '+ch.name)})}
function escapeHtml(s){return s.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
function renderInspector(){const l=selected();$('inspector').classList.toggle('hidden',!l);$('inspectorEmpty').classList.toggle('hidden',!!l);$('deleteSelectedLayerBtn').disabled=!l;$('deleteLayerBtn').disabled=!l;if(!l)return;$('selectedName').textContent=l.name;$('selectedThumb').src=l.src;$('selectedThumb').textContent='';['X','Y','Rotation','Opacity','ScaleX','ScaleY'].forEach((p,i)=>{$('prop'+p).value=[l.x,l.y,l.rotation,l.opacity,l.scaleX,l.scaleY][i]});$('pivotX').value=l.pivotX;$('pivotY').value=l.pivotY;$('easingSelect').value=l.easing;$('selectionStatus').textContent=l.name}
function renderTimeline(){const labels=$('trackLabels'),rows=$('trackRows');labels.innerHTML='<div class="ruler-spacer">LAYER / TRACK</div>';rows.innerHTML='';const scale=50*state.zoom;const total=Math.ceil(state.duration*state.fps);$('timelineContent').style.width=(Math.max(900,total*scale/state.fps+40))+'px';$('ruler').innerHTML='';for(let s=0;s<=state.duration;s++){const mark=document.createElement('span');mark.textContent=s+'s';mark.style.left=(s*scale)+'px';$('ruler').append(mark)}
 state.layers.forEach(l=>{const label=document.createElement('div');label.className='track-label '+(l.id===state.selected?'selected':'');label.innerHTML=`<span class="layer-eye">${l.visible?'◉':'○'}</span><span>▧</span><span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${escapeHtml(l.name)}</span>`;label.onclick=()=>{state.selected=l.id;renderAll()};const del=document.createElement('button');del.type='button';del.className='track-delete';del.textContent='✕';del.title='Xóa layer';del.onclick=e=>{e.stopPropagation();state.selected=l.id;renderAll();deleteSelectedLayer()};label.append(del);labels.append(label);const row=document.createElement('div');row.className='track-row '+(l.id===state.selected?'selected':'');row.style.width='100%';row.onclick=e=>{const rect=row.getBoundingClientRect();state.time=Math.max(0,Math.min(state.duration,(e.clientX-rect.left)/scale));updateTimeUI();draw()};l.keys.forEach(k=>{const dot=document.createElement('div');dot.className='keyframe';dot.style.left=(k.t*scale-5)+'px';dot.title='Frame '+Math.round(k.t*state.fps);dot.onclick=e=>{e.stopPropagation();state.time=k.t;updateTimeUI();draw()};row.append(dot)});rows.append(row)});
 $('playhead').style.left=(state.time*scale)+'px';CharacterMaker.timelineRendered()}
function renderAll(){renderAssets();renderInspector();renderTimeline();draw();Rig.sync()}
function updateTimeUI(){$('timecode').textContent=new Date(state.time*1000).toISOString().slice(11,19);const x=state.time*50*state.zoom,sc=$('timelineScroll');$('playhead').style.left=x+'px';if(state.playing&&(x<sc.scrollLeft||x>sc.scrollLeft+sc.clientWidth-20))sc.scrollLeft=Math.max(0,x-20)}
function snapshot(l){return {t:state.time,x:l.x,y:l.y,rotation:l.rotation,scaleX:l.scaleX,scaleY:l.scaleY,opacity:l.opacity,boneRot:l.boneRot||0}}
function addKey(){const l=selected();if(!l){toast('Hãy chọn một layer trước');return}const key=snapshot(l);const old=l.keys.findIndex(k=>Math.abs(k.t-key.t)<.001);if(old>=0)l.keys[old]=key;else l.keys.push(key);l.keys.sort((a,b)=>a.t-b.t);renderTimeline();autosave();toast('Đã thêm keyframe')}
function applyTime(t){state.layers.forEach(l=>{if(!l.keys.length)return;const keys=l.keys;if(t<=keys[0].t){Object.assign(l,keys[0]);return}if(t>=keys[keys.length-1].t){Object.assign(l,keys[keys.length-1]);return}let a=keys[0],b=keys[1];for(let i=0;i<keys.length-1;i++)if(t>=keys[i].t&&t<=keys[i+1].t){a=keys[i];b=keys[i+1];break}let p=(t-a.t)/(b.t-a.t);if(l.easing==='ease')p=p*p*(3-2*p);if(l.easing==='step')p=0;['x','y','rotation','scaleX','scaleY','opacity','boneRot'].forEach(k=>l[k]=(a[k]||0)+((b[k]||0)-(a[k]||0))*p)})}
function tick(){if(!state.playing)return;state.time+=1/state.fps;if(state.time>state.duration)state.time=0;applyTime(state.time);draw();updateTimeUI();state.raf=requestAnimationFrame(tick)}
function play(){state.playing=!state.playing;$('playBtn').textContent=state.playing?'Ⅱ':'▶';if(state.playing)state.raf=requestAnimationFrame(tick);else cancelAnimationFrame(state.raf)}
function setProp(id,key,parse=parseFloat){$(id).addEventListener('input',()=>{const l=selected();if(!l)return;l[key]=parse($(id).value)||0;draw()})}
function point(e){const r=canvas.getBoundingClientRect();return {x:(e.clientX-r.left)*canvas.width/r.width,y:(e.clientY-r.top)*canvas.height/r.height}}
function hitTest(p,l){return Rig.hit(p,l)}
canvas.addEventListener('pointerdown',e=>{const p=point(e),l=selected();if(Rig.pointer(p))return;if(l&&!Rig.rigged(l)&&Math.hypot(p.x-l.x-l.pivotX,p.y-l.y-l.pivotY)<14){state.drag={type:'pivot',start:p,ox:l.pivotX,oy:l.pivotY};canvas.setPointerCapture(e.pointerId);return}let hit=[...state.layers].reverse().find(x=>hitTest(p,x));if(hit){state.selected=hit.id;const tool=state.tool;state.drag={type:tool,start:p,ox:hit.x,oy:hit.y,rot:hit.rotation,sx:hit.scaleX,sy:hit.scaleY,bone:hit.boneRot||0};renderInspector();renderTimeline();draw();Rig.sync();canvas.setPointerCapture(e.pointerId)}else{state.selected=null;renderAll()}});
canvas.addEventListener('pointermove',e=>{if(!state.drag)return;const p=point(e),l=selected(),d=state.drag;if(!l)return;const dx=p.x-d.start.x,dy=p.y-d.start.y;if(d.type==='pivot'){l.pivotX=d.ox+dx;l.pivotY=d.oy+dy;$('pivotX').value=l.pivotX;$('pivotY').value=l.pivotY}else if(d.type==='select'){const m=Rig.localDelta(l,dx,dy);l.x=d.ox+m.x;l.y=d.oy+m.y;$('propX').value=Math.round(l.x);$('propY').value=Math.round(l.y)}else if(d.type==='rotate'&&Rig.rigged(l)){l.boneRot=d.bone+dx*.5;Rig.sync()}else if(d.type==='rotate'){l.rotation=d.rot+dx*.5;$('propRotation').value=Math.round(l.rotation)}else if(d.type==='scale'){const factor=Math.max(.05,1+dx/180);l.scaleX=d.sx*factor;l.scaleY=d.sy*factor;$('propScaleX').value=l.scaleX.toFixed(2);$('propScaleY').value=l.scaleY.toFixed(2)}draw()});
canvas.addEventListener('pointerup',()=>state.drag=null);
$('importBtn').onclick=$('emptyImportBtn').onclick=()=>$('imageFiles').click();$('imageFiles').onchange=e=>importFiles(e.target.files);
$('saveBtn').onclick=()=>{const data={app:'Anime Rig Studio',version:1,name:$('projectName').value,fps:state.fps,ratio:state.ratio,duration:state.duration,assets:state.assets,characters:state.characters,layers:state.layers.map(({img,...l})=>l)};const blob=new Blob([JSON.stringify(data)],{type:'application/json'});download(blob,($('projectName').value||'anime-project')+'.json');toast('Đã xuất file dự án JSON')};
function download(blob,name){const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)}
$('openBtn').onclick=()=>$('projectFile').click();$('projectFile').onchange=e=>{const f=e.target.files[0];if(!f)return;const r=new FileReader();r.onload=()=>{try{const d=JSON.parse(r.result);$('projectName').value=d.name||'Imported project';state.assets=d.assets||[];state.characters=[...new Map([...state.characters,...(d.characters||[])].map(c=>[c.id,c])).values()];state.duration=d.duration||10;state.layers=(d.layers||[]).map(l=>{const img=new Image();img.src=l.src;img.onload=draw;return {...l,img}});state.fps=d.fps||30;state.ratio=d.ratio||'16:9';$('fpsSelect').value=state.fps;$('ratioSelect').value=state.ratio;resizeStage();state.selected=state.layers[0]?.id||null;renderAll();toast('Đã mở dự án')}catch(err){toast('File dự án không hợp lệ')}};r.readAsText(f)};
$('exportPngBtn').onclick=()=>{rigApi.hideOverlay=true;draw();canvas.toBlob(b=>download(b,'anime-scene.png'));rigApi.hideOverlay=false;draw()};
$('fpsSelect').onchange=e=>{state.fps=+e.target.value;renderTimeline()};$('ratioSelect').onchange=e=>{state.ratio=e.target.value;resizeStage();renderAll()};
$('gridBtn').onclick=()=>{state.grid=!state.grid;$('gridBtn').classList.toggle('active',state.grid);draw()};$('safeBtn').onclick=()=>{$('safeFrame').classList.toggle('hidden');$('safeBtn').classList.toggle('active')};$('onionBtn').onclick=()=>{state.onion=!state.onion;$('onionBtn').classList.toggle('active',state.onion);draw()};
$('fitBtn').onclick=()=>{$('stageWrap').scrollTo({top:0,left:0,behavior:'smooth'});toast('Đã căn giữa sân khấu')};
$('playBtn').onclick=play;$('toStartBtn').onclick=()=>{state.time=0;applyTime(0);updateTimeUI();draw()};$('toEndBtn').onclick=()=>{state.time=state.duration;applyTime(state.time);updateTimeUI();draw()};
$('addKeyBtn').onclick=addKey;$('addLayerBtn').onclick=()=>$('imageFiles').click();
$('deleteLayerBtn').onclick=deleteSelectedLayer;
$('deleteSelectedLayerBtn').onclick=deleteSelectedLayer;
$('plusZoom').onclick=()=>{state.zoom=Math.min(2,state.zoom+.1);$('zoomLabel').textContent=Math.round(state.zoom*100)+'%';renderTimeline()};$('minusZoom').onclick=()=>{state.zoom=Math.max(.5,state.zoom-.1);$('zoomLabel').textContent=Math.round(state.zoom*100)+'%';renderTimeline()};
$('flipBtn').onclick=()=>{const l=selected();if(l){l.scaleX*=-1;$('propScaleX').value=l.scaleX;draw()}};$('centerBtn').onclick=()=>{const l=selected();if(l){l.x=canvas.width/2;l.y=canvas.height/2;renderInspector();draw()}};
setProp('propX','x');setProp('propY','y');setProp('propRotation','rotation');setProp('propOpacity','opacity');setProp('propScaleX','scaleX');setProp('propScaleY','scaleY');setProp('pivotX','pivotX');setProp('pivotY','pivotY');
$('easingSelect').onchange=e=>{const l=selected();if(l)l.easing=e.target.value};
document.querySelectorAll('.tool-btn').forEach(b=>b.onclick=()=>{document.querySelectorAll('.tool-btn').forEach(x=>x.classList.remove('active'));b.classList.add('active');state.tool=b.dataset.tool});
document.querySelectorAll('.asset-tabs button').forEach(b=>b.onclick=()=>{document.querySelectorAll('.asset-tabs button').forEach(x=>x.classList.remove('active'));b.classList.add('active');if(b.dataset.tab==='rig'){$('assetList').innerHTML='<div class="empty-state"><div class="empty-icon">♙</div><b>Character rig slots</b><p>'+slotNames.join(' · ')+'</p><span class="muted">Dùng công cụ Cắt để tách đầu, thân, tay, chân từ một ảnh lớn. Sau đó ghép các phần trên sân khấu.</span></div>'}else if(b.dataset.tab==='characters')renderCharacters();else renderAssets()});
$('saveCharacterBtn').onclick=saveCharacter;

// IndexedDB autosave: project stays on this device between visits.
const DB_NAME='anime-rig-studio-db', DB_STORE='projects';
function openDB(){return new Promise((resolve,reject)=>{const req=indexedDB.open(DB_NAME,1);req.onupgradeneeded=()=>req.result.createObjectStore(DB_STORE);req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error)})}
function projectData(){return {app:'Anime Rig Studio',version:2,name:$('projectName').value,fps:state.fps,ratio:state.ratio,duration:state.duration,time:state.time,assets:state.assets,characters:state.characters,layers:state.layers.map(({img,...l})=>l),audioData:state.audioData||null,audioName:state.audioName||''}}
async function autosave(){try{const db=await openDB();await new Promise((resolve,reject)=>{const tx=db.transaction(DB_STORE,'readwrite');tx.objectStore(DB_STORE).put(projectData(),'latest');tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error)});db.close();$('autosaveStatus')?.replaceChildren(document.createTextNode('Đã tự lưu'))}catch(e){console.warn('Autosave unavailable',e)}}
async function restoreAutosave(){try{const db=await openDB();const data=await new Promise((resolve,reject)=>{const r=db.transaction(DB_STORE).objectStore(DB_STORE).get('latest');r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)});db.close();if(!data)return;$('projectName').value=data.name||'Anime Project';state.assets=data.assets||[];state.characters=data.characters||[];state.layers=(data.layers||[]).map(l=>{const img=new Image();img.src=l.src;img.onload=draw;return {...l,img}});state.fps=data.fps||30;state.ratio=data.ratio||'16:9';state.duration=data.duration||10;state.time=data.time||0;state.audioData=data.audioData||null;state.audioName=data.audioName||'';$('fpsSelect').value=state.fps;$('ratioSelect').value=state.ratio;if(state.audioData){$('audioPlayer').src=state.audioData;$('audioName').textContent=state.audioName||'Audio track';drawWaveformFromUrl(state.audioData)}resizeStage();state.selected=state.layers[0]?.id||null;renderAll();toast('Đã khôi phục bản tự lưu trên thiết bị')}catch(e){console.warn('Restore skipped',e)}}
let autosaveTimer=setInterval(autosave,2500);
// Audio import and visual waveform.
function drawWaveform(buffer){const c=$('waveCanvas'),g=c.getContext('2d');g.clearRect(0,0,c.width,c.height);const data=buffer.getChannelData(0),step=Math.max(1,Math.floor(data.length/c.width));g.fillStyle='#9b83f5';for(let x=0;x<c.width;x++){let peak=0;for(let j=0;j<step;j++)peak=Math.max(peak,Math.abs(data[x*step+j]||0));const h=Math.max(1,peak*18);g.fillRect(x,(c.height-h)/2,1,h)}}
async function drawWaveformFromUrl(url){try{const res=await fetch(url),buf=await res.arrayBuffer(),AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;const ac=new AC(),decoded=await ac.decodeAudioData(buf);drawWaveform(decoded);ac.close()}catch(e){console.warn('Waveform decode failed',e)}}
$('addAudioBtn').onclick=()=>$('audioFile').click();$('audioFile').onchange=e=>{const file=e.target.files[0];if(!file)return;const reader=new FileReader();reader.onload=()=>{state.audioData=reader.result;state.audioName=file.name;$('audioPlayer').src=state.audioData;$('audioName').textContent=file.name;drawWaveformFromUrl(state.audioData);autosave();toast('Đã thêm âm thanh vào timeline')};reader.readAsDataURL(file)};
// Export a rendered canvas recording. WebM is offered only when the browser supports it.
$('exportVideoBtn').onclick=()=>{if(!canvas.captureStream||!window.MediaRecorder){toast('Trình duyệt này chưa hỗ trợ xuất video. Hãy mở bằng Chrome hoặc máy tính.');return}const mime=['video/webm;codecs=vp9','video/webm;codecs=vp8','video/webm'].find(t=>MediaRecorder.isTypeSupported(t));if(!mime){toast('Thiết bị không hỗ trợ định dạng WebM.');return}Rig.close();draw();const stream=canvas.captureStream(state.fps);let audioStream=null;const audio=$('audioPlayer');if(state.audioData&&audio.captureStream){try{audioStream=audio.captureStream();audioStream.getAudioTracks().forEach(t=>stream.addTrack(t))}catch(e){}}let recorder;try{recorder=new MediaRecorder(stream,{mimeType:mime})}catch(e){toast('Không thể khởi tạo bộ xuất video trên trình duyệt này.');return}const chunks=[];recorder.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)};recorder.onstop=()=>{download(new Blob(chunks,{type:'video/webm'}),(($('projectName').value||'anime-scene').replace(/[^\w-]+/g,'_'))+'.webm');state.playing=false;cancelAnimationFrame(state.raf);$('playBtn').textContent='▶';audio.pause();toast('Đã xuất video WebM')};state.time=0;applyTime(0);updateTimeUI();if(state.audioData){audio.currentTime=0;audio.play().catch(()=>{})}recorder.start(200);state.playing=true;$('playBtn').textContent='Ⅱ';const started=performance.now();const frame=()=>{if(!state.playing)return;state.time=Math.min(state.duration,(performance.now()-started)/1000);applyTime(state.time);draw();updateTimeUI();if(state.time>=state.duration){state.playing=false;recorder.stop();return}state.raf=requestAnimationFrame(frame)};state.raf=requestAnimationFrame(frame)};

const rigApi={state,selected,draw,renderAll,autosave,toast,escapeHtml,addKey,play,seek:t=>{state.time=t;applyTime(t);updateTimeUI();draw()}};Rig.init(rigApi);CharacterMaker.init({state,toast,autosave,escapeHtml,useCharacter,renderTimeline});
renderAll();resizeStage();window.addEventListener('resize',draw);
restoreAutosave();
})();

// Gắn xương (forward kinematics) + nút xóa trên từng layer.
// layer.parentId: layer cha | layer.joint: khớp xoay (pixel ảnh, tính từ tâm)
// layer.bind: ma trận của layer cha lúc nối | layer.boneRot: góc gập tại khớp
window.Rig = (() => {
  const I = [1,0,0,1,0,0];
  const mul = (m,n) => [m[0]*n[0]+m[2]*n[1], m[1]*n[0]+m[3]*n[1], m[0]*n[2]+m[2]*n[3], m[1]*n[2]+m[3]*n[3], m[0]*n[4]+m[2]*n[5]+m[4], m[1]*n[4]+m[3]*n[5]+m[5]];
  const inv = m => { const d=m[0]*m[3]-m[1]*m[2]; if(!d) return I; return [m[3]/d,-m[1]/d,-m[2]/d,m[0]/d,(m[2]*m[5]-m[3]*m[4])/d,(m[1]*m[4]-m[0]*m[5])/d]; };
  const apply = (m,x,y) => ({x:m[0]*x+m[2]*y+m[4], y:m[1]*x+m[3]*y+m[5]});
  const rot = deg => { const a=(deg||0)*Math.PI/180; return [Math.cos(a),Math.sin(a),-Math.sin(a),Math.cos(a),0,0]; };
  const own = l => mul(mul([1,0,0,1,l.x,l.y], rot(l.rotation)), [l.scaleX,0,0,l.scaleY,0,0]);
  const jointOf = l => l.joint || {x:0,y:0};
  function bend(l, pose=l) {
    if(!pose.boneRot) return I;
    const j=apply(own(pose), jointOf(l).x, jointOf(l).y);
    return mul(mul([1,0,0,1,j.x,j.y], rot(pose.boneRot)), [1,0,0,1,-j.x,-j.y]);
  }
  let api, open=false, placing=false;
  const find = id => api.state.layers.find(l => l.id===id);
  function delta(l) { const p = l.parentId && find(l.parentId); return p ? mul(world(p), inv(l.bind||I)) : I; }
  function world(l) { return mul(mul(delta(l), bend(l)), own(l)); }
  const rigged = l => !!(l.parentId || l.joint || l.boneRot);

  function hit(p,l) {
    if(!l?.img) return false;
    const q=apply(inv(world(l)),p.x,p.y);
    return Math.abs(q.x)<l.img.width/2 && Math.abs(q.y)<l.img.height/2;
  }
  // Đổi độ dời trên sân khấu sang hệ tọa độ riêng của layer
  function localDelta(l,dx,dy) { const m=inv(mul(delta(l),bend(l))); return {x:m[0]*dx+m[2]*dy, y:m[1]*dx+m[3]*dy}; }

  function detach(l) {
    if(!l.parentId) return;
    const D=delta(l);
    const bake = o => {
      const m=mul(D,own(o)), sx=Math.hypot(m[0],m[1]);
      if(!sx) return;
      Object.assign(o,{x:m[4], y:m[5], rotation:Math.atan2(m[1],m[0])*180/Math.PI, scaleX:sx, scaleY:(m[0]*m[3]-m[1]*m[2])/sx});
    };
    if(D.some((v,i)=>Math.abs(v-I[i])>1e-9)) { bake(l); l.keys.forEach(bake); }
    delete l.parentId; delete l.bind;
  }
  function attach(l,parentId) {
    for(let a=find(parentId); a; a=find(a.parentId)) if(a.id===l.id) { api.toast('Không thể nối vòng lặp (layer con không thể làm cha)'); return; }
    detach(l);
    const p=find(parentId);
    if(p) { l.parentId=p.id; l.bind=world(p); }
  }
  // Đổi vị trí khớp mà hình không bị nhảy
  function setJoint(l,p) {
    const q=apply(inv(world(l)),p.x,p.y), old=jointOf(l);
    const fix = o => {
      if(!o.boneRot) return;
      const a=apply(own(o),old.x,old.y), b=apply(own(o),q.x,q.y), dx=a.x-b.x, dy=a.y-b.y, r=rot(o.boneRot);
      o.x+=dx-(r[0]*dx+r[2]*dy); o.y+=dy-(r[1]*dx+r[3]*dy);
    };
    fix(l); l.keys.forEach(fix);
    l.joint={x:q.x,y:q.y};
  }
  function removeChildren(removed) {
    api.state.layers.filter(c=>c.parentId===removed.id).forEach(c=>{ detach(c); const g=removed.parentId&&find(removed.parentId); if(g){c.parentId=g.id;c.bind=world(g);} });
  }
  function remap(originals, copies) {
    const ids=new Map(originals.map((l,i)=>[l.id,copies[i].id]));
    copies.forEach(c=>{ if(!c.parentId) return; if(ids.has(c.parentId)) c.parentId=ids.get(c.parentId); else { delete c.parentId; delete c.bind; } });
  }

  function drawSelection(ctx,l) {
    const w=l.img.width/2, h=l.img.height/2, m=world(l);
    ctx.save(); ctx.strokeStyle='#a78bfa'; ctx.lineWidth=2; ctx.setLineDash([7,5]); ctx.beginPath();
    [[-w,-h],[w,-h],[w,h],[-w,h]].forEach(([x,y],i)=>{const p=apply(m,x,y); i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y);});
    ctx.closePath(); ctx.stroke(); ctx.restore();
  }
  function drawBones(ctx) {
    if(!open || api.state.playing || api.hideOverlay) return;
    const at = l => apply(world(l), jointOf(l).x, jointOf(l).y);
    ctx.save(); ctx.lineCap='round';
    api.state.layers.filter(rigged).forEach(l=>{
      const a=at(l), p=l.parentId&&find(l.parentId);
      if(p) { const b=at(p); ctx.strokeStyle='#58d7e8'; ctx.lineWidth=5; ctx.beginPath(); ctx.moveTo(b.x,b.y); ctx.lineTo(a.x,a.y); ctx.stroke(); }
      ctx.fillStyle=l.id===api.state.selected?'#ff7897':'#58d7e8'; ctx.beginPath(); ctx.arc(a.x,a.y,9,0,Math.PI*2); ctx.fill();
    });
    ctx.restore();
  }

  const $ = id => document.getElementById(id);
  function sync() {
    if(!open) return;
    const l=api.selected(), s=api.state;
    $('rigBody').hidden=!l; $('rigEmpty').hidden=!!l;
    $('rigTime').max=s.duration; $('rigTime').value=s.time; $('rigTimeText').textContent=s.time.toFixed(1)+'s';
    if(!l) return;
    $('rigName').textContent=l.name;
    $('rigParent').innerHTML='<option value="">— Không nối —</option>'+s.layers.filter(x=>x.id!==l.id).map(x=>`<option value="${x.id}">${api.escapeHtml(x.name)}</option>`).join('');
    $('rigParent').value=l.parentId||'';
    $('rigAngle').value=l.boneRot||0; $('rigAngleText').textContent=Math.round(l.boneRot||0)+'°';
  }
  function setOpen(v) { open=v; placing=false; $('rigPanel').classList.toggle('hidden',!v); $('rigToggle').classList.toggle('active',v); $('rigPlace').classList.remove('active'); api.renderAll(); }
  // Trả về true nếu cú chạm đã được dùng để đặt khớp
  function pointer(p) {
    if(!placing) return false;
    const l=api.selected(); placing=false; $('rigPlace').classList.remove('active');
    if(l) { setJoint(l,p); api.draw(); api.autosave(); api.toast('Đã đặt khớp xoay'); }
    return true;
  }

  function init(a) {
    api=a;
    document.querySelector('.center-area').insertAdjacentHTML('beforeend','<button class="small-btn rig-toggle" id="rigToggle" type="button">🦴 Xương</button>');
    document.querySelector('.app-shell').insertAdjacentHTML('beforeend',`
<div class="rig-panel hidden" id="rigPanel">
 <div class="rig-row"><b>🦴 GẮN XƯƠNG</b><button class="small-btn" id="rigClose">✕</button></div>
 <p id="rigEmpty" class="muted">Chạm vào một bộ phận trên sân khấu để bắt đầu.</p>
 <div id="rigBody">
  <div class="rig-row"><span>Đang chọn: <b id="rigName"></b></span></div>
  <label class="rig-row">Nối vào (cha)<select id="rigParent"></select></label>
  <div class="rig-row"><button class="small-btn" id="rigPlace">⊙ Đặt khớp</button><button class="small-btn" id="rigKey">◆ Keyframe</button></div>
  <label class="rig-row">Góc khớp<input type="range" id="rigAngle" min="-180" max="180" step="1"><span id="rigAngleText"></span></label>
 </div>
 <label class="rig-row">Thời gian<input type="range" id="rigTime" min="0" step="0.1"><span id="rigTimeText"></span></label>
 <div class="rig-row"><button class="small-btn" id="rigPlay">▶ / Ⅱ Xem thử</button></div>
</div>`);
    $('rigToggle').onclick=()=>setOpen(!open);
    $('rigClose').onclick=()=>setOpen(false);
    $('rigPlace').onclick=()=>{ placing=!placing; $('rigPlace').classList.toggle('active',placing); if(placing) api.toast('Chạm vào vai, khuỷu, hông... trên sân khấu'); };
    $('rigParent').onchange=e=>{ const l=api.selected(); if(!l) return; attach(l,e.target.value); api.renderAll(); api.autosave(); };
    $('rigAngle').oninput=e=>{ const l=api.selected(); if(!l) return; l.boneRot=+e.target.value; $('rigAngleText').textContent=l.boneRot+'°'; api.draw(); };
    $('rigKey').onclick=api.addKey;
    $('rigTime').oninput=e=>{ api.seek(+e.target.value); $('rigTimeText').textContent=(+e.target.value).toFixed(1)+'s'; sync(); };
    $('rigPlay').onclick=()=>{ api.play(); api.draw(); sync(); };
  }
  return {init,world,hit,rigged,localDelta,attach,detach,setJoint,removeChildren,remap,drawSelection,drawBones,sync,pointer,close:()=>open&&setOpen(false)};
})();

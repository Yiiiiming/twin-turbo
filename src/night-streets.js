// Shopfronts and return walls. All mouldings and glazing live inside each
// plot's existing setback. The structural solids remain the collision source.
import {frame,details} from './london-west-end.js';

export function pane(f,x,y,z,w,h,tone,glow=0) {
  f.quad([x-w/2,y-h/2,z],[x-w/2,y+h/2,z],[x+w/2,y+h/2,z],[x+w/2,y-h/2,z],tone,glow);
}

function canopy(f,width,y,z,cloth,n,reach) {
  for(let i=0;i<n;i++){
    const l=width*(i/n-.5),r=l+width/n,color=i%2?cloth:'#ffe3b3';
    f.quad([l,y,z],[r,y,z],[r,y-3,z-reach],[l,y-3,z-reach],color,.17);
    pane(f,(l+r)/2,y-4,z-reach,r-l,2,color,.24);
  }
}

const gold='#ffd184',brass='#c99556',ink='#1a2b41',ivory='#f5dcc0';
function terrace(f,w,d,h,k){
  const shop=['#124741','#75303b','#20354e','#6d3a27','#37305c'][k],z=-d/2;
  const bays=Math.max(3,Math.round(w/20)),pitch=.86*w/bays;
  pane(f,0,14,z-.5,w*.95,27,shop);
  pane(f,0,28,z-.9,w*.98,6,ink);
  for(const y of [25,31,h-4])pane(f,0,y,z-(y===h-4?3.3:1.3),w,.96,brass,.45);
  for(let i=0;i<bays;i++){
    const x=(i-(bays-1)/2)*pitch;
    const door=i===bays-1;
    pane(f,x,14,z-1,pitch-1,20,brass);
    pane(f,x,14,z-1.4,pitch-2,19,door?shop:gold,door?0:.55);
    pane(f,x,18,z-1.8,pitch-2,.9,ink);
    pane(f,x,14,z-1.9,.9,20,ink);
    if(door) pane(f,x+2,13,z-2.2,.8,2.5,gold,.8);
    else pane(f,x,7,z-2.1,pitch-2,5,shop);
    for(let j=0;44+j*23<h-8;j++){
      const y=44+j*23,lit=(j*11+i*7+k)%5<2;
      pane(f,x,y,z-.55,12,17,ivory);
      pane(f,x,y,z-1,9.7,15,lit?gold:ink,lit?.57:0);
      pane(f,x,y+1,z-1.4,10,.9,ivory);
      pane(f,x,y,z-1.6,.9,15,ivory);
      f.quad([x-7,y-8,z],[x+7,y-8,z],[x+7,y-8,z-4],[x-7,y-8,z-4],ivory);
      pane(f,x,y-9,z-4,14,2,ivory);
    }
  }
  canopy(f,pitch*(bays-1),25,z-2,shop,bays*2+1,8);
  for(let x=-w*.4;x<w*.44;x+=6)pane(f,x,28,z-1.7,1.6,1.6,gold,.94);
  // Cast iron balcony at the piano nobile, slate standing seams above.
  for(const y of [34,39])pane(f,0,y,z-4.6,w*.89,1,ink);
  for(let x=-w*.44;x<w*.45;x+=4)pane(f,x,36.5,z-4.7,.65,5,ink);
  for(let x=-w/2+8;x<w/2;x+=11)for(const q of [-1,1])
    f.quad([x-.35,h+.4,q*(d/2+2)],[x+.35,h+.4,q*(d/2+2)],[x+.35,h+17.4,0],[x-.35,h+17.4,0],'#4b5b60');
}

function boulevard(f,w,d,h,k){
  const bays=Math.max(3,Math.floor(w/13)),z=-d/2;
  for(let i=0;i<bays;i++){
    const x=w*(i/(bays-1)-.5)*.8;
    pane(f,x,7,z-2.6,7,9,k%2?gold:'#ffaf88',.65);
    pane(f,x,7,z-3.1,.65,10,ink);
    for(let y=21,j=0;y+5<h-3;y+=11.5,j++){
      if((j*5+i+k)%7<3)pane(f,x,y,z-1.97,4.2,7.2,ivory,.55);
      pane(f,x,y+1.2,z-2.25,5,.6,brass);
    }
  }
  for(const y of [19,19+11.5*Math.floor((h-29.01)/11.5)]){
    pane(f,0,y+1,z-5.2,.92*w,.74,ink);
    for(let x=-w*.44;x<w*.45;x+=3.5)pane(f,x,y-1,z-5.3,.62,4.7,ink);
  }
  if(k%3!==0)canopy(f,w*.88,16,z-3,k%2?'#993142':'#225849',13,9);
  else pane(f,0,10,z-9.2,w*.84,1.7,gold,.6);
}

export function addShopfront(mesh,item){
  const {kind,width:w,depth:d,variant:k}=item;
  const london=kind==='terrace',paris=kind==='haussmann',lane=kind==='shikumen',austin=kind==='music-street';
  const h=lane?Math.min(item.height,78):item.height,angle=item.angle+(item.side<0?Math.PI:0);
  const f=frame(mesh,{...item,angle}),z=-d/2;
  details(mesh,()=>{
    if(london)terrace(f,w,d,h,k);
    else if(paris)boulevard(f,w,d,h,k);
    else if(lane){
      for(const x of [-w*.31,0,w*.31])for(const y of [h*.52,h*.82]){
        for(const dx of [-2.1,2.1])pane(f,x+dx,y,z-2.56,3.1,11,gold,.52);
        pane(f,x,y+1.2,z-3,10,.85,ink);
      }
      for(const x of [-15,15]){
        f.cone(x,18,z-4,2.7,6,'#db4e30',10,2.7);
        pane(f,x,20,z-6.8,4,3,gold,.91);
      }
      for(let i=-2;i<=2;i++)pane(f,2.6*i,14,z-2.6,1.2,18,brass,.45);
      for(const y of [30,34,h+2.5])pane(f,0,y,z-4.4,y===30?30:y===34?20:w,1.1,gold,.67);
    }else{
      const cols=Math.max(3,Math.floor(w/19)),paint=austin?k%2?'#ffad45':'#5ff9f1':'#f9dca4';
      for(let i=0;i<cols;i++)for(let j=0;j<Math.floor((h-17)/23);j++){
        const x=w*(i/(cols-1)-.5)*.76,y=17+23*j;
        if((i+j*2+k)%5<3)for(const dx of [-2.15,2.15])pane(f,x+dx,y,z-2.98,3.25,12.5,gold,.53);
      }
      if(austin){
        for(const y of [h*.72-4,h*.72+4])pane(f,0,y,z-4.7,w*.79,1,paint,.97);
        for(let i=-5;i<=5;i++)pane(f,w*.08*i,23-Math.cos(i*.62)*2,z-6,1.7,1.7,gold,.98);
        pane(f,0,h+1,z-3.9,w,1.3,paint,.74);
      }else{
        canopy(f,w*.76,29,z-4,k%2?'#249599':'#d96563',11,9);
        for(let i=-7;i<=7;i++)pane(f,w*.05*i,37,z-9,.74,11,ivory);
        pane(f,0,42,z-9,w*.72,1.2,paint,.53);
      }
    }
    // Overlooks and bends also reveal the back of the street. Alternate
    // occupied bays along two recessed gallery strips behind the parapet.
    if(!lane){
      for(const y of [h*.32,h*.68]){
        pane(f,0,y,d/2+.58,w*.83,11,ink);
        for(let i=-1;i<=1;i++)pane(f,w*.28*i,y,d/2+1.12,.16*w,8,(k+i+3)%3?ink:gold,(k+i+3)%3?.04:.44);
        if(kind!=='rio-house')pane(f,0,y-6,d/2+1.72,w*.88,1.5,ivory,.28);
      }
    }
    // The driver sees the flank of each block before reaching the façade.
    for(const q of [-1,1]){
      const g=frame(mesh,{...item,angle:angle+q*Math.PI/2}),u=-w/2;
      const bays=Math.max(2,Math.floor(d/17));
      for(let i=0;i<bays;i++)for(let j=0,y=18;y<h-9;j++,y+=paris?14:21){
        const x=d*.79*((i+.5)/bays-.5),lit=(i*2+j+k+q+5)%5<2;
        pane(g,x,y,u-.48,10,paris?11:15,paris?ivory:brass);
        pane(g,x,y,u-.91,8,paris?9:13,lit?gold:ink,lit?.48:.03);
        pane(g,x,y+1,u-1.25,9,.9,ink);
      }
      pane(g,0,h-5,u-3.4,d+4,1.25,ivory,.3);
    }
  });
}

export function palmCrown(mesh,{x,z}){
  const f=frame(mesh,{x,z,angle:x*.2});
  for(let k=0;k<11;k++){
    const a=k*2.39996,c=Math.cos(a),s=Math.sin(a);
    const p=(t,q)=>{
      const r=(k%2?33:23)*t,offset=q*4.6*Math.sin(Math.PI*t);
      return [r*c-s*offset,65+44*t-(k%2?57:38)*t*t-Math.abs(offset)*.64,r*s+c*offset];
    };
    for(let i=0;i<4;i++)for(const q of [-1,1]){
      const a=i/4,b=(i+1)/4,tone=(q>0?['#247f6c','#469767']:['#176155','#387861'])[k%2];
      if(!i)f.tri(p(a,0),p(b,q),p(b,0),tone);
      else if(i===3)f.tri(p(a,0),p(a,q),p(b,0),tone);
      else f.quad(p(a,0),p(a,q),p(b,q),p(b,0),tone);
    }
  }
}

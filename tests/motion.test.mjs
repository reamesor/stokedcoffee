import test from 'node:test';
import assert from 'node:assert/strict';
import {trackLidEyes} from '../lib/lid-motion.ts';
import {mountMerchTeaser} from '../lib/merch-teaser.js';

class Target {
  listeners=new Map();
  addEventListener(name,fn){if(!this.listeners.has(name))this.listeners.set(name,new Set());this.listeners.get(name).add(fn);}
  removeEventListener(name,fn){this.listeners.get(name)?.delete(fn);}
  emit(name,event={}){for(const fn of this.listeners.get(name)??[])fn(event);}
  get listenerCount(){return [...this.listeners.values()].reduce((n,set)=>n+set.size,0);}
}
function environment(){
  const metrics={layoutReads:0,gradients:0,noiseBuffers:0,draws:0};
  const media=new Map();
  const queue=new Map();let next=0;
  const contexts=[];
  function canvas(){
    const c={width:0,height:0,style:{}};
    const context={filter:'',createRadialGradient(){metrics.gradients++;return{addColorStop(){}}},createImageData(w,h){metrics.noiseBuffers++;return{data:new Uint8ClampedArray(w*h*4)}},fillRect(){metrics.draws++},putImageData(){},setTransform(){},beginPath(){},ellipse(){},fill(){},save(){},restore(){},stroke(){},drawImage(){}};
    c.getContext=()=>context;contexts.push(context);return c;
  }
  const win=new Target();win.devicePixelRatio=2;
  win.matchMedia=query=>{if(!media.has(query)){const m=new Target();m.matches=query.includes('no-preference');media.set(query,m);}return media.get(query);};
  const doc=new Target();doc.hidden=false;doc.createElement=()=>canvas();
  const observers=[];
  class Observer {constructor(callback){this.callback=callback;observers.push(this);}observe(){}disconnect(){this.disconnected=true;}trigger(value){this.callback([{isIntersecting:value}]);}}
  const globals={window:win,document:doc,ResizeObserver:Observer,IntersectionObserver:Observer,requestAnimationFrame:fn=>{queue.set(++next,fn);return next},cancelAnimationFrame:id=>queue.delete(id)};
  const saved=new Map(Object.keys(globals).map(k=>[k,Object.getOwnPropertyDescriptor(globalThis,k)]));
  for(const[k,v]of Object.entries(globals))Object.defineProperty(globalThis,k,{value:v,writable:true,configurable:true});
  return {metrics,win,doc,media,queue,observers,canvas,step(time){const entries=[...queue.values()];queue.clear();entries.forEach(fn=>fn(time));},restore(){for(const[k,d]of saved){if(d)Object.defineProperty(globalThis,k,d);else delete globalThis[k];}}};
}

test('Lid batches rapid input into one frame and only remeasures after layout changes',()=>{
  const e=environment();
  try{
    const style={removeProperty(name){delete this[name];}};
    const node={querySelector:()=>({style}),getBoundingClientRect(){e.metrics.layoutReads++;return{left:0,top:0,width:100,height:100}}};
    const stop=trackLidEyes(node);
    for(let i=0;i<1000;i++)e.win.emit('pointermove',{pointerType:'mouse',clientX:i,clientY:50});
    assert.equal(e.queue.size,1);assert.equal(e.metrics.layoutReads,0);
    e.step(16.7);assert.equal(style.transform,'translate(5px, 0px)');assert.equal(e.metrics.layoutReads,1);
    e.win.emit('pointermove',{pointerType:'mouse',clientX:50,clientY:120});e.step(33.4);
    assert.equal(style.transform,'translate(0px, 1px)');assert.equal(e.metrics.layoutReads,1);
    e.win.emit('scroll');e.step(50.1);assert.equal(e.metrics.layoutReads,2);
    stop();assert.equal(e.queue.size,0);assert.equal(e.win.listenerCount,0);assert.ok(e.observers.every(o=>o.disconnected));
  }finally{e.restore();}
});

test('Lid stops for off-screen, hidden, reduced-motion, and touch states',()=>{
  const e=environment();
  try{
    const style={removeProperty(name){delete this[name];}};
    const stop=trackLidEyes({querySelector:()=>({style}),getBoundingClientRect:()=>({left:0,top:0,width:100,height:100})});
    e.win.emit('pointermove',{pointerType:'touch',clientX:20,clientY:20});assert.equal(e.queue.size,0);
    e.win.emit('pointermove',{pointerType:'mouse',clientX:90,clientY:90});assert.equal(e.queue.size,1);
    e.observers[1].trigger(false);assert.equal(e.queue.size,0);
    e.observers[1].trigger(true);assert.equal(e.queue.size,1);
    e.doc.hidden=true;e.doc.emit('visibilitychange');assert.equal(e.queue.size,0);
    e.doc.hidden=false;e.doc.emit('visibilitychange');assert.equal(e.queue.size,1);
    const media=[...e.media.values()][0];media.matches=false;media.emit('change');assert.equal(e.queue.size,0);
    stop();assert.equal(e.doc.listenerCount,0);
  }finally{e.restore();}
});

test('Merch caches graphics, caps canvas pixels, and suspends all frame work when hidden or paused',()=>{
  const e=environment();
  try{
    const scene=e.canvas(),grain=e.canvas(),root=new Target();root.dataset={paused:'false'};
    root.querySelector=s=>s==='.merch-teaser-scene'?scene:grain;
    root.getBoundingClientRect=()=>({width:1120,height:420});
    const stop=mountMerchTeaser(root);
    assert.equal(e.metrics.gradients,3);assert.equal(e.metrics.noiseBuffers,4);
    assert.ok(scene.width*scene.height<903000);assert.equal(e.queue.size,0);
    e.observers[1].trigger(true);assert.equal(e.queue.size,1);
    for(let time=8.33;time<1000;time+=8.33)e.step(time);
    assert.equal(e.metrics.gradients,3);assert.equal(e.metrics.noiseBuffers,4);
    const draws=e.metrics.draws;
    e.observers[1].trigger(false);assert.equal(e.queue.size,0);e.step(1100);assert.equal(e.metrics.draws,draws);
    e.observers[1].trigger(true);root.emit('stoked:motion',{detail:true});assert.equal(e.queue.size,0);
    e.doc.hidden=true;root.emit('stoked:motion',{detail:false});assert.equal(e.queue.size,0);
    e.doc.hidden=false;e.doc.emit('visibilitychange');assert.equal(e.queue.size,1);
    const reduced=e.media.get('(prefers-reduced-motion: reduce)');reduced.matches=true;reduced.emit('change');assert.equal(e.queue.size,0);
    stop();stop();assert.ok(e.observers.every(o=>o.disconnected));assert.equal(root.listenerCount,0);assert.equal(e.doc.listenerCount,0);
  }finally{e.restore();}
});

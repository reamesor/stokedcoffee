"use client";

import { trackLidEyes } from "@/lib/lid-motion";
import logoRegions from "@/lib/brand-letter-regions.json";
import { useEffect, useId, useRef, useState, type CSSProperties } from "react";

// Source: 2026-09-12, supplied stoked_coffee_logo.pdf, page 6 (Color Logo 2).
// The original raster stays intact. Pixel-derived clips isolate each letter's hover.
export function BrandLogo({className=""}:{className?:string}) {
  const source = className.includes("brand-hero") ? "/images/brand/orange-logo.webp" : "/images/brand/orange-logo-small.webp";
  const instance = useId().replace(/:/g, "");
  const inkId = `${instance}-ink`;
  const orangeId = `${instance}-orange`;
  return <span className={"brand-logo "+className} aria-hidden="true">
    <svg className="brand-artwork" viewBox={logoRegions.viewBox} xmlns="http://www.w3.org/2000/svg">
      <defs>
        <filter id={orangeId} x="0" y="0" width="100%" height="100%" colorInterpolationFilters="sRGB">
          {/* Match the site's orange while retaining the original grain, neutral
              outlines, cream shine, and alpha. Keep hover's source untouched. */}
          <feColorMatrix in="SourceGraphic" type="matrix" values="1.03 0 0 0 0  1.03 0 0 0 0  1.03 0 0 0 0  0 0 0 0 1" result="grain" />
          <feFlood floodColor="var(--orange)" result="orange" />
          <feBlend in="orange" in2="grain" mode="multiply" result="textured-orange" />
          <feColorMatrix in="SourceGraphic" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  6 -6 0 0 -0.18" result="orange-mask" />
          <feComposite in="textured-orange" in2="orange-mask" operator="in" result="recolored" />
          <feComposite in="recolored" in2="SourceGraphic" operator="atop" />
        </filter>
        <filter id={inkId} x="0" y="0" width="100%" height="100%" colorInterpolationFilters="sRGB">
          {/* Original ink and shine are neutral; orange grain has a strong R-G
              difference. Isolate those neutral details after raster scaling so
              thin creases stay cream without whitening the orange texture. */}
          <feColorMatrix type="matrix" values="-6 6 0 0 1  -6 6 0 0 1  -6 6 0 0 1  0 0 0 1 0" />
          <feComponentTransfer>
            <feFuncR type="table" tableValues="0.067 0.949" />
            <feFuncG type="table" tableValues="0.067 0.933" />
            <feFuncB type="table" tableValues="0.067 0.89" />
          </feComponentTransfer>
        </filter>
        {logoRegions.letters.map(region => <clipPath id={`${instance}-${region.id}`} key={region.id}>
          <path d={region.path} clipRule="evenodd" />
        </clipPath>)}
      </defs>
      <image href={source} width="1000" height="452.165635" filter={`url(#${orangeId})`} />
      {logoRegions.letters.map((region, index) => <g className="logo-region" data-letter={region.id} key={region.id} style={{"--letter-delay": `${index * 28}ms`} as CSSProperties}>
        <g className="logo-highlight" clipPath={`url(#${instance}-${region.id})`}>
          <image href={source} width="1000" height="452.165635" filter={`url(#${inkId})`} />
          <path d={region.path} fill="none" stroke="#f2eee3" strokeWidth="2" strokeLinejoin="round" />
        </g>
        <path className="logo-hit" d={region.path} fillRule="evenodd" fill="transparent" />
      </g>)}
    </svg>
  </span>;
}

export function PlayfulLogo() {
  const [boop,setBoop]=useState(false);
  const timer=useRef<ReturnType<typeof setTimeout>|null>(null);
  const frame=useRef<number|null>(null);
  useEffect(()=>()=>{if(timer.current)clearTimeout(timer.current);if(frame.current)cancelAnimationFrame(frame.current)},[]);
  return <button className={"hero-logo-button "+(boop?"logo-boop":"")} aria-label="Give the Stoked Coffee logo a little shake" onClick={()=>{
    setBoop(false);
    if(frame.current)cancelAnimationFrame(frame.current);
    frame.current=requestAnimationFrame(()=>{setBoop(true);frame.current=null});
    if(timer.current)clearTimeout(timer.current);
    timer.current=setTimeout(()=>setBoop(false),1100);
  }}><BrandLogo className="brand-hero"/></button>;
}

export function Lid({className="",interactive=true,paused=false}:{className?:string;interactive?:boolean;paused?:boolean}) {
  const root=useRef<HTMLButtonElement>(null);
  const [hello,setHello]=useState(0);
  const [hopping,setHopping]=useState(false);
  const timer=useRef<ReturnType<typeof setTimeout>|null>(null);
  useEffect(()=>{if(paused || !root.current)return;return trackLidEyes(root.current);},[paused]);
  useEffect(()=>()=>{if(timer.current)clearTimeout(timer.current)},[]);
  const messages=["","hey, you.","coffee soon?","stay stoked."];
  return <button ref={root} className={"lid-character "+className+(hopping?" lid-hop":"")} aria-label="Say hello to Lid, the Stoked Coffee mascot" onClick={()=>{if(!interactive)return;setHello(n=>n%3+1);setHopping(false);requestAnimationFrame(()=>setHopping(true));if(timer.current)clearTimeout(timer.current);timer.current=setTimeout(()=>setHopping(false),700)}}>
    <span className="lid-speech" aria-live="polite">{messages[hello]}</span>
    <svg viewBox="0 0 220 210" fill="none" aria-hidden="true"><path d="M46 96 A64 60 0 0 1 174 96 Z" fill="#111111"/><path d="M32 96 C32 116, 78 130, 110 130 C142 130, 188 116, 188 96 Z" fill="#111111"/><g className="lid-eyes"><ellipse cx="88" cy="74" rx="17" ry="19" fill="#FFFFFF"/><ellipse cx="132" cy="74" rx="17" ry="19" fill="#FFFFFF"/><g className="lid-pupils"><circle cx="92" cy="78" r="7" fill="#111111"/><circle cx="128" cy="78" r="7" fill="#111111"/></g></g><path d="M86 132 v44" stroke="#111111" strokeWidth="9" strokeLinecap="round"/><path d="M134 132 v44" stroke="#111111" strokeWidth="9" strokeLinecap="round"/><path d="M70 178 h26 a9 9 0 0 1 0 18 h-26 a9 9 0 0 1 0 -18 z" fill="#111111"/><path d="M124 178 h26 a9 9 0 0 1 0 18 h-26 a9 9 0 0 1 0 -18 z" fill="#111111"/><path d="M40 106 c-16 10 -20 26 -12 38" stroke="#111111" strokeWidth="9" fill="none" strokeLinecap="round"/><path d="M180 106 c16 10 20 26 12 38" stroke="#111111" strokeWidth="9" fill="none" strokeLinecap="round"/></svg>
  </button>;
}

export function MerchTeaser({paused}:{paused:boolean}){
  const root=useRef<HTMLDivElement>(null);
  useEffect(()=>{
    let cancelled=false;
    let cleanup:undefined|(()=>void);
    void import("@/lib/merch-teaser.js").then(module=>{
      if(!cancelled && root.current) cleanup=module.mountMerchTeaser(root.current);
    }).catch(error=>{console.error("Unable to load the merch animation",error);});
    return()=>{cancelled=true;cleanup?.();};
  },[]);
  useEffect(()=>{root.current?.dispatchEvent(new CustomEvent("stoked:motion",{detail:paused}));},[paused]);
  return <div ref={root} className="merch-teaser" data-merch-teaser data-paused={paused?"true":"false"} aria-hidden="true"><canvas className="merch-teaser-scene"/><canvas className="merch-teaser-grain"/><div className="merch-teaser-vignette"/><p className="merch-teaser-cap">STOKED COFFEE · MERCH IS BREWING</p></div>;
}

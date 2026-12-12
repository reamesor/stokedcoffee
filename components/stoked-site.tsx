"use client";

import { BrandLogo, PlayfulLogo, Lid, MerchTeaser } from "@/components/stoked-brand";
import { DrinkPreview } from "@/components/drink-preview";
import { useEffect, useState, type FormEvent } from "react";
import { ArrowUpRight, ArrowDown, ArrowRight, Sparkles, Shuffle, MapPin, CalendarDays, Coffee, LockKeyhole, Plus, Pause, Play, Menu, Copy, Check, X } from "lucide-react";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogTitle, DialogDescription, DialogClose } from "@/components/ui/dialog";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { fetchLive, type Live, peso, dayLabel, timeLabel, countdown } from "@/lib/live";

const instagram = "https://instagram.com/stokedcoffee_";
const drinks = [
  { id: "espresso", name: "Espresso", note: "SMALL CUP. BIG ENERGY.", text: "For the straight-up coffee person. A short, bold pour that gets right to the point.", mood: "Short & strong", number: "01", category: "everyday" },
  { id: "americano", name: "Americano", note: "TAKE THE LONG WAY.", text: "An easy-going classic with coffee at its heart. Made for sipping while the day does its thing.", mood: "Long & bold", number: "02", category: "everyday" },
  { id: "latte", name: "Stoked Latte", note: "YOUR SOFT LANDING.", text: "Smooth, familiar, and always a good idea. The one you come back to, wherever we turn up.", mood: "Smooth & mellow", number: "03", category: "everyday" },
  { id: "cappuccino", name: "Cappuccino", note: "A LITTLE LIFT.", text: "That classic coffee-and-foam kind of comfort. A good excuse to take a moment for yourself.", mood: "Light & foamy", number: "04", category: "everyday" },
  { id: "cortado", name: "Cortado", note: "MEET IN THE MIDDLE.", text: "A little milk, plenty of coffee character. Small enough to slow down and enjoy every sip.", mood: "Balanced & compact", number: "05", category: "everyday" },
  { id: "midnight", name: "Midnight Campfire", note: "PREVIEW / REVEAL STILL TO COME.", text: "A first look at the Midnight Campfire Latte. The signature line-up is still under wraps; availability and the full reveal follow the pop-up.", mood: "Signature preview", number: "06", category: "signature" }
];
const rituals = [
  { key: "bloom", name: "Bloom", timing: "TWO DAYS BEFORE", line: "First, a date.", text: "Clear a little space in your day. The pop-up date drops two days ahead.", icon: CalendarDays },
  { key: "steep", name: "Steep", timing: "THE MORNING OF", line: "Then, a place.", text: "The exact spot lands on the morning itself. A small detour, a very good reward.", icon: MapPin },
  { key: "pour", name: "Pour", timing: "UNTIL WE RUN DRY", line: "Now, your coffee.", text: "We set up and pour until the beans run out. Come find us while the coffee is flowing.", icon: Coffee }
];
const faqs = [
  ["Where can I find you?", "We're a roaming coffee pop-up, born in Bulacan. Check the Next page for the latest drop. We share the date two days ahead and the exact location on the morning itself."],
  ["How long does a pop-up last?", "We pour until the beans run out. Each pop-up is a little different, so follow @stokedcoffee_ for the latest details."],
  ["What's on the menu?", "Classics and specials, with live prices on the menu page. A limited drop keeps things interesting. Ask at the pop-up about availability and ingredients."],
  ["How can I pay?", "Cash, BPI or GCash."],
  ["Can I invite Stoked to my event?", "Yes — cafés, events, and brands are welcome. Use Host us to send us the details, and we'll write back. You can also message @stokedcoffee_ on Instagram."],
  ["Can I buy merch?", "Not just yet. Something to hold onto between pop-ups is coming. Follow our Instagram for the first look."]
];

type DrinkView = { id: string; name: string; note: string; text: string; mood: string; number: string; category: string; photo: string | null; soldOut?: boolean };
const isSignature = (cat: string) => /special|signature/i.test(cat);
const isAddOn = (cat: string) => /add-?on/i.test(cat);
function staticMatch(name: string) { const n = name.toLowerCase().replace(/^(caf[eé]|iced|hot)\s+/, "").trim(); return drinks.find(d => d.name.toLowerCase() === n); }
// The menu comes live from the Stoked admin; without it the site falls back to the original line-up.
function buildMenu(live: Live | null): DrinkView[] {
  if (!live || !live.menu.length) return drinks.map(d => ({ ...d, photo: d.id }));
  let e = 0, s = 0;
  const items: DrinkView[] = live.menu.filter(m => !isAddOn(m.cat)).map((m, i) => {
    const st = staticMatch(m.name), sig = isSignature(m.cat);
    return { id: "live-" + i, name: m.name, note: st?.note ?? (sig ? "ON THE BAR. WHILE IT LASTS." : "AN EVERYDAY FAVOURITE."), text: m.desc || st?.text || "Ask us about this one at the pop-up.",
      mood: m.soldOut ? "Sold out" : peso(m.price), number: String(sig ? ++s : ++e).padStart(2, "0"), category: sig ? "signature" : "everyday", photo: st ? st.id : null, soldOut: m.soldOut };
  });
  const midnight = drinks.find(d => d.id === "midnight")!;
  return [...items, { ...midnight, photo: "midnight", number: String(s + 1).padStart(2, "0") }];
}

type Modal = "story" | "host" | "merch" | "privacy" | "mobile" | null;
type Context = { registerTool: (tool: { name: string; title: string; description: string; inputSchema: object; annotations: { readOnlyHint: boolean }; execute: (input: unknown) => unknown }, options: {signal: AbortSignal}) => void | Promise<void> };

export type PageView = "home" | "story" | "menu" | "next" | "faq" | "host" | "merch" | "privacy";
const navigation = [{path:"story",label:"Story"},{path:"menu",label:"Menu"},{path:"next",label:"Next"},{path:"faq",label:"FAQ"},{path:"host",label:"Host us"},{path:"merch",label:"Merch"}];

export default function StokedSite({view="home"}:{view?:PageView}) {
  const [category, setCategory] = useState("everyday");
  const [drinkId, setDrinkId] = useState("latte");
  const [ritual, setRitual] = useState("bloom");
  const [modal, setModal] = useState<Modal>(null);
  const [paused, setPaused] = useState(false);
  const [email, setEmail] = useState("");
  const [savedEmail, setSavedEmail] = useState("");
  const [listMessage, setListMessage] = useState("");
  const [eventType, setEventType] = useState("Event");
  const [enquiry, setEnquiry] = useState("");
  const [copied, setCopied] = useState(false);
  const [copyError, setCopyError] = useState(false);
  const [today, setToday] = useState("");
  const [live, setLive] = useState<Live | null>(null);
  const [skew, setSkew] = useState(0);
  const [tick, setTick] = useState(0);
  const [hostSent, setHostSent] = useState(false);
  const menuDrinks = buildMenu(live);
  const everyday = menuDrinks.filter(d => d.category === "everyday"), signatures = menuDrinks.filter(d => d.category === "signature");
  const addOns = (live?.menu ?? []).filter(m => isAddOn(m.cat));
  const selected = menuDrinks.find(d => d.id === drinkId) ?? everyday[0] ?? menuDrinks[0];
  const drop = live?.drop ?? { phase: "soon" as const };
  const nowMs = (tick || Date.now()) + skew;
  const until = (at?: number) => countdown((at ?? 0) - nowMs);
  const when = drop.date ? `${dayLabel(drop.date)}, ${timeLabel(drop.start)} to ${timeLabel(drop.end)}` : "To be announced";
  const shortDate = drop.date ? new Date(drop.date + "T12:00:00+08:00").toLocaleDateString("en-PH", { timeZone: "Asia/Manila", weekday: "short", month: "short", day: "numeric" }).toUpperCase() : "TBA";
  const spot = drop.location || drop.area || "";
  const nextInfo = ({
    soon: { stamp: "COMING SOON", date: "To be announced", place: "Revealed the morning of", line: "You'll find out where when we do.", beans: "Not pouring yet.", status: ["DATE — TBA", "LOCATION — TBA"] },
    brewing: { stamp: "SOMETHING'S BREWING", date: "Drops in " + until(drop.teaseAt), place: "Revealed the morning of", line: "The date drops two days ahead.", beans: "Not pouring yet.", status: ["DATE — SOON", "LOCATION — TBA"] },
    teased: { stamp: "DATE IS OUT", date: when, place: (drop.area ? "Somewhere in " + drop.area + ". " : "") + "Pin drops in " + until(drop.revealAt), line: "Save the date. The spot lands the morning of.", beans: "Not pouring yet.", status: ["DATE — " + shortDate, "LOCATION — TBA"] },
    revealed: { stamp: "THE SPOT IS OUT", date: when, place: spot, line: "Pouring starts in " + until(drop.startAt) + ".", beans: "Beans ready. Pour starts soon.", status: ["DATE — " + shortDate, "LOCATION — " + spot.toUpperCase()] },
    live: { stamp: "POURING NOW", date: when, place: spot, line: "Until " + timeLabel(drop.end) + " or till the beans run out.", beans: "Pouring now.", status: ["POURING — NOW", "LOCATION — " + spot.toUpperCase()] },
    vanished: { stamp: "ALREADY GONE", date: drop.date ? dayLabel(drop.date) : "Done for now", place: "Packed up and vanished", line: "Poured till dry. Catch the next one.", beans: "Poured till dry.", status: ["DATE — NEXT TBA", "LOCATION — GONE"] },
  } as const)[drop.phase] ?? null;
  const next = nextInfo ?? { stamp: "COMING SOON", date: "To be announced", place: "Revealed the morning of", line: "You'll find out where when we do.", beans: "Not pouring yet.", status: ["DATE — TBA", "LOCATION — TBA"] };
  const mapLink = (drop.phase === "revealed" || drop.phase === "live") && drop.map ? drop.map : "";

  useEffect(() => {
    let alive = true;
    const load = () => fetchLive().then(d => { if (alive && d) { setLive(d); setSkew(d.now - Date.now()); } });
    load();
    const refresh = setInterval(load, 60000), clock = view === "next" ? setInterval(() => setTick(Date.now()), 1000) : undefined;
    return () => { alive = false; clearInterval(refresh); if (clock) clearInterval(clock); };
  }, [view]);

  useEffect(() => {
    try { const saved = localStorage.getItem("stoked-redesign-email"); if (saved) { setEmail(saved); setSavedEmail(saved); } } catch {}
    try { setPaused(localStorage.getItem("stoked-motion-paused")==="true"); } catch {}
    const d = new Date(); setToday([d.getFullYear(), String(d.getMonth()+1).padStart(2,"0"), String(d.getDate()).padStart(2,"0")].join("-"));
    const context = (document as Document & { modelContext?: Context }).modelContext;
    if (view!=="menu" || !context?.registerTool) return;
    const lifecycle = new AbortController();
    const tools = [
      {name:"get_stoked_menu", title:"Read the Stoked menu", description:"Read the current Stoked Coffee menu and pop-up availability. No prices or announced dates are available.", inputSchema:{type:"object",properties:{},additionalProperties:false},annotations:{readOnlyHint:true},execute:()=>({drinks,nextPopUp:{date:null,location:null,status:"Coming soon"}})},
      {name:"select_stoked_drink", title:"Explore a drink", description:"Select a drink in the visible menu. This does not place an order.", inputSchema:{type:"object",properties:{drinkId:{type:"string",enum:drinks.map(d=>d.id)}},required:["drinkId"],additionalProperties:false},annotations:{readOnlyHint:false},execute:async(input:unknown)=>{
        if(!input || typeof input!=="object" || !("drinkId" in input) || Object.keys(input).some(k=>k!=="drinkId")) throw new Error("Provide one valid drinkId.");
        const drink=drinks.find(d=>d.id===(input as {drinkId:unknown}).drinkId);
        if(!drink) throw new Error("Unknown drinkId.");
        setCategory(drink.category);setDrinkId(drink.id);
        await new Promise<void>(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve())));
        document.getElementById("menu")?.scrollIntoView({behavior:"instant"});
        return {selectedDrink:drink.name,category:drink.category,orderPlaced:false};
      }}
    ];
    for (const tool of tools) { try { void Promise.resolve(context.registerTool(tool,{signal:lifecycle.signal})).catch(()=>{}); } catch {} }
    return ()=>lifecycle.abort();
  }, []);

  function toggleMotion() {setPaused(value=>{const next=!value;try{localStorage.setItem("stoked-motion-paused",String(next));}catch{}return next;});}
  function chooseCategory(value: string) {setCategory(value);setDrinkId((value==="signature"?signatures:everyday)[0]?.id ?? "midnight");}
  function surprise() {
    const options = menuDrinks.filter(d=>d.id!==selected.id);
    const next = options[Math.floor(Math.random()*options.length)];
    setCategory(next.category);setDrinkId(next.id);
  }
  async function saveEmail(e:FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setListMessage("Adding you to the list…");
    try {
      const r=await fetch("/api/signup",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({email:email.trim()})});
      const j=await r.json().catch(()=>({}));
      if(!r.ok) throw new Error(j.error||"Something went wrong. Try again.");
      try{localStorage.setItem("stoked-redesign-email",email.trim());}catch{}
      setSavedEmail(email.trim());setListMessage("You're on the list. Watch your inbox the morning of.");
    } catch(err) {setListMessage(err instanceof Error?err.message:"Something went wrong. Try again.");}
  }
  function clearEmail() {try{localStorage.removeItem("stoked-redesign-email");setSavedEmail("");setEmail("");setListMessage("Removed from this device. To leave the list, message @stokedcoffee_.");}catch{setListMessage("Your browser could not remove the saved email.");}}
  function prepareEnquiry(e:FormEvent<HTMLFormElement>) {
    e.preventDefault();const f=new FormData(e.currentTarget);
    const text=["Hey Stoked! I'd love to host a pop-up.","","Name: "+f.get("name"),"Email: "+f.get("email"),"Type: "+eventType,
      f.get("phone")?"Phone: "+f.get("phone"):null,f.get("date")?"Proposed date: "+f.get("date"):null,f.get("turnout")?"Expected turnout: "+f.get("turnout"):null,"","Let's make something good happen."].filter(x=>x!==null).join("\n");
    setEnquiry(text);setCopied(false);setCopyError(false);setHostSent(false);
    fetch("/api/host",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({name:f.get("name"),email:f.get("email"),phone:f.get("phone"),type:eventType,date:f.get("date"),turnout:f.get("turnout")})}).then(r=>setHostSent(r.ok)).catch(()=>{});
  }
  async function copyEnquiry() {try{await navigator.clipboard.writeText(enquiry);setCopied(true);setCopyError(false);}catch{setCopyError(true);}}
  function go(id:string) {setModal(null);requestAnimationFrame(()=>document.getElementById(id)?.scrollIntoView({behavior:"smooth"}));}

  const hasClosingScene = view === "home" || view === "menu" || view === "next";
  const footer = <footer data-snap-panel={hasClosingScene ? undefined : true} className="site-footer"><div className="footer-top"><a href="/" aria-label="Stoked Coffee home"><BrandLogo className="brand-footer"/></a><nav className="footer-nav" aria-label="Footer navigation">{navigation.map(item=><a key={item.path} href={"/"+item.path}>{item.label}</a>)}</nav><a href={instagram} className="footer-instagram" target="_blank" rel="noreferrer">@stokedcoffee_ <ArrowUpRight size={18}/></a></div><div className="footer-bottom"><span>STOKED COFFEE · A POP-UP</span></div></footer>;
  return <main id="top" className={"stoked-site route-"+view+(paused?" motion-paused":"")}>
    <a className="skip-link" href="#page-content">Skip to content</a>
    <header className="site-header">
      <div className="nav-brand"><a href="/" aria-label="Stoked Coffee home"><BrandLogo className="brand-nav"/></a></div>
      <nav aria-label="Main navigation">{navigation.map(item=><a key={item.path} href={"/"+item.path} aria-current={view===item.path?"page":undefined}>{item.label}</a>)}</nav>
      <button className="mobile-toggle icon-button" aria-label="Open navigation" onClick={()=>setModal("mobile")}><Menu/></button>
    </header>
    <div id="page-content">
    {view==="home"&&<>
      <div className="home-first-screen" data-snap-panel><section className="brand-stage">
        <div className="stage-topline"><span>A POP-UP. A FEELING. A VERY GOOD COFFEE.</span><span>BULACAN → WHEREVER NEXT</span></div>
        <div className="logo-playground"><h1 className="sr-only">Stoked Coffee. Good coffee. No fixed address.</h1><svg className="stage-mark" viewBox="0 0 100 100" aria-hidden="true"><path d="m50 3 9 22 20-12-4 24 23 6-21 13 13 21-24-4-7 24-12-21-23 12 5-25L6 63l21-14-13-21 25 4Z" fill="currentColor"/><path d="M43 34c-14 5-17 25-7 33 6 5 14 3 21-3 9-9 13-22 5-29-5-5-12-4-19-1Z" fill="var(--cream)"/><path d="M55 35c-17 9-5 19-18 31" fill="none" stroke="currentColor" strokeWidth="5" strokeLinecap="round"/></svg><PlayfulLogo/><span className="play-hint">GO ON. GIVE IT A NUDGE. <ArrowUpRight size={18}/></span><Lid paused={paused} className="hero-lid"/><div className="original-cup"><img src="/images/midnight-campfire.png" width="571" height="710" alt="Stoked Midnight Campfire Latte with its toasted topping" fetchPriority="high"/><span>MIDNIGHT<br/>CAMPFIRE.</span></div><span className="stage-sticker">NO FIXED<br/>ADDRESS.<span>JUST GOOD COFFEE.</span></span></div>
        <div className="stage-bottom"><p><span className="stage-copy-wide">We show up. We pour.<br/>You make it a good day.</span><span className="stage-copy-compact">We show up.<br/>We pour.</span></p><a className="button" href="/menu">Find your next favourite <ArrowUpRight size={20}/></a><a className="text-link" href="/next">Catch the next one <ArrowUpRight size={18}/></a></div>
      </section>
      <div className="marquee"><div style={{animationPlayState:paused?"paused":"running"}} aria-hidden="true">{Array.from({length:4},(_,i)=><span key={i}>STEAM RISING <span><svg className="marquee-star" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 1v22M1 12h22M4 4l16 16M4 20 20 4" fill="none" stroke="currentColor" strokeWidth="4"/></svg></span> SUN OUT <span><svg className="marquee-star" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 1v22M1 12h22M4 4l16 16M4 20 20 4" fill="none" stroke="currentColor" strokeWidth="4"/></svg></span> STOKED IN <span><svg className="marquee-star" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 1v22M1 12h22M4 4l16 16M4 20 20 4" fill="none" stroke="currentColor" strokeWidth="4"/></svg></span></span>)}</div><span className="sr-only">Steam rising. Sun out. Stoked in.</span><button className="marquee-pause" aria-label={paused?"Play moving text":"Pause moving text"} onClick={toggleMotion}>{paused?<Play size={14}/>:<Pause size={14}/>}</button></div>
      </div><section data-snap-panel className="home-doors section-pad"><div className="home-door-title"><span className="eyebrow">NOT A PLACE YOU RETURN TO.</span><h2>A pop-up<br/>you find.</h2><p>Coffee, art, and a little moving around.<br/>Find your way into our world.</p></div><div className="door-links"><a href="/story"><span className="door-number">01</span><span>The story<small>TWO PEOPLE. ONE THING THAT KEEPS MOVING.</small></span><ArrowUpRight/></a><a href="/menu"><span className="door-number">02</span><span>The good stuff<small>YOUR USUAL. SOMETHING UNEXPECTED.</small></span><ArrowUpRight/></a><a href="/next"><span className="door-number">03</span><span>The next stop<small>DATE FIRST. SPOT LATER.</small></span><ArrowUpRight/></a></div></section>

    </>}
    {view==="story"&&<section data-snap-panel className="story-page section-pad"><span className="eyebrow">THE STORY / BULACAN TO WHEREVER</span><div className="story-page-grid"><div><h1>Coffee, like life,<br/>isn't meant<br/>to stay.</h1><div className="route-stops"><span>01 / BULACAN</span><ArrowRight/><span>02 / EVERYWHERE</span><ArrowRight/><span>03 / NEXT</span></div></div><div className="story-copy"><p>Stoked started with <a href="https://www.instagram.com/_nowfuh/" target="_blank" rel="noreferrer">Nofah</a>, in Bulacan. The coffee landed. The shop didn't.</p><p><a href="https://www.instagram.com/lifewithmaerrr/" target="_blank" rel="noreferrer">Maerianne</a> came in later, and staying put stopped making sense. Two people. One thing that keeps moving.</p><p>Nofah pours wherever they set up. Maerianne works the other side — the posters, the story, the people who make the next stop possible. The look is <a href="https://www.instagram.com/yeemaffffff/" target="_blank" rel="noreferrer">Krit</a>'s. Lead artist. Also yeemaffffff.</p><p>The lid isn't anyone. It's the spirit. Not a place you return to. A pop-up you find.</p></div></div><div className="crew-grid"><a href="https://www.instagram.com/_nowfuh/" target="_blank" rel="noreferrer"><span>01 / THE POUR</span><h2>Nofah.</h2><p>Where the coffee began.</p><ArrowUpRight/></a><a href="https://www.instagram.com/lifewithmaerrr/" target="_blank" rel="noreferrer"><span>02 / THE OTHER SIDE</span><h2>Maerianne.</h2><p>Posters, stories, and the next stop.</p><ArrowUpRight/></a><a href="https://www.instagram.com/yeemaffffff/" target="_blank" rel="noreferrer"><span>03 / THE LOOK</span><h2>Krit.</h2><p>Lead artist. Also yeemaffffff.</p><ArrowUpRight/></a></div><div className="meet-lid"><Lid paused={paused}/><div><span className="eyebrow">AND THEN THERE'S LID.</span><h2>The spirit.<br/>Not the person.</h2><p>A little character with a lot of feeling.<br/>Move your cursor. Say hello.</p></div><a className="button" href="/next">Find the next stop <ArrowUpRight size={20}/></a></div></section>}
    {view==="menu"&&<>
    <section data-snap-panel id="menu" className="section-pad menu-section">
      <div className="section-heading"><div><span className="eyebrow">THE MENU / SMALL BATCHES, BIG FEELINGS</span><h1>Stops along<br/>the way.</h1></div><p>Your usual. Your new usual.<br/>Something you didn't see coming.</p></div>
      <Tabs value={category} onValueChange={chooseCategory} className="coffee-tabs">
        <div className="menu-controls"><TabsList aria-label="Drink category" className="coffee-tabs-list"><TabsTrigger value="everyday">The everyday <span>{String(everyday.length).padStart(2,"0")}</span></TabsTrigger><TabsTrigger value="signature">The signatures <Sparkles size={14}/></TabsTrigger></TabsList><button className="shuffle-button" onClick={surprise}><Shuffle size={17}/> Pick my pour</button></div>
        <div className="menu-layout">
          <div className="menu-list-side">
            <TabsContent value="everyday" className="drink-list">{everyday.map(d=><button className={"drink-row "+(d.id===selected.id?"selected":"")+(d.soldOut?" sold-out":"")} key={d.id} onClick={()=>setDrinkId(d.id)} aria-pressed={d.id===selected.id}><span className="drink-number">{d.number}</span><span className="drink-name">{d.name}</span><span className="drink-mood">{d.mood}</span><ArrowUpRight size={22}/></button>)}</TabsContent>
            <TabsContent value="signature" className="drink-list">{signatures.map(d=><button className={"drink-row "+(d.id===selected.id?"selected":"")+(d.soldOut?" sold-out":"")} key={d.id} onClick={()=>setDrinkId(d.id)} aria-pressed={d.id===selected.id}><span className="drink-number">{d.number}</span><span className="drink-name">{d.name}</span>{d.id!=="midnight"&&<span className="drink-mood">{d.mood}</span>}<ArrowUpRight size={22}/></button>)}<div className="locked-drink"><LockKeyhole size={20}/><div><h3>The hidden pour</h3><p>Some things are better found in person.</p></div><span>SOON</span></div><div className="locked-drink"><LockKeyhole size={20}/><div><h3>The locked drink</h3><p>Reveals when we do.</p></div><span>SOON</span></div></TabsContent>
            {addOns.length>0&&<p className="menu-footnote">Add-ons: {addOns.map(a=>a.name+" "+peso(a.price)+(a.soldOut?" (sold out)":"")).join(", ")}.</p>}{(live?.swaps?.length??0)>0&&<p className="menu-footnote">Swaps: {live!.swaps!.map(s=>s.name+" +"+peso(s.price)).join(", ")}.</p>}<p className="menu-footnote">Cash, BPI or GCash. Small batches. Availability changes with each pop-up.<br/>Ask us about ingredients and allergens when you order.</p>
          </div>
          <div className={"drink-detail drink-poster "+(selected.id==="midnight"?"signature-detail":"")} data-drink={selected.photo ?? "none"} aria-live="polite" aria-atomic="true">
            <div className="detail-top"><span>{selected.note}</span><Coffee size={22}/></div>
            <div className="detail-content" key={drinkId}>
              <div className="poster-heading"><span className="detail-index">{selected.number} /</span><h3>{selected.name}{selected.id==="midnight"&&<span> Latte</span>}</h3></div>
              <DrinkPreview id={selected.photo} name={selected.name}/>
              <div className="detail-copy"><span className="poster-copy-label">THE POUR</span><p>{selected.text}</p></div>
            </div>
            <div className="detail-bottom"><span>{selected.mood}</span><a href="/next" aria-label={"Find "+selected.name+" at the next pop-up"}><ArrowUpRight size={26}/></a></div>
          </div>
        </div>
      </Tabs>
    </section>

</>}
    {view==="next"&&<>
    <section data-snap-panel id="next" className="section-pad next-section">
      <div className="next-intro"><span className="eyebrow">NEXT POP-UP / CATCH US IF YOU CAN</span><h1>Bloom. Steep.<br/>Pour.</h1><p>No fixed address. No endless schedule.<br/>Here's how a Stoked pop-up lands.</p>
        <Tabs value={ritual} onValueChange={setRitual} className="ritual-tabs"><TabsList className="ritual-list" aria-label="How a Stoked pop-up works">{rituals.map((r,i)=><TabsTrigger value={r.key} key={r.key}><span>0{i+1}</span>{r.name}</TabsTrigger>)}</TabsList>{rituals.map(r=><TabsContent value={r.key} key={r.key} className="ritual-content"><div><r.icon size={20}/><span>{r.timing}</span></div><h3>{r.line}</h3><p>{r.text}</p></TabsContent>)}</Tabs>
      </div>
      <div className="popup-ticket"><div className="ticket-header"><span>STOKED COFFEE</span><span>ADMIT EVERYONE</span></div><div className="ticket-body"><span className="ticket-stamp">{next.stamp}</span><h3>THE NEXT<br/>GOOD DAY.</h3><div className="ticket-detail"><CalendarDays size={19}/><div><span>THE DATE</span><strong>{next.date}</strong></div></div><div className="ticket-detail"><MapPin size={19}/><div><span>THE SPOT</span><strong>{next.place}</strong></div></div><p>{next.line}</p></div><div className="ticket-bottom"><a href={instagram} target="_blank" rel="noreferrer" className="button">Follow the next pour <ArrowUpRight size={20}/></a><span>{next.beans.toUpperCase()}</span></div></div>
    </section>

<section data-snap-panel className="status-poster section-pad"><span className="ink-label">STATUS</span><h2 className="throwup">{next.status[0]}<br/>{next.status[1]}</h2><p>{next.line}</p>{mapLink?<a className="map-wait" href={mapLink} target="_blank" rel="noreferrer"><MapPin size={23}/><span>Open the pin in Maps.</span><ArrowUpRight size={18}/></a>:<div className="map-wait"><MapPin size={23}/><span>Pin drops when the spot does.</span><LockKeyhole size={18}/></div>}<div className="beans-status"><span className="eyebrow">BEANS</span><span>{next.beans}</span></div></section>


</>}
    {view==="faq"&&<>
    <section data-snap-panel id="faq" className="section-pad faq-section"><div><span className="eyebrow">FAQ / A FEW THINGS TO KNOW</span><h1>How it<br/>works.</h1><p>Good coffee. Real connection.<br/>Wherever we land next.</p></div><Accordion type="single" collapsible className="faq-list">{faqs.map(([question,answer],i)=><AccordionItem key={question} value={String(i)}><AccordionTrigger>{question}</AccordionTrigger><AccordionContent>{answer}</AccordionContent></AccordionItem>)}
      <AccordionItem value="privacy"><AccordionTrigger>How is my information used?</AccordionTrigger><AccordionContent><p>Your email goes on Stoked's list, only to tell you where the next pop-up lands. Host enquiries reach Stoked directly so we can reply.</p><a className="text-link faq-utility" href="/privacy">Read the privacy details <ArrowUpRight size={18}/></a></AccordionContent></AccordionItem>
      <AccordionItem value="motion"><AccordionTrigger>Can I reduce motion?</AccordionTrigger><AccordionContent><p>We respect your device's reduced-motion setting. You can also pause decorative motion and section snapping here.</p><button className="text-link faq-utility" onClick={toggleMotion} aria-pressed={paused}>{paused?<Play size={16}/>:<Pause size={16}/>} {paused?"Resume site motion":"Pause site motion"}</button></AccordionContent></AccordionItem>
    </Accordion></section>

<section data-snap-panel className="faq-manifesto"><div><span className="eyebrow">WHO WE ARE</span><h2>Stoked is<br/>a pop-up.</h2><p>Not a place you go to sit still — a place you go to have fun and grow.</p><p>We want coffee to do what it's always done best: bring people together. That's it. That's the goal.</p></div><div className="faq-rule"><span className="eyebrow">THE RULE</span><h2>Catch it.<br/>Or miss it.</h2><p>We pour until they're gone.<br/>Then we're gone. That's the deal.</p><a className="text-link" href="/next">Catch the next one <ArrowUpRight size={20}/></a></div></section></>}
    {view==="host"&&<section data-snap-panel className="host-page section-pad"><div className="host-page-main">
<span className="eyebrow">YOUR PLACE. OUR POUR.</span><h1 className="dialog-heading">LET'S LAND<br/>SOMEWHERE GOOD.</h1><p className="route-description">Cafés, events, and brands. Tell us what you have in mind.</p>{!enquiry?<form className="host-form" onSubmit={prepareEnquiry}><div className="form-two"><label>Your name<input name="name" autoComplete="name" required maxLength={100} placeholder="First and last name"/></label><label>Email<input name="email" type="email" autoComplete="email" required placeholder="you@example.com"/></label></div><div className="form-two"><label>What are you hosting?<Select value={eventType} onValueChange={setEventType}><SelectTrigger aria-label="Event type"><SelectValue/></SelectTrigger><SelectContent>{["Cafe","Event","Brand","Other"].map(type=><SelectItem value={type} key={type}>{type}</SelectItem>)}</SelectContent></Select></label><label>Phone <span>(optional)</span><input name="phone" type="tel" autoComplete="tel" maxLength={30} placeholder="+63"/></label></div><div className="form-two"><label>Proposed date <span>(optional)</span><input name="date" type="date" min={today}/></label><label>Expected turnout <span>(optional)</span><input name="turnout" type="number" min="1" max="100000" placeholder="Number of people"/></label></div><p className="form-note">Your details go straight to Stoked. You can also send them on Instagram.</p><button className="button" type="submit">Prepare my enquiry <ArrowRight size={18}/></button></form>:<div className="enquiry-ready"><h3>Ready when you are.</h3><p>{hostSent?"Sent to Stoked. We'll write back. Want to say hi on Instagram too? Copy it and send it to @stokedcoffee_.":"Copy your enquiry, open Instagram, and send it to @stokedcoffee_."}</p><textarea aria-label="Your enquiry to Stoked Coffee" value={enquiry} onChange={e=>{setEnquiry(e.target.value);setCopied(false);}} rows={8}/><div className="enquiry-actions"><button className="button" onClick={copyEnquiry}>{copied?<Check size={18}/>:<Copy size={18}/>} {copied?"Copied":"Copy enquiry"}</button><a className="button button-outline" href={instagram} target="_blank" rel="noreferrer">Open Instagram <ArrowUpRight size={18}/></a></div><p role="status">{copyError?"Select and copy the message above — clipboard access isn't available.":copied?"Copied. Paste it into your message to Stoked.":""}</p><button className="text-link" onClick={()=>setEnquiry("")}>Edit details</button></div>}</div><aside className="host-aside"><div className="host-poster"><span className="eyebrow">WRITE → LAND → POUR</span><h2>Your spot.<br/>Our pour.</h2><Lid paused={paused}/><span className="host-poster-bottom">GOOD COFFEE. BETTER COMPANY.</span></div><p>Tell us the when, where, and who.<br/>We'll figure out the good stuff together.</p><a href={instagram} className="text-link" target="_blank" rel="noreferrer">@stokedcoffee_ <ArrowUpRight size={18}/></a></aside></section>}
    {view==="merch"&&<section data-snap-panel className="merch-page section-pad"><div className="merch-page-heading"><div><span className="eyebrow">MERCH / SOMETHING TO HOLD ONTO</span><h1>Merch is<br/>brewing.</h1></div><p>Something to hold onto<br/>between pop-ups.</p><span className="merch-soon-stamp">COMING<br/>SOON</span></div><MerchTeaser paused={paused}/><div className="merch-page-bottom"><p>No shop yet. No prices.<br/>Just presence.</p><a href={instagram} className="button" target="_blank" rel="noreferrer">Catch the first drop <ArrowUpRight size={20}/></a></div></section>}
    {view==="privacy"&&<section data-snap-panel className="privacy-page section-pad"><span className="eyebrow">KEEPING IT SIMPLE</span><h1 className="dialog-heading">YOUR DETAILS.<br/>YOUR CALL.</h1><p className="route-description">How this site handles your information.</p><div className="story-text"><p>If you join the list, Stoked keeps your email to tell you where the next pop-up lands. One note per stop. No newsletter. We don't sell it or pass it around. To leave the list, message @stokedcoffee_ on Instagram.</p><p>If you send a hosting enquiry, Stoked keeps what you wrote so we can reply. You can also copy it and send it on Instagram.</p><p>Links to Instagram open another service, where its own privacy terms apply.</p></div></section>}
    </div>
    {hasClosingScene ? <div data-snap-panel className="closing-scene">
      {view==="home" && <section className="home-next-strip"><span className="eyebrow">THE NEXT POP-UP</span><h2>Somewhere good.<br/>Soon enough.</h2>{(drop.phase==="teased"||drop.phase==="revealed"||drop.phase==="live")&&<p className="next-strip-live">{next.stamp}. {next.date}{drop.phase!=="teased"&&spot?". "+spot:""}.</p>}<a className="button" href="/next">Stay in the loop <ArrowUpRight size={20}/></a></section>}
      {view==="menu" && <section className="menu-drop-strip"><div><span className="eyebrow">THE DROP / ONE POP-UP, ONE LIMITED DRINK</span><h2>Not this one.<br/>Not yet.</h2><p>The next limited pour follows the next pop-up.</p></div><a href="/next" className="button">Follow the drop <ArrowUpRight size={20}/></a><Lid paused={paused}/></section>}
      {view==="next" && <section className="join-section section-pad"><div><span className="eyebrow">THE LIST / ONE EMAIL PER POP-UP</span><h2>GOOD COFFEE.<br/>ZERO SPAM.</h2><p>Get the spot the morning of. Leave your email, or follow Stoked on Instagram.</p></div><div className="join-form-wrap"><form onSubmit={saveEmail}><label htmlFor="list-email">YOUR EMAIL</label><div className="email-control"><input id="list-email" type="email" autoComplete="email" placeholder="you@somewhere.good" required value={email} onChange={e=>{setEmail(e.target.value);setListMessage("");}}/><button type="submit" aria-label="Join the list"><ArrowUpRight size={25}/></button></div><p className="form-note">One email per pop-up. No spam.</p></form><div role="status" className="form-status">{listMessage || (savedEmail?"You're on the list.":"")}</div>{savedEmail&&<button className="remove-email" onClick={clearEmail}>Remove saved email</button>}<a href={instagram} target="_blank" rel="noreferrer" className="text-link">Get live updates on Instagram <ArrowUpRight size={18}/></a></div></section>}
      {footer}
    </div> : footer}
    <Dialog open={modal==="mobile"} onOpenChange={open=>{if(!open)setModal(null)}}><DialogContent className="stoked-dialog mobile-dialog" showCloseButton={false}><div className="mobile-dialog-header"><DialogTitle className="dialog-heading">Where to?</DialogTitle><DialogClose aria-label="Close navigation"><X size={22}/></DialogClose></div><div className="mobile-dialog-body"><DialogDescription>Good things this way.</DialogDescription><nav className="mobile-menu" aria-label="Mobile navigation"><a href="/">Home <ArrowUpRight/></a>{navigation.map(item=><a href={"/"+item.path} key={item.path} aria-current={view===item.path?"page":undefined}>{item.label} <ArrowUpRight/></a>)}</nav><a href={instagram} className="text-link" target="_blank" rel="noreferrer">@stokedcoffee_ <ArrowUpRight size={18}/></a></div></DialogContent></Dialog>
  </main>;
}

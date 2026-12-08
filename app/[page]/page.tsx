import type { Metadata } from "next";
import { notFound } from "next/navigation";
import StokedSite, {type PageView} from "@/components/stoked-site";
const routes: Record<string,PageView>={story:"story",menu:"menu",next:"next",faq:"faq",host:"host",merch:"merch",privacy:"privacy",index:"home"};
const titles: Record<PageView,string>={home:"Good coffee. No fixed address.",story:"The story",menu:"The menu",next:"Next pop-up",faq:"How it works",host:"Host us",merch:"Merch is brewing",privacy:"Privacy"};
function resolve(page:string){return routes[page.replace(/\.html$/,"")];}
export const dynamicParams=false;
export function generateStaticParams(){return ["story","menu","next","faq","host","merch","privacy"].map(page=>({page}));}
export async function generateMetadata({params}:{params:Promise<{page:string}>}):Promise<Metadata>{const view=resolve((await params).page);return{title:view?titles[view]+" — STOKED COFFEE":"Not found — STOKED COFFEE"};}
export default async function Page({params}:{params:Promise<{page:string}>}){const view=resolve((await params).page);if(!view)notFound();return <StokedSite view={view}/>;}

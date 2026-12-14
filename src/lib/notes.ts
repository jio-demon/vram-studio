import { getCollection, type CollectionEntry } from 'astro:content';
export type Note = CollectionEntry<'posts'>;
export const notes = async () => (await getCollection('posts')).sort((a,b)=>b.data.date.localeCompare(a.data.date));
export const minutes=(p:Note)=>Math.max(1,Math.round((p.body||'').replace(/```[\s\S]*?```/g,'').length/350));
export const cover=(p:Note)=>p.data.cover || p.body?.match(/!\[[^\]]*\]\((\/assets\/[^)]+\.(?:jpg|jpeg|webp|png|svg))\)/i)?.[1];

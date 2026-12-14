// Keep content visible when JavaScript is unavailable, or if animations are disabled.
export async function mountReveal(){
  if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  const targets=document.querySelectorAll<HTMLElement>('[data-reveal]');
  if(!targets.length)return;
  const {gsap}=await import('gsap');
  const observer=new IntersectionObserver(entries=>{
    for(const entry of entries)if(entry.isIntersecting){
      observer.unobserve(entry.target);
      gsap.fromTo(entry.target,{opacity:0.4,y:18},{opacity:1,y:0,duration:.56,ease:'power2.out',clearProps:'transform,opacity'});
    }
  },{threshold:.03});
  targets.forEach(el=>observer.observe(el));
}

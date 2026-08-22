(() => {
  'use strict';
  const $ = (s, r=document) => r.querySelector(s);
  const $$ = (s, r=document) => [...r.querySelectorAll(s)];
  const config = window.DERIEN_CONFIG || {bookingApiUrl:'',whatsappNumber:'919717741273',businessHours:{open:9,close:22}};
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Sticky header + mobile navigation.
  const header = $('#siteHeader'), toggle = $('#menuToggle'), mobileNav = $('#mobileNav');
  const closeMenu = () => { toggle.classList.remove('open'); toggle.setAttribute('aria-expanded','false'); mobileNav.classList.remove('open'); mobileNav.setAttribute('aria-hidden','true'); };
  toggle.addEventListener('click', () => { const open=!mobileNav.classList.contains('open'); toggle.classList.toggle('open',open); toggle.setAttribute('aria-expanded',String(open)); mobileNav.classList.toggle('open',open); mobileNav.setAttribute('aria-hidden',String(!open)); });
  $$('#mobileNav a').forEach(a=>a.addEventListener('click',closeMenu));
  window.addEventListener('scroll', () => { header.classList.toggle('scrolled',window.scrollY>30); $('#backTop').classList.toggle('show',window.scrollY>650); }, {passive:true});
  $('#backTop').addEventListener('click',()=>window.scrollTo({top:0,behavior:reducedMotion?'auto':'smooth'}));

  // Scroll reveal with IntersectionObserver.
  const observer = new IntersectionObserver(entries => entries.forEach(e => { if(e.isIntersecting){e.target.classList.add('is-visible');observer.unobserve(e.target);} }), {threshold:.12});
  $$('.reveal').forEach(el=>observer.observe(el));

  // Service filtering.
  $$('[data-service-filter]').forEach(btn=>btn.addEventListener('click',()=>{
    $$('[data-service-filter]').forEach(b=>b.classList.toggle('active',b===btn));
    const cat=btn.dataset.serviceFilter;
    $$('#serviceGrid .service-card').forEach(card=>card.classList.toggle('is-hidden',cat!=='all' && card.dataset.category!==cat));
  }));

  // Gallery filtering + accessible lightbox.
  const galleryItems = $$('.gallery-item'), lightbox=$('#lightbox'), lightboxImage=$('#lightboxImage'), lightboxTitle=$('#lightboxTitle');
  let visibleGallery=[]; let galleryIndex=0;
  function refreshGallery(){visibleGallery=galleryItems.filter(x=>!x.classList.contains('is-hidden'));}
  function showLightbox(i){refreshGallery(); if(!visibleGallery.length)return; galleryIndex=(i+visibleGallery.length)%visibleGallery.length; const item=visibleGallery[galleryIndex]; lightboxImage.src=item.dataset.full; lightboxImage.alt=$('img',item).alt; lightboxTitle.textContent=item.querySelector('span')?.textContent||'Derien gallery'; lightbox.classList.add('open'); lightbox.setAttribute('aria-hidden','false'); document.body.classList.add('no-scroll'); $('#lightboxClose').focus();}
  function closeLightbox(){lightbox.classList.remove('open');lightbox.setAttribute('aria-hidden','true');document.body.classList.remove('no-scroll');}
  function moveLightbox(delta){showLightbox(galleryIndex+delta)}
  galleryItems.forEach(item=>item.addEventListener('click',()=>showLightbox(visibleGallery.indexOf(item))));
  $$('[data-gallery-filter]').forEach(btn=>btn.addEventListener('click',()=>{ $$('[data-gallery-filter]').forEach(b=>b.classList.toggle('active',b===btn)); const cat=btn.dataset.galleryFilter; galleryItems.forEach(item=>{const cats=item.dataset.galleryCat.split(' ');item.classList.toggle('is-hidden',cat!=='all'&&!cats.includes(cat));}); refreshGallery(); }));
  $('#lightboxClose').addEventListener('click',closeLightbox); $('#lightboxPrev').addEventListener('click',()=>moveLightbox(-1)); $('#lightboxNext').addEventListener('click',()=>moveLightbox(1));

  // Testimonial carousel. Content is explicitly placeholder until verified reviews are supplied.
  const track=$('#reviewTrack'), cards=$$('.review-card',track), dots=$('#reviewDots'); let reviewIndex=0;
  cards.forEach((_,i)=>{const d=document.createElement('button');d.className='dot'+(i===0?' active':'');d.setAttribute('aria-label',`Go to review ${i+1}`);d.addEventListener('click',()=>setReview(i));dots.appendChild(d);});
  function setReview(i){reviewIndex=(i+cards.length)%cards.length;track.style.transform=`translateX(-${reviewIndex*100}%)`;$$('.dot',dots).forEach((d,n)=>d.classList.toggle('active',n===reviewIndex));}
  $('#prevReview').addEventListener('click',()=>setReview(reviewIndex-1)); $('#nextReview').addEventListener('click',()=>setReview(reviewIndex+1));
  let reviewTimer=setInterval(()=>{if(!reducedMotion)setReview(reviewIndex+1)},6000); $('.review-carousel').addEventListener('mouseenter',()=>clearInterval(reviewTimer)); $('.review-carousel').addEventListener('mouseleave',()=>{reviewTimer=setInterval(()=>{if(!reducedMotion)setReview(reviewIndex+1)},6000)});

  // Appointment form validation, localStorage demo persistence and WhatsApp preparation.
  const form=$('#bookingForm'), dateInput=$('#date'), formError=$('#formError'), modal=$('#confirmModal');
  dateInput.min=new Date().toISOString().split('T')[0]; let lastBooking=null;
  $$('[data-service]').forEach(a=>a.addEventListener('click',()=>{ $('#service').value=a.dataset.service; }));
  function validPhone(v){return /^[+\d][\d\s()-]{9,18}$/.test(v.trim())}
  function validEmail(v){return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim())}
  form.addEventListener('submit',e=>{
    e.preventDefault(); formError.textContent=''; const data=Object.fromEntries(new FormData(form).entries());
    const today=new Date(); today.setHours(0,0,0,0); const chosen=new Date(`${data.date}T00:00:00`);
    if(!data.fullName||!data.phone||!data.email||!data.service||!data.date||!data.time)return formError.textContent='Please complete all required fields.';
    if(!validPhone(data.phone))return formError.textContent='Please enter a valid phone number.';
    if(!validEmail(data.email))return formError.textContent='Please enter a valid email address.';
    if(Number.isNaN(chosen.getTime())||chosen<today)return formError.textContent='Please choose today or a future date.';
    lastBooking={...data,createdAt:new Date().toISOString()};
    try{localStorage.setItem('derien_demo_booking',JSON.stringify(lastBooking));}catch(err){console.warn('localStorage unavailable',err)}
    $('#summary').innerHTML=`<div><strong>Name</strong>${escapeHtml(data.fullName)}</div><div><strong>Service</strong>${escapeHtml(data.service)}</div><div><strong>Date</strong>${escapeHtml(data.date)}</div><div><strong>Time</strong>${escapeHtml(data.time)}</div>`;
    $('#confirmText').textContent=`Thanks, ${data.fullName}. Your appointment request has been prepared for a ${data.service} service.`;
    modal.classList.add('open'); modal.setAttribute('aria-hidden','false'); document.body.classList.add('no-scroll'); $('#modalDone').focus();
  });
  function escapeHtml(v){return String(v).replace(/[&<>'"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;',"'":'&#39;','"':'&quot;'}[c]))}
  function closeModal(){modal.classList.remove('open');modal.setAttribute('aria-hidden','true');document.body.classList.remove('no-scroll')}
  $('#modalClose').addEventListener('click',closeModal); $('#modalDone').addEventListener('click',closeModal);
  $('#whatsappBooking').addEventListener('click',()=>{if(!lastBooking)return;const text=`Hello Derien Unisex Salon, I would like to enquire about an appointment.\nService: ${lastBooking.service}\nPreferred date: ${lastBooking.date}\nPreferred time: ${lastBooking.time}\nName: ${lastBooking.fullName}`;window.open(`https://wa.me/${config.whatsappNumber}?text=${encodeURIComponent(text)}`,'_blank','noopener');});

  // Dynamic open/closed status + local time.
  function updateStatus(){const now=new Date();const hour=now.getHours()+now.getMinutes()/60;const open=hour>=config.businessHours.open&&hour<config.businessHours.close;$('#openStatus').textContent=open?'Open Now':'Closed Now';$('#statusDot').className=`status-dot ${open?'open':'closed'}`;$('#nextOpen').textContent=open?'Every day · until 10:00 PM':'Next opening · 9:00 AM';$('#localClock').textContent=now.toLocaleTimeString('en-IN',{hour:'2-digit',minute:'2-digit',second:'2-digit'});}
  updateStatus(); setInterval(updateStatus,1000);
  $('#year').textContent=new Date().getFullYear();

  // Global keyboard interactions.
  document.addEventListener('keydown',e=>{if(e.key==='Escape'){if(lightbox.classList.contains('open'))closeLightbox();else if(modal.classList.contains('open'))closeModal();else if(mobileNav.classList.contains('open'))closeMenu();} if(lightbox.classList.contains('open')){if(e.key==='ArrowRight')moveLightbox(1);if(e.key==='ArrowLeft')moveLightbox(-1);}});

  // Placeholder for future secure backend integration. Do not put secrets here.
  if(config.bookingApiUrl){console.info('Derien booking API configured:',config.bookingApiUrl)}
})();

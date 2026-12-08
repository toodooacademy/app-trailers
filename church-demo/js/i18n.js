/* Tiny EN/ES toggle: elements with data-i18n / data-i18n-html are swapped; English text is the source. */
(function(){
const ES={
'skip':'Saltar al contenido principal','watch':'Ver en línea',
'nav.visit':'Visítanos','nav.about':'Nosotros','nav.sermons':'Mensajes','nav.events':'Eventos','nav.groups':'Grupos','nav.kids':'Niños y Jóvenes','nav.more':'Más','nav.give':'Dar',
'nav.appt':'Cita con un pastor','nav.prayer':'Oración','nav.volunteer':'Voluntariado','nav.contact':'Contacto y mapa','nav.admin':'Administración (demo)',
'foot.tag':'Una iglesia ficticia y acogedora en Marlow Bay, California, creada como demostración de diseño web.','foot.explore':'Explorar','foot.connect':'Conectar','foot.times':'Reuniones del domingo',
'foot.designed':'Sitio de demostración diseñado por Ngon Kim','foot.demo':'Solo demostración: los formularios y pagos se ejecutan en tu navegador; no se envía ningún dato. Todos los nombres, eventos y mensajes son ficticios.',
'home.eyebrow':'Marlow Bay, California · Todos son bienvenidos','home.h1':'Un lugar para pertenecer, <em>junto al mar.</em>',
'home.lead':'Grace Harbor es una iglesia amigable centrada en Jesús, donde recién llegados, familias y amigos de siempre encuentran comunidad real, enseñanza honesta y espacio para preguntar.',
'home.cta1':'Planea tu visita','home.cta2':'Ver en línea','home.t1':'Domingo','home.t2':'Domingo','home.t3':'Domingo','home.t4':'Miércoles',
'home.start.e':'Empieza aquí','home.start.t':'¿Qué te trae a Grace Harbor?','home.start.s':'Elige el camino que te quede mejor: todos llevan a personas reales.',
'home.p1.t':'Soy nuevo','home.p1.s':'Sabe qué esperar, avísanos que vienes y recibe una cálida bienvenida.',
'home.p2.t':'Quiero crecer','home.p2.s':'Encuentra un estudio bíblico o grupo pequeño por día, etapa de vida y lugar.',
'home.p3.t':'Tengo hijos','home.p3.s':'Programas seguros y alegres desde la guardería hasta la secundaria, con registro rápido.',
'home.p4.t':'Necesito oración o cuidado','home.p4.s':'Comparte una petición o reserva tiempo con un pastor, en privado y con cariño.',
'home.p5.t':'Quiero servir','home.p5.s':'Usa tus dones en un equipo que se ajuste a tu horario y pasiones.',
'home.p6.t':'Quiero dar','home.p6.s':'Da una vez o programa un donativo recurrente en menos de un minuto.',
'home.live.e':'Transmisión en vivo','home.ev.e':'Próximamente','home.ev.t':'Próximos eventos','home.ev.all':'Ver el calendario completo',
'home.exp.e':'Tu primer domingo','home.exp.t':'Qué esperar','home.band.t':'Reserva tu lugar: nos encantaría conocerte.','home.band.s':'Avísanos que vienes y tendremos un café, una bienvenida y una cara amiga esperándote.',
'visit.t':'Planea tu visita','visit.s':'Avísanos que vienes y te guardaremos un asiento, un café y una cara amiga.',
'about.t':'Sobre Grace Harbor','about.s':'Nuestra historia, lo que creemos y las personas que te recibirán el domingo.',
'sermons.t':'Mira y escucha','sermons.s':'Únete a la transmisión o ponte al día con cualquier mensaje, con búsqueda por serie, predicador y tema.',
'events.t':'Eventos y calendario','events.s':'Mira lo que sucede, confirma tu asistencia en segundos y solicita espacio para tu propia reunión.',
'give.t':'Donaciones en línea','give.s':'La generosidad sostiene despensas, programas infantiles y a vecinos en necesidad. Da una vez o programa un donativo.',
'appt.t':'Cita con un pastor','appt.s':'Elige un horario para oración, consejería, una conversación sobre bautismo o simplemente platicar.',
'groups.t':'Estudio bíblico y grupos pequeños','groups.s':'La vida es mejor con personas. Encuentra un grupo por día, tipo o etapa de vida.',
'kids.t':'Harbor Kids y Tide Youth','kids.s':'Programas seguros y alegres para cada edad, con registro rápido para que disfrutes el servicio.',
'prayer.t':'Peticiones de oración','prayer.s':'No tienes que cargarlo solo. Comparte lo que hay en tu corazón y nuestro equipo orará.',
'volunteer.t':'Voluntariado','volunteer.s':'Todos tienen algo que dar. Elige un equipo que se ajuste a tus dones y a tu calendario.',
'contact.t':'Contacto y cómo llegar','contact.s':'¿Preguntas, ideas o solo quieres saludar? Nos encantaría saber de ti.',
'admin.t':'Panel de administración','admin.s':'Un ejemplo del sistema interno que usaría el personal para gestionar eventos, donaciones, personas y solicitudes.'
};
const store=localStorage;
function setLang(l){
  document.documentElement.lang=l;
  store.setItem('gh_lang',l);
  document.querySelectorAll('[data-i18n],[data-i18n-html]').forEach(el=>{
    const html=el.hasAttribute('data-i18n-html');const k=el.getAttribute(html?'data-i18n-html':'data-i18n');
    if(!el.dataset.en)el.dataset.en=html?el.innerHTML:el.textContent;
    const v=l==='es'&&ES[k]?ES[k]:el.dataset.en;
    if(html)el.innerHTML=v;else el.textContent=v;
  });
  const b=document.getElementById('langBtn');if(b){b.textContent=l==='es'?'EN':'ES';b.setAttribute('aria-label',l==='es'?'Switch to English':'Cambiar a español')}
}
window.GH_i18n={setLang,get:()=>store.getItem('gh_lang')||'en'};
})();

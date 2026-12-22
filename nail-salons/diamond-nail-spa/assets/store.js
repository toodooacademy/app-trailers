/* Diamond Nail Spa — Shared Storefront & Admin State Engine
   Supports: customizable salon info/hours/services/promo, private visitor upcoming appointments,
   dropped booking capture & recovery, lead capture, and visitor tracking. */
(function (global) {
  'use strict';

  var KEYS = {
    SETTINGS: 'dns_settings_v1',
    SERVICES: 'dns_services_v1',
    APPOINTMENTS: 'dns_appointments_v1',
    DROPPED: 'dns_dropped_v1',
    LEADS: 'dns_leads_v1',
    VISITS: 'dns_visits_v1',
    VISITOR_TOKEN: 'dns_visitor_token_v1'
  };

  var DEFAULT_SETTINGS = {
    name: 'Diamond Nail Spa',
    subtitle: 'Nails · Spa Pedicures · Waxing',
    tagline: 'Luminous nail care and calm spa rituals on W 120th St.',
    address: '2851 W 120th St, Suite F, Hawthorne, CA 90250',
    shortAddress: '2851 W 120th St, Suite F · Hawthorne',
    phone: '(323) 696-9032',
    phoneHref: 'tel:+13236969032',
    mapsUrl: 'https://www.google.com/maps/search/?api=1&query=Diamond+Nail+Spa+2851+W+120th+St+Suite+F+Hawthorne+CA+90250',
    promoEnabled: true,
    promoText: 'Walk-ins welcome daily · Complimentary plaza parking on W 120th St',
    hours: [
      { day: 'Monday', open: true, hours: '9:00 AM – 7:00 PM' },
      { day: 'Tuesday', open: true, hours: '9:00 AM – 7:00 PM' },
      { day: 'Wednesday', open: true, hours: '9:00 AM – 7:00 PM' },
      { day: 'Thursday', open: true, hours: '9:00 AM – 7:00 PM' },
      { day: 'Friday', open: true, hours: '9:00 AM – 7:00 PM' },
      { day: 'Saturday', open: true, hours: '9:00 AM – 7:00 PM' },
      { day: 'Sunday', open: true, hours: '9:00 AM – 5:30 PM' }
    ]
  };

  var DEFAULT_SERVICES = [
    { id: 'svc-gel-mani', category: 'Manicures', name: 'Signature Gel Manicure', duration: '40 min', price: '', description: 'Detailed cuticle prep, gentle shaping, soothing hand massage, and high-gloss LED-cured gel color.', active: true, popular: true },
    { id: 'svc-classic-mani', category: 'Manicures', name: 'Classic Spa Manicure', duration: '30 min', price: '', description: 'Warm soak, cuticle care, nail buffing, lotion massage, and your choice of classic polish.', active: true, popular: false },
    { id: 'svc-dip-powder', category: 'Manicures', name: 'Dip Powder Manicure', duration: '50 min', price: '', description: 'Lightweight, chip-resistant dip color over natural nails with smooth finish and lasting shine.', active: true, popular: true },
    { id: 'svc-diamond-pedi', category: 'Spa Pedicures', name: 'Diamond Organic Spa Pedicure', duration: '55 min', price: '', description: 'Warm botanical foot soak, gentle exfoliation, callus smoothing, hydrating mask, hot towel wrap, and extended massage.', active: true, popular: true },
    { id: 'svc-gel-pedi', category: 'Spa Pedicures', name: 'Gel Spa Pedicure', duration: '50 min', price: '', description: 'Full spa pedicure with exfoliating sugar scrub, warm towels, relaxing massage, and long-wear gel polish.', active: true, popular: false },
    { id: 'svc-classic-pedi', category: 'Spa Pedicures', name: 'Classic Refresh Pedicure', duration: '35 min', price: '', description: 'Soothing foot bath, nail shaping, cuticle care, light scrub, massage, and fresh polish.', active: true, popular: false },
    { id: 'svc-gelx', category: 'Enhancements', name: 'Gel-X Soft Gel Extensions', duration: '65 min', price: '', description: 'Natural-feeling full-cover soft gel extensions sculpted to your preferred shape and length.', active: true, popular: true },
    { id: 'svc-acrylic-full', category: 'Enhancements', name: 'Acrylic Full Set', duration: '65 min', price: '', description: 'Custom-shaped acrylic enhancements finished with glossy gel polish or clean French tips.', active: true, popular: false },
    { id: 'svc-acrylic-fill', category: 'Enhancements', name: 'Acrylic Fill & Refresh', duration: '50 min', price: '', description: 'Seamless rebalance, fresh shaping, and new gel or classic color refresh.', active: true, popular: false },
    { id: 'svc-nail-art', category: 'Waxing & Add-Ons', name: 'Custom Nail Art & Chrome Finish', duration: '20 min', price: '', description: 'Pearl glazed chrome, cat-eye shimmer, micro-French tips, or bespoke minimal accents.', active: true, popular: false },
    { id: 'svc-brow-wax', category: 'Waxing & Add-Ons', name: 'Eyebrow & Facial Waxing', duration: '15 min', price: '', description: 'Gentle, precise waxing using soothing botanical post-care lotion for clean, soft results.', active: true, popular: false },
    { id: 'svc-soak-off', category: 'Waxing & Add-Ons', name: 'Gentle Gel or Acrylic Removal', duration: '20 min', price: '', description: 'Careful soak-off removal followed by nourishing cuticle oil and buffing.', active: true, popular: false }
  ];

  function uid(prefix) {
    return (prefix || 'id') + '_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 7);
  }

  function readJSON(key, fallback) {
    try {
      var raw = localStorage.getItem(key);
      if (!raw) return JSON.parse(JSON.stringify(fallback));
      return JSON.parse(raw);
    } catch (e) {
      return JSON.parse(JSON.stringify(fallback));
    }
  }

  function writeJSON(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch (e) {}
  }

  function getVisitorToken() {
    try {
      var tok = localStorage.getItem(KEYS.VISITOR_TOKEN);
      if (!tok) {
        tok = uid('vis');
        localStorage.setItem(KEYS.VISITOR_TOKEN, tok);
      }
      return tok;
    } catch (e) {
      return 'vis_ephemeral';
    }
  }

  function getSettings() {
    return readJSON(KEYS.SETTINGS, DEFAULT_SETTINGS);
  }

  function saveSettings(next) {
    writeJSON(KEYS.SETTINGS, next);
    return next;
  }

  function getServices() {
    return readJSON(KEYS.SERVICES, DEFAULT_SERVICES);
  }

  function saveServices(list) {
    writeJSON(KEYS.SERVICES, list);
    return list;
  }

  function getAppointments() {
    return readJSON(KEYS.APPOINTMENTS, []);
  }

  function getMyUpcomingAppointments() {
    var tok = getVisitorToken();
    return getAppointments().filter(function (a) {
      return a.visitorToken === tok && a.status !== 'cancelled';
    });
  }

  function createAppointment(data) {
    var list = getAppointments();
    var item = {
      id: uid('apt'),
      visitorToken: getVisitorToken(),
      serviceId: data.serviceId || '',
      serviceName: data.serviceName || 'Signature Service',
      date: data.date || '',
      time: data.time || '',
      guestName: data.guestName || '',
      guestPhone: data.guestPhone || '',
      guestEmail: data.guestEmail || '',
      notes: data.notes || '',
      status: 'confirmed',
      createdAt: Date.now()
    };
    list.unshift(item);
    writeJSON(KEYS.APPOINTMENTS, list);
    // Mark any matching dropped draft as recovered
    if (data.draftId) {
      markDroppedStatus(data.draftId, 'recovered');
    }
    trackEvent('submitted_booking', { service: item.serviceName });
    return item;
  }

  function updateAppointmentStatus(id, status) {
    var list = getAppointments();
    list.forEach(function (a) {
      if (a.id === id) a.status = status;
    });
    writeJSON(KEYS.APPOINTMENTS, list);
    return list;
  }

  function getDroppedBookings() {
    return readJSON(KEYS.DROPPED, []);
  }

  function upsertDroppedBooking(draft) {
    var list = getDroppedBookings();
    var idx = -1;
    for (var i = 0; i < list.length; i++) {
      if (list[i].id === draft.id) { idx = i; break; }
    }
    var record = {
      id: draft.id || uid('drp'),
      visitorToken: getVisitorToken(),
      serviceName: draft.serviceName || 'Service selected',
      date: draft.date || '',
      time: draft.time || '',
      guestName: draft.guestName || '',
      guestPhone: draft.guestPhone || '',
      stepReached: draft.stepReached || 'Selected service',
      status: draft.status || 'open',
      updatedAt: Date.now()
    };
    if (idx >= 0) {
      // Do not overwrite recovered status
      if (list[idx].status === 'recovered') return list[idx];
      list[idx] = record;
    } else {
      list.unshift(record);
    }
    writeJSON(KEYS.DROPPED, list.slice(0, 100));
    return record;
  }

  function markDroppedStatus(id, status) {
    var list = getDroppedBookings();
    list.forEach(function (d) {
      if (d.id === id) d.status = status;
    });
    writeJSON(KEYS.DROPPED, list);
    return list;
  }

  function getLeads() {
    return readJSON(KEYS.LEADS, []);
  }

  function createLead(data) {
    var list = getLeads();
    var lead = {
      id: uid('lead'),
      visitorToken: getVisitorToken(),
      name: data.name || '',
      phone: data.phone || '',
      interest: data.interest || 'General Inquiry',
      notes: data.notes || '',
      status: 'new',
      createdAt: Date.now()
    };
    list.unshift(lead);
    writeJSON(KEYS.LEADS, list.slice(0, 100));
    trackEvent('submitted_lead', { interest: lead.interest });
    return lead;
  }

  function updateLeadStatus(id, status) {
    var list = getLeads();
    list.forEach(function (l) {
      if (l.id === id) l.status = status;
    });
    writeJSON(KEYS.LEADS, list);
    return list;
  }

  function getVisits() {
    return readJSON(KEYS.VISITS, []);
  }

  function detectDevice() {
    var w = window.innerWidth || 1024;
    if (w < 768) return 'Mobile';
    if (w < 1024) return 'Tablet';
    return 'Desktop';
  }

  function trackVisit(pageName) {
    var list = getVisits();
    var visit = {
      id: uid('vst'),
      visitorToken: getVisitorToken(),
      page: pageName || 'Storefront',
      device: detectDevice(),
      viewport: (window.innerWidth || 0) + '×' + (window.innerHeight || 0),
      referrer: document.referrer ? document.referrer.replace(/^https?:\/\//, '').slice(0, 48) : 'Direct',
      events: ['page_view'],
      createdAt: Date.now()
    };
    list.unshift(visit);
    writeJSON(KEYS.VISITS, list.slice(0, 150));
    return visit;
  }

  function trackEvent(eventName, meta) {
    var list = getVisits();
    var tok = getVisitorToken();
    for (var i = 0; i < list.length; i++) {
      if (list[i].visitorToken === tok) {
        if (!Array.isArray(list[i].events)) list[i].events = [];
        var label = meta && meta.service ? eventName + ':' + meta.service : eventName;
        if (list[i].events.indexOf(label) === -1) list[i].events.push(label);
        writeJSON(KEYS.VISITS, list);
        return;
      }
    }
  }

  function getTodayHours(settings) {
    var s = settings || getSettings();
    var days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    var todayName = days[new Date().getDay()];
    for (var i = 0; i < s.hours.length; i++) {
      if (s.hours[i].day === todayName) return s.hours[i];
    }
    return { day: todayName, open: true, hours: '9:00 AM – 7:00 PM' };
  }

  function resetAllData() {
    Object.keys(KEYS).forEach(function (k) {
      if (k !== 'VISITOR_TOKEN') localStorage.removeItem(KEYS[k]);
    });
  }

  global.DNS_STORE = {
    KEYS: KEYS,
    DEFAULT_SETTINGS: DEFAULT_SETTINGS,
    DEFAULT_SERVICES: DEFAULT_SERVICES,
    getVisitorToken: getVisitorToken,
    getSettings: getSettings,
    saveSettings: saveSettings,
    getServices: getServices,
    saveServices: saveServices,
    getAppointments: getAppointments,
    getMyUpcomingAppointments: getMyUpcomingAppointments,
    createAppointment: createAppointment,
    updateAppointmentStatus: updateAppointmentStatus,
    getDroppedBookings: getDroppedBookings,
    upsertDroppedBooking: upsertDroppedBooking,
    markDroppedStatus: markDroppedStatus,
    getLeads: getLeads,
    createLead: createLead,
    updateLeadStatus: updateLeadStatus,
    getVisits: getVisits,
    trackVisit: trackVisit,
    trackEvent: trackEvent,
    getTodayHours: getTodayHours,
    resetAllData: resetAllData
  };
})(window);

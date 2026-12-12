/* CSR Outreach System: public demo.
   Written for the demo. All data is made up and lives only in this browser. */
(function(){
'use strict';

const STORE_KEY = 'hf_csr_demo_v2';
const DAY = 86400000;
const STAGES = ['new','contacted','replied','follow_up','closed','bounced'];
const STAGE_LABEL = { new:'New', contacted:'Contacted', replied:'Replied', follow_up:'Follow-up', closed:'Closed', bounced:'Bounced' };
const STAGE_RANK = { new:0, follow_up:1, contacted:2, replied:3, closed:4, bounced:5 };
const FU_DAYS = [10, 20, 28];
const AI_CAP = 2.00;

const $ = id => document.getElementById(id);
const root = $('view-root'), titleEl = $('view-title'), actionsEl = $('topbar-actions'), stripEl = $('stat-strip'), modalRoot = $('modal-root');
const esc = (s='') => String(s==null?'':s).replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const uid = () => Math.random().toString(36).slice(2, 10);
const ago = d => new Date(Date.now() - d*DAY).toISOString();
const val = id => ($(id) ? $(id).value.trim() : '');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const ownerLabel = e => { if(!e) return ''; const t = TEAM.find(x => x.email === e); return t ? t.name : e.split('@')[0]; };
const slug = s => s.toLowerCase().replace(/[^a-z0-9]/g, '');

/* ---------------- state ---------------- */
let S = null;

function emailFor(name, company){
  const parts = name.replace(/^Dr\s+/, '').toLowerCase().split(/\s+/);
  return parts.join('.') + '@' + slug(company).slice(0, 16) + '.example';
}

function seed(){
  const leads = SEED_LEADS.map(r => {
    const [company, sector, focus, note, name, role, owner, lastDays, addDays, fus, key, spent, mcaSec] = r;
    const stage = SEED_STAGE[key] || (lastDays == null ? 'new' : 'contacted');
    const L = {
      id: uid(), key, name, role, email: emailFor(name, company), owner_email: owner + '@' + ORG.domain,
      stage, program_id: null, created_at: ago(addDays),
      last_contacted_at: lastDays == null ? null : ago(lastDays),
      followups_sent: fus, followup_enabled: !SEED_NOFU[key], bounced: false, thread: [],
      company: { name: company, sector, website: 'https://' + slug(company) + '.example', csr_focus: focus, company_note: note, csr_spent: spent, mca_sectors: mcaSec }
    };
    applyScore(L.company);
    if(L.last_contacted_at){
      const prog = L.company.matched_programme;
      L.thread.push({ dir:'out', from: L.owner_email, subject: introSubject(prog, company), at: ago(lastDays + (fus ? FU_DAYS[fus-1] : 0)), text: 'Introduction email sent.' });
      for(let i=1;i<=fus;i++) L.thread.push({ dir:'out', from: L.owner_email, subject:'Re: ' + introSubject(prog, company), at: ago(Math.max(lastDays, 0) + (fus - i) * 8), text:'Follow-up ' + i + ' sent in the same thread.' });
    }
    return L;
  });
  const byKey = k => leads.find(l => l.key === k);
  const replies = SEED_REPLIES.map(([k, from, snippet, d]) => {
    const L = byKey(k);
    const R = { id: uid(), lead_id: L.id, company: L.company.name, from_addr: from, snippet, received_at: ago(d) };
    L.thread.push({ dir:'in', from, subject:'Re: ' + introSubject(L.company.matched_programme, L.company.name), at: R.received_at, text: snippet });
    return R;
  });
  S = {
    v: 2, user: null, leads, replies, drafts: [], proposals: [],
    knowledge: SEED_KNOWLEDGE.map(k => Object.assign({ id: uid(), created_at: ago(40) }, k)),
    aiToday: 0.412, aiMonth: 6.84, mcaImported: MCA_RECORDS.length
  };
  // A few drafts waiting in the queue
  ['nor','byt','aur'].forEach((k, i) => { const L = byKey(k); const d = buildDraft(L, i === 2 ? 'ravi@' + ORG.domain : L.owner_email); S.drafts.push(d); });
  const har = byKey('har'); S.drafts.push(buildDraft(har, har.owner_email));
  // Two proposals already built
  S.proposals.push(buildProposal(byKey('gre'), 'plate', '12 months', 'Rs 25 lakh', 'focus on three districts', 'asha@' + ORG.domain, 'sent', 6));
  S.proposals.push(buildProposal(byKey('riv'), 'city', '18 months', '', '', 'asha@' + ORG.domain, 'draft', 1));
}

function save(){ try{ localStorage.setItem(STORE_KEY, JSON.stringify(S)); }catch(e){} }
function load(){
  try{ const raw = localStorage.getItem(STORE_KEY); if(raw){ const o = JSON.parse(raw); if(o && o.v === 2){ S = o; return; } } }catch(e){}
  seed(); save();
}

/* ---------------- fit scoring (transparent rules) ---------------- */
function scoreAlignment(c){
  const hay = [c.csr_focus, c.company_note, c.sector, c.mca_sectors].filter(Boolean).join(' ').toLowerCase();
  if(!hay.trim()) return { programme:'general', score:0, matched:[], breakdown:{theme:0,scheduleVii:0,evidence:0,capacity:0}, reason:'No CSR information yet. Add their CSR focus or run CSR Research.' };
  let best = null;
  for(const [pid, themes] of Object.entries(PROGRAMME_THEMES)){
    const matched = themes.filter(t => hay.includes(t));
    if(!matched.length) continue;
    const theme = Math.min(matched.length * 18, 50);
    const scheduleVii = 20;
    let evidence = 0;
    if(c.company_note) evidence += 8;
    if(c.mca_sectors) evidence += 12; else if(c.csr_focus) evidence += 6;
    evidence = Math.min(evidence, 20);
    const spent = Number(c.csr_spent) || 0;
    const capacity = spent >= 1e8 ? 10 : spent >= 1e7 ? 8 : spent >= 1e6 ? 5 : spent > 0 ? 2 : 0;
    const score = Math.min(theme + scheduleVii + evidence + capacity, 100);
    if(!best || score > best.score) best = { programme: pid, score, matched, breakdown: { theme, scheduleVii, evidence, capacity } };
  }
  if(!best) return { programme:'general', score:25, matched:[], breakdown:{theme:0,scheduleVii:10,evidence:10,capacity:5}, reason:'No specific theme match, so the general introduction is the safest start.' };
  const parts = [`Their CSR mentions ${best.matched.slice(0,3).join(', ')}, which maps to ${PROGRAMS[best.programme]}.`,
    `Schedule VII: ${PROGRAMME_INFO[best.programme].clause}.`];
  if(c.mca_sectors) parts.push('Their MCA filings confirm actual spending in this area.');
  else if(c.company_note) parts.push('Based on their own published CSR information.');
  const spent = Number(c.csr_spent) || 0;
  if(spent >= 1e7) parts.push(`They deployed Rs ${(spent/1e7).toFixed(1)} crore in CSR, so budget is not a constraint.`);
  best.reason = parts.join(' ');
  return best;
}
function applyScore(c){
  const r = scoreAlignment(c);
  c.alignment_score = r.score / 100; c.alignment_reason = r.reason; c.alignment_breakdown = r.breakdown;
  c.matched_programme = r.programme; c.matched_themes = r.matched;
  return r;
}
function band(score){
  if(score >= 75) return 'Strong fit, worth prioritising.';
  if(score >= 50) return 'Good fit, worth approaching.';
  if(score >= 25) return 'Possible fit, check their current priorities first.';
  return 'Weak fit on what we know. Research them before spending effort.';
}
function fitBadge(L){
  const c = L.company; if(c.alignment_score == null) return '';
  const pct = Math.round(c.alignment_score * 100);
  const cls = pct >= 75 ? 'fit-high' : pct >= 50 ? 'fit-mid' : 'fit-low';
  const lbl = pct >= 75 ? 'Strong fit' : pct >= 50 ? 'Good fit' : 'Low fit';
  return `<span class="fit ${cls}" data-why="${L.id}" title="${esc(lbl)} (${pct}%): ${esc(c.alignment_reason||'')}">${pct}</span>`;
}

/* ---------------- email drafting ---------------- */
function senderOf(email){ const t = TEAM.find(x => x.email === email) || TEAM[0]; return { name: t.name + ' (sample)', title: t.title, org: ORG.name, email: t.email }; }
function introSubject(prog, company){ return `${PROGRAMS[prog] || PROGRAMS.general} and ${company}: a CSR partnership idea`; }
function progFor(L){ return L.program_id || L.company.matched_programme || 'general'; }
function firstName(n){ return (n||'').replace(/^Dr\s+/, 'Dr ').split(' ').slice(0, n && n.startsWith('Dr ') ? 2 : 1).join(' '); }

function buildDraft(L, senderEmail){
  const c = L.company, p = progFor(L), PI = PROGRAMME_INFO[p];
  const n = L.stage === 'new' ? 0 : (L.followups_sent || 0) + 1;
  const kind = n === 0 ? 'intro' : 'follow-up ' + n;
  const focus = c.csr_focus || 'community health';
  let paragraphs, highlights = [], bandTxt = null;
  if(n === 0){
    paragraphs = [
      c.company_note ? `${c.company_note} That commitment to ${focus.split(',')[0]} is why I am writing to you.` : `I have been following ${c.name}'s CSR work on ${focus}, and I think there is a strong fit with what we do.`,
      `I work on partnerships at ${ORG.name}. ${PI.pitch}`,
      `${PROGRAMS[p]} fits your focus on ${focus}. Here is what a partnership would cover:`
    ];
    highlights = PI.highlights; bandTxt = PI.band;
  } else if(n === 1){
    paragraphs = [`I wanted to follow up on my note about ${PROGRAMS[p]}. I know CSR teams are busy at this time of year, so I will keep this short.`,
      `If a partnership in ${focus.split(',')[0]} is on your plans for next year, I would be glad to share a two-page concept note shaped around your priorities.`];
  } else if(n === 2){
    paragraphs = [`One result I thought you might find useful: ${PI.band.replace(/\*\*/g,'')}`,
      `We measure every programme with a baseline and an endline, so a partner can report clear results to its CSR committee. Would a short call help?`];
  } else {
    paragraphs = [`I will not keep filling your inbox, so this is my last note for now.`,
      `If ${PROGRAMS[p]} becomes relevant for ${c.name} later, just reply to this email and I will pick it up from here.`];
  }
  const ask = n === 0 ? 'Would you be open to a 20-minute call in the next two weeks? I can share a short concept note before we speak.' : null;
  const sender = senderOf(senderEmail || L.owner_email);
  const body_html = renderEmailHtml({ recipient: firstName(L.name), paragraphs, highlights, band: bandTxt, ask, sender });
  setAI(0.012 + Math.random() * 0.01);
  return { id: uid(), lead_id: L.id, company: c.name, program_id: p, kind, subject: n === 0 ? introSubject(p, c.name) : 'Re: ' + introSubject(p, c.name),
    body_html, created_by: senderEmail || L.owner_email, created_at: new Date().toISOString(), approved: false };
}

function renderEmailHtml({ recipient, paragraphs = [], highlights = [], band = null, ask = null, sender }){
  const P = t => `<p style="margin:0 0 14px;">${esc(t)}</p>`;
  const arrows = highlights.length ? `<div style="margin:2px 0 16px;">${highlights.map(h => `<div style="margin:0 0 8px;padding-left:22px;position:relative;font-size:14px;line-height:1.5;color:#333;"><span style="position:absolute;left:0;top:0;color:#1f5d55;font-weight:bold;">&rarr;</span>${esc(h)}</div>`).join('')}</div>` : '';
  const bandHtml = band ? `<div style="background:#eef6f3;border:1px solid #d5e8e1;border-left:3px solid #d9a63a;border-radius:4px;padding:11px 15px;font-size:13.5px;line-height:1.55;color:#33443f;margin:0 0 16px;">${esc(band).replace(/\*\*(.+?)\*\*/g,'<strong style="color:#143f3a;">$1</strong>')}</div>` : '';
  return `<!DOCTYPE html><html><body style="margin:0;background:#eef2f0;font-family:-apple-system,'Segoe UI',Roboto,Arial,sans-serif;">
<div style="padding:18px 0;"><div style="max-width:680px;margin:0 auto;background:#fff;border:1px solid #dbe5e1;border-radius:8px;overflow:hidden;">
<div style="height:5px;background:linear-gradient(90deg,#143f3a,#1f5d55 55%,#d9a63a);"></div>
<div style="padding:24px 28px;font-size:15px;line-height:1.65;color:#222;">
<div style="font-family:Georgia,serif;font-size:20px;font-weight:bold;color:#143f3a;">Healthy <span style="color:#1f5d55;">Futures</span> <span style="font-family:Arial;font-size:10px;letter-spacing:2px;color:#5c6b66;">TRUST</span></div>
<div style="height:14px;"></div>
<p style="margin:0 0 14px;">Hi ${esc(recipient || 'there')},</p>
${paragraphs.map(P).join('')}
${arrows}${bandHtml}
${ask ? P(ask) : ''}
<p style="margin:0 0 18px;font-size:13px;color:#555;"><strong style="color:#143f3a;">CSR-ready:</strong> ${esc(ORG.name)} holds valid <strong>80G, 12A, CSR-1 and FCRA</strong> registrations and delivers programmes under <strong>Schedule VII</strong> of the Companies Act. <span style="color:#999;">(Sample NGO for the demo.)</span></p>
<div style="margin:0 0 20px;"><a href="#" style="display:inline-block;background:#1f5d55;color:#fff;border-radius:22px;padding:10px 24px;font-size:13px;font-weight:bold;text-decoration:none;">Explore our programmes</a></div>
<div style="border-top:1px solid #eee;margin:0 0 14px;"></div>
<p style="margin:0 0 3px;">Warm regards,</p>
<p style="margin:0;font-weight:bold;color:#143f3a;">${esc(sender.name)}</p>
<p style="margin:2px 0 0;color:#555;font-size:13px;">${esc(sender.title)}</p>
<p style="margin:0;color:#555;font-size:13px;font-weight:bold;">${esc(sender.org)}</p>
<p style="margin:6px 0 0;color:#555;font-size:13px;">${esc(sender.email)} &nbsp;|&nbsp; example.org</p>
<p style="margin:18px 0 0;color:#aaa;font-size:11px;">If you would prefer not to hear from me, just reply "unsubscribe".</p>
</div></div></div></body></html>`;
}

/* ---------------- proposals ---------------- */
function buildProposal(L, p, duration, budgetNote, customAsk, createdBy, status, daysAgo){
  const c = L.company, PI = PROGRAMME_INFO[p], name = c.name, focus = c.csr_focus || 'community health', poss = name + (/s$/i.test(name) ? "'" : "'s");
  const used = S ? S.knowledge.filter(k => k.programme === p || k.doc_type === 'annual_report').map(k => k.title) : ['Annual Report 2025'];
  const d = {
    title: `${PROGRAMS[p]} with ${name}: ${PI.headline}`,
    executive_summary: `${ORG.name} proposes a partnership with ${name} to run ${PROGRAMS[p]} over ${duration}. ${PI.pitch} The work builds on ${poss} CSR focus on ${focus}${customAsk ? ', with a ' + customAsk : ''}. Every activity has a baseline and an endline, so ${name} can report clear results to its CSR committee.`,
    the_problem: `In the communities where we plan to work, our baseline surveys show high intake of oil, salt and sugar, low daily activity and late detection of diabetes and high blood pressure. These are not new findings; published studies and our own past programmes point the same way, so this proposal builds on what has already worked rather than starting over.`,
    our_solution: `${PI.pitch} ${PI.facts.join('. ')}.`,
    why_this_company: `${c.company_note || name + ' already invests in ' + focus + '.'} ${PROGRAMS[p]} adds a prevention layer to that work and gives ${name} measurable health results it can show to employees, shareholders and the communities it serves.`,
    what_we_will_do: ['Run a baseline survey before any activity starts', ...PI.facts.slice(0, 3), 'Share quarterly progress reports in the CSR format ' + name + ' uses', 'Run an endline survey and share a final impact report'],
    expected_outcomes: PI.outcomes.concat(['A clear before-and-after comparison for every indicator']),
    measurement: `Baseline and endline surveys on the same indicators, monthly activity tracking from our field tools, and spot checks by the programme team. ${name} gets a quarterly dashboard and a final report.`,
    budget_structure: budgetNote ? `Indicative budget of ${budgetNote} over ${duration}: about 55% programme delivery, 20% field staff, 10% monitoring and evaluation, 8% materials and 7% administration.` : `Budget split across programme delivery, field staff, monitoring and evaluation, materials and administration. Figures to be agreed after a scoping call.`,
    schedule_vii: `This falls under Schedule VII of the Companies Act: ${PI.clause}.`,
    about: `${ORG.name} is a sample nonprofit used in this demo. In the real system, this section is filled from the Knowledge Hub documents, so figures come from verified material.`
  };
  const h2 = t => `<h2 style="font-family:Georgia,serif;font-size:14.5px;color:#143f3a;margin:24px 0 9px;padding-bottom:6px;border-bottom:2px solid #d9a63a;text-transform:uppercase;letter-spacing:.5px">${esc(t)}</h2>`;
  const p_ = t => `<p style="margin:0 0 12px;line-height:1.65;font-size:14px">${esc(t)}</p>`;
  const ul = a => `<ul style="font-size:14px;padding-left:20px">${a.map(i => `<li style="margin-bottom:6px;line-height:1.55">${esc(i)}</li>`).join('')}</ul>`;
  const sender = senderOf(createdBy);
  const body_html = `<!DOCTYPE html><html><body style="margin:0;background:#fff"><div style="font-family:-apple-system,'Segoe UI',Arial,sans-serif;color:#222;max-width:780px;margin:0 auto;padding:30px">
<div style="border-bottom:4px solid #1f5d55;padding-bottom:14px;margin-bottom:22px"><div style="font-family:Georgia,serif;font-size:21px;font-weight:bold;color:#143f3a">Healthy <span style="color:#1f5d55">Futures</span> <span style="font-family:Arial;font-size:10px;letter-spacing:2px">TRUST</span></div><div style="font-size:12px;color:#666;margin-top:3px">${esc(ORG.tagline)}</div></div>
<div style="background:#eef6f3;border-left:4px solid #d9a63a;padding:14px 18px;margin-bottom:20px"><div style="font-size:11px;color:#777;text-transform:uppercase;letter-spacing:1px">Concept note prepared for</div><div style="font-size:19px;font-weight:bold;color:#143f3a;margin:4px 0">${esc(name)}</div><div style="font-size:13px;color:#555">${esc(PROGRAMS[p])} &nbsp;·&nbsp; ${esc(duration)}</div></div>
<h1 style="font-family:Georgia,serif;font-size:20px;color:#143f3a;margin:0 0 14px">${esc(d.title)}</h1>
${p_(d.executive_summary)}${h2('The problem')}${p_(d.the_problem)}${h2('Our solution')}${p_(d.our_solution)}${h2('Why ' + name)}${p_(d.why_this_company)}
${h2('What we will do')}${ul(d.what_we_will_do)}${h2('Expected outcomes')}${ul(d.expected_outcomes)}${h2('Measurement and reporting')}${p_(d.measurement)}
${h2('Budget structure')}${p_(d.budget_structure)}${h2('Schedule VII alignment')}${p_(d.schedule_vii)}${h2('About ' + ORG.name)}${p_(d.about)}
<div style="background:#eef6f3;border:1px solid #d5e8e1;border-radius:6px;padding:12px 16px;margin:20px 0;font-size:13px"><b style="color:#143f3a">Compliance:</b> holds valid <b>80G, 12A, CSR-1 and FCRA</b> registrations and delivers programmes under <b>Schedule VII</b>. (Sample NGO.)</div>
<div style="border-top:2px solid #eee;margin-top:22px;padding-top:14px;font-size:13px;color:#444"><div style="font-weight:bold;color:#143f3a;font-size:15px">${esc(sender.name)}</div><div>${esc(sender.title)}</div><div style="font-weight:bold">${esc(ORG.name)}</div></div>
<p style="font-size:11px;color:#999;margin-top:18px">Drew on Knowledge Hub: ${esc(used.join(', ') || 'none')}</p>
</div></body></html>`;
  const body_text = [d.title, '', d.executive_summary, '', 'THE PROBLEM', d.the_problem, '', 'OUR SOLUTION', d.our_solution, '', 'WHY ' + name.toUpperCase(), d.why_this_company, '',
    'WHAT WE WILL DO', ...d.what_we_will_do.map(x => '- ' + x), '', 'EXPECTED OUTCOMES', ...d.expected_outcomes.map(x => '- ' + x), '', 'MEASUREMENT', d.measurement, '', 'BUDGET', d.budget_structure, '', 'SCHEDULE VII', d.schedule_vii].join('\n');
  return { id: uid(), lead_id: L.id, company: name, program_id: p, title: d.title, body_html, body_text, duration, budget_note: budgetNote, status: status || 'draft', created_by: createdBy, created_at: ago(daysAgo || 0), knowledge_used: used };
}

/* ---------------- helpers ---------------- */
function setAI(usd){ if(!S) return; S.aiToday = Math.min(AI_CAP, S.aiToday + usd); S.aiMonth += usd; }
function toast(m, ok = true){ document.querySelectorAll('.toast').forEach(x => x.remove()); const t = document.createElement('div'); t.className = 'toast' + (ok ? '' : ' bad'); t.textContent = m; document.body.appendChild(t); setTimeout(() => t.remove(), 3400); }
function modal(html, wide){ modalRoot.innerHTML = `<div class="modal-bg"><div class="modal" ${wide ? 'style="width:min(900px,100%)"' : ''}>${html}</div></div>`;
  modalRoot.querySelector('.modal-bg').addEventListener('click', e => { if(e.target.classList.contains('modal-bg')) closeModal(); }); }
function closeModal(){ modalRoot.innerHTML = ''; }
function askConfirm(msg, yesLabel = 'Yes, go ahead'){
  return new Promise(res => {
    modal(`<h3>Please confirm</h3><p style="font-size:14px;line-height:1.55">${esc(msg)}</p><div class="modal-actions"><button class="btn btn-line" id="cf-no">Cancel</button><button class="btn btn-danger" id="cf-yes">${esc(yesLabel)}</button></div>`);
    $('cf-no').onclick = () => { closeModal(); res(false); };
    $('cf-yes').onclick = () => { closeModal(); res(true); };
  });
}
function daysSince(ts){
  if(!ts) return { label:'—', cls:'muted', days:null };
  const d = Math.floor((Date.now() - new Date(ts)) / DAY);
  const label = d <= 0 ? 'today' : d === 1 ? 'yesterday' : d + ' days ago';
  return { label, cls: d >= 10 ? 'overdue-red' : d >= 6 ? 'overdue-amber' : 'muted', days: d };
}
function inr(n){ if(!n && n !== 0) return '-'; if(n >= 1e7) return 'Rs ' + (n/1e7).toFixed(2) + ' Cr'; if(n >= 1e5) return 'Rs ' + (n/1e5).toFixed(1) + ' L'; return 'Rs ' + Number(n).toLocaleString('en-IN'); }
function fmtDate(ts){ return ts ? new Date(ts).toLocaleDateString('en-IN', { day:'numeric', month:'short' }) : ''; }
function csrTimingCue(){ const m = new Date().getMonth();
  if(m <= 2) return { hot:true, msg:'Q4 CSR window (Jan to Mar): budgets close 31 March, the best time to pitch.' };
  if(m >= 10) return { hot:false, msg:'Pre-Q4: a good time to warm up leads before the January to March spend rush.' };
  return null; }
function thinking(msg){ return `<div class="thinking"><span class="spinner"></span>${esc(msg)}</div>`; }
function leadById(id){ return S.leads.find(l => l.id === id); }
function programmeOptions(sel, withAuto){ return (withAuto ? '<option value="">Auto (from CSR focus)</option>' : '') + Object.entries(PROGRAMS).map(([k,v]) => `<option value="${k}" ${sel === k ? 'selected' : ''}>${esc(v)}</option>`).join(''); }

function summary(){
  const byStage = {}, byProgram = {}, bySector = {}, byOwner = {};
  S.leads.forEach(l => {
    const st = l.bounced ? 'bounced' : l.stage; byStage[st] = (byStage[st] || 0) + 1;
    const p = progFor(l); byProgram[p] = (byProgram[p] || 0) + 1;
    const s = l.company.sector || 'Other'; bySector[s] = (bySector[s] || 0) + 1;
    if(l.owner_email) byOwner[l.owner_email] = (byOwner[l.owner_email] || 0) + 1;
  });
  return { byStage, byProgram, bySector, byOwner };
}
function renderStrip(){ const s = summary().byStage;
  stripEl.innerHTML = STAGES.map(st => `<div class="stat-cell"><div class="n">${s[st] || 0}</div><div class="l"><span class="dot dot-${st}"></span>${STAGE_LABEL[st]}</div></div>`).join(''); }
function renderSide(){
  const pct = Math.round(S.aiToday / AI_CAP * 100);
  $('cost-box').innerHTML = `<div class="cost-label">AI spend today</div><div class="cost-amount">$${S.aiToday.toFixed(3)} <span>/ $${AI_CAP.toFixed(2)} cap</span></div><div class="cost-bar"><div class="cost-fill" style="width:${pct}%"></div></div><div class="cost-month">This month: $${S.aiMonth.toFixed(2)}</div>`;
  const u = TEAM.find(t => t.email === (S.user || {}).email) || TEAM[0];
  $('user-box').innerHTML = `Signed in as <b>${esc(u.name)}</b><br><span>${esc(u.role)}</span> · <a id="sign-out">Sign out</a>`;
  $('sign-out').onclick = () => { S.user = null; save(); $('login-screen').classList.remove('hidden'); };
  $('nc-drafts').textContent = S.drafts.length || '';
  $('nc-replies').textContent = S.replies.length || '';
}

/* ---------------- views ---------------- */
let current = 'leads';
const TITLES = { leads:'All Leads', pipeline:'Draft Queue', replies:'Replies', dashboard:'Dashboard', mca:'CSR Data (MCA)', research:'CSR Research', funding:'Grants & RFPs', proposals:'Proposals', knowledge:'Knowledge Hub', test:'Test Email' };
function go(view){
  current = view;
  document.querySelectorAll('.nav-item').forEach(b => b.classList.toggle('active', b.dataset.view === view));
  titleEl.textContent = TITLES[view]; actionsEl.innerHTML = ''; stripEl.innerHTML = ''; root.innerHTML = '';
  const bb = $('bulk-bar'); if(bb) bb.remove();
  VIEWS[view](); renderSide(); save();
  window.scrollTo(0, 0);
}

const VIEWS = {
  leads(){
    actionsEl.innerHTML = `<input id="q" class="search-box" placeholder="Search leads...">
      <select id="f-sector" class="stage-sel"><option value="">All sectors</option></select>
      <select id="f-stage" class="stage-sel"><option value="">All stages</option>${STAGES.map(s => `<option value="${s}">${STAGE_LABEL[s]}</option>`).join('')}</select>
      <select id="f-owner" class="stage-sel"><option value="">Everyone</option><option value="__me">My leads</option>${TEAM.map(t => `<option value="${t.email}">${t.name}</option>`).join('')}</select>
      <select id="f-sort" class="stage-sel" title="How to order the list"><option value="priority">Sort: Priority</option><option value="fit">Sort: Best fit</option><option value="stale">Sort: Most overdue</option></select>
      <button class="btn btn-line" id="tmpl">CSV template</button>
      <button class="btn btn-ghost" id="imp">Import CSV</button>
      <button class="btn btn-primary" id="add">+ Add lead</button>`;
    $('imp').onclick = importModal; $('tmpl').onclick = downloadTemplate; $('add').onclick = () => addLeadModal();
    renderStrip();
    const secs = [...new Set(S.leads.map(l => l.company.sector).filter(Boolean))].sort();
    secs.forEach(s => { const o = document.createElement('option'); o.value = s; o.textContent = s; $('f-sector').appendChild(o); });
    const cue = csrTimingCue();
    const draw = () => {
      const q = val('q').toLowerCase(), sec = $('f-sector').value, st = $('f-stage').value; let own = $('f-owner').value;
      if(own === '__me') own = (S.user || {}).email;
      const list = S.leads.filter(l => {
        const c = l.company;
        if(sec && c.sector !== sec) return false;
        if(st && (l.bounced ? 'bounced' : l.stage) !== st) return false;
        if(own && l.owner_email !== own) return false;
        if(q && !`${l.name} ${l.email} ${c.name} ${c.sector} ${c.csr_focus}`.toLowerCase().includes(q)) return false;
        return true;
      });
      const ranked = rankLeads(list, $('f-sort').value);
      root.innerHTML = (cue ? `<div class="csr-cue ${cue.hot ? 'csr-cue-hot' : ''}">${esc(cue.msg)}</div>` : '') + (ranked.length ? `<div class="panel" style="padding:0"><div class="tablewrap"><table>
        <thead><tr><th style="width:30px"><input type="checkbox" id="sel-all" title="Select all"></th><th>Name</th><th>Company</th><th>Sector</th><th>CSR focus</th><th>Programme</th><th>Stage</th><th>Last contacted</th><th>FU</th><th>Auto-FU</th><th>Added by</th><th></th></tr></thead>
        <tbody>${ranked.map(rowFor).join('')}</tbody></table></div>
        <div class="muted" style="padding:10px 14px;font-size:12px">Showing ${ranked.length} of ${S.leads.length}. Fit score: click the number to see why. New leads stay on top until their first email goes out.</div></div>` : '<div class="empty">No leads match those filters.</div>');
      wireRows();
    };
    ['q'].forEach(id => $(id).oninput = draw);
    ['f-sector','f-stage','f-owner','f-sort'].forEach(id => $(id).onchange = draw);
    draw();
  },

  pipeline(){
    const list = S.drafts;
    actionsEl.innerHTML = `<button class="btn btn-line" id="run-fu" title="What the daily follow-up job does">Run follow-up check</button>` + (list.length ? `<span class="muted" style="font-size:13px">${list.length} draft(s)</span>
      <button class="btn btn-line" id="delall">Delete all</button><button class="btn btn-primary" id="appr">Approve all for auto-send</button>` : '');
    $('run-fu').onclick = runFollowupCheck;
    if(list.length){
      $('appr').onclick = async () => { if(!await askConfirm(`Approve all ${list.length} drafts? The auto-send job sends approved drafts within the daily sending cap.`, 'Approve all')) return;
        list.forEach(d => d.approved = true); toast(`${list.length} approved. In the live system, auto-send picks them up on its next run.`); go('pipeline'); };
      $('delall').onclick = async () => { if(!await askConfirm(`Delete all ${list.length} drafts? They will not be sent.`, 'Delete all')) return; S.drafts = []; toast('All drafts deleted.'); go('pipeline'); };
    }
    if(!list.length){ root.innerHTML = '<div class="empty">No drafts waiting. Click <b>Draft intro</b> on a lead in All Leads, or run the follow-up check.</div>'; return; }
    root.innerHTML = `<div class="panel" style="padding:0"><div class="tablewrap"><table>
      <thead><tr><th>Company</th><th>Programme</th><th>Type</th><th>Subject</th><th>Drafted by</th><th>Status</th><th></th></tr></thead>
      <tbody>${list.map(e => `<tr><td><b>${esc(e.company)}</b></td><td>${esc(PROGRAMS[e.program_id] || '')}</td><td>${esc(e.kind)}</td><td>${esc(e.subject)}</td>
        <td><span class="owner-chip">${esc(ownerLabel(e.created_by))}</span></td><td>${e.approved ? '<span class="pill sent">approved</span>' : '<span class="pill">draft</span>'}</td>
        <td class="row-actions"><button class="icon-btn" data-open="${e.id}">Review &amp; send</button><button class="icon-btn danger" data-deldraft="${e.id}" title="Delete draft">✕</button></td></tr>`).join('')}</tbody></table></div></div>
      <p class="muted" style="font-size:12.5px">Nothing goes out without a person reviewing it. Follow-ups are drafted on day ${FU_DAYS.join(', ')} after the first email, at most three, and stop as soon as the company replies.</p>`;
    root.querySelectorAll('[data-open]').forEach(b => b.onclick = () => reviewEmail(S.drafts.find(x => x.id === b.dataset.open)));
    root.querySelectorAll('[data-deldraft]').forEach(b => b.onclick = async () => { if(!await askConfirm('Delete this draft? It will not be sent.', 'Delete')) return; S.drafts = S.drafts.filter(d => d.id !== b.dataset.deldraft); toast('Draft deleted.'); go('pipeline'); });
  },

  replies(){
    actionsEl.innerHTML = `<button class="btn btn-primary" id="poll">Check inboxes now</button>`;
    $('poll').onclick = pollReplies;
    const list = [...S.replies].sort((a,b) => new Date(b.received_at) - new Date(a.received_at));
    if(!list.length){ root.innerHTML = '<div class="empty">No replies yet. In the live system a job checks each person\'s Gmail every 30 minutes.</div>'; return; }
    root.innerHTML = `<div class="panel" style="padding:0"><div class="tablewrap"><table><thead><tr><th>Company</th><th>From</th><th>Snippet</th><th>Received</th><th></th></tr></thead>
      <tbody>${list.map(r => `<tr><td><b>${esc(r.company)}</b></td><td class="lead-email">${esc(r.from_addr)}</td><td>${esc(r.snippet.slice(0, 110))}${r.snippet.length > 110 ? '…' : ''}</td><td class="muted">${fmtDate(r.received_at)}</td>
      <td class="row-actions"><button class="icon-btn" data-thread="${r.lead_id}">Open thread</button></td></tr>`).join('')}</tbody></table></div></div>
      <p class="muted" style="font-size:12.5px">When a reply arrives, the lead moves to Replied and its automatic follow-ups stop.</p>`;
    root.querySelectorAll('[data-thread]').forEach(b => b.onclick = () => threadModal(leadById(b.dataset.thread)));
  },

  dashboard(){
    renderStrip();
    const s = summary();
    const bars = (obj, map) => { const e = Object.entries(obj).sort((a,b) => b[1]-a[1]); const max = Math.max(1, ...e.map(x => x[1]));
      return e.map(([k,v]) => `<div class="bar-row"><span>${esc(map ? map(k) : k)}</span><div class="bar-track"><div class="bar-fill" style="width:${v/max*100}%"></div></div><span class="bar-count">${v}</span></div>`).join('') || '<p class="muted">No data yet.</p>'; };
    const contacted = S.leads.filter(l => l.last_contacted_at).length;
    const replied = S.leads.filter(l => l.stage === 'replied' || l.stage === 'closed').length;
    const due = S.leads.filter(l => isFollowupDue(l));
    const strong = S.leads.filter(l => (l.company.alignment_score || 0) >= .75 && l.stage === 'new');
    root.innerHTML = `<div class="kpis">
      <div class="kpi"><div class="n">${S.leads.length}</div><div class="l">Companies in the pipeline</div></div>
      <div class="kpi"><div class="n">${contacted}</div><div class="l">Contacted so far</div></div>
      <div class="kpi"><div class="n">${contacted ? Math.round(replied / contacted * 100) : 0}%</div><div class="l">Reply rate</div></div>
      <div class="kpi"><div class="n">${due.length}</div><div class="l">Follow-ups due now</div></div>
      <div class="kpi"><div class="n">${S.proposals.length}</div><div class="l">Concept notes built</div></div></div>
      <div class="dash-grid">
      <div class="panel"><h2>Leads by team member</h2>${bars(s.byOwner, ownerLabel)}</div>
      <div class="panel"><h2>Leads by programme</h2>${bars(s.byProgram, k => PROGRAMS[k] || k)}</div>
      <div class="panel"><h2>Leads by sector</h2>${bars(s.bySector)}</div>
      <div class="panel"><h2>Strong-fit companies not yet contacted</h2>${strong.length ? strong.map(l => `<div class="bar-row" style="grid-template-columns:1fr auto"><span><b>${esc(l.company.name)}</b> <span class="muted">· ${esc(PROGRAMS[progFor(l)])}</span></span>${fitBadge(l)}</div>`).join('') : '<p class="muted">None right now.</p>'}</div>
      </div>`;
    root.querySelectorAll('[data-why]').forEach(b => b.onclick = () => whyModal(leadById(b.dataset.why)));
  },

  mca(){
    const recs = MCA_RECORDS.map(r => ({ company_name: r[0], development_sector: r[1], state: r[2], csr_spent: r[3], csr_unspent: r[4], project_name: r[5] }));
    const totals = {}; recs.forEach(r => r.development_sector.split(',').map(x => x.trim()).forEach(sct => totals[sct] = (totals[sct] || 0) + r.csr_spent / r.development_sector.split(',').length));
    const top = Object.entries(totals).sort((a,b) => b[1]-a[1]).slice(0, 7);
    root.innerHTML = `<div class="panel"><h2>MCA CSR spending data</h2>
        <p class="muted">Companies file their actual CSR spending with the Ministry of Corporate Affairs. This is statutory data, not marketing claims, so it shows what a company really funds. Upload the MCA Excel or CSV once, then search it.</p>
        <p><b>${S.mcaImported.toLocaleString('en-IN')}</b> records loaded <span class="muted">(sample records in this demo)</span>.</p>
        <div class="row" style="align-items:center"><input type="file" id="mca-file" accept=".xlsx,.xls,.csv"><button class="btn btn-primary" id="mca-go" disabled>Import this file</button></div>
        <div id="mca-imp" class="muted" style="font-size:13px;margin-top:8px"></div></div>
      <div class="panel"><h2>Find the best companies to approach</h2>
        <p class="muted">Ranked by how well their actual spending matches one of our programmes. Companies with unspent CSR obligations rank higher, since they are legally required to deploy those funds.</p>
        <div class="row"><div class="field"><label>Programme fit</label><select id="mp-prog"><option value="">Any programme</option>${programmeOptions('', false)}</select></div>
        <div class="field"><label>How many</label><select id="mp-limit"><option>10</option><option selected>15</option><option>25</option></select></div></div>
        <button class="btn btn-primary" id="mp-go">Show best prospects</button><div id="mp-out" style="margin-top:14px"></div></div>
      <div class="panel"><h2>Search all records</h2>
        <div class="row"><div class="field"><label>Company name</label><input id="ms-q" placeholder="e.g. Orbit"></div><div class="field"><label>Sector contains</label><input id="ms-sector" placeholder="e.g. Health"></div></div>
        <div class="row"><div class="field"><label>State</label><input id="ms-state" placeholder="e.g. Karnataka"></div><div class="field"><label>Minimum spent (Rs)</label><input id="ms-min" placeholder="e.g. 50000000"></div></div>
        <label style="font-size:13px"><input type="checkbox" id="ms-unspent"> Only companies with unspent CSR funds</label>
        <div style="margin-top:12px"><button class="btn btn-primary" id="ms-go">Search</button></div><div id="ms-out" style="margin-top:14px"></div></div>
      <div class="panel"><h2>Where CSR money goes (in this data)</h2>${top.map(([s, t]) => `<div class="bar-row"><span>${esc(s)}</span><div class="bar-track"><div class="bar-fill" style="width:${t/top[0][1]*100}%"></div></div><span class="bar-count">Rs ${(t/1e7).toFixed(1)} Cr</span></div>`).join('')}</div>`;
    $('mca-file').onchange = ev => { const f = ev.target.files[0]; if(!f) return;
      $('mca-imp').innerHTML = `<b>${esc(f.name)}</b> selected. In the live system this reads the file in your browser and uploads it in batches of 2,000 rows.`; $('mca-go').disabled = false; };
    $('mca-go').onclick = () => toast('Import is switched off in the demo. The sample records are already loaded.');
    $('mp-go').onclick = async () => { const out = $('mp-out'); out.innerHTML = thinking('Ranking companies…'); await sleep(500);
      const prog = $('mp-prog').value, lim = parseInt($('mp-limit').value, 10);
      const rows = recs.map(r => Object.assign({}, r, mcaMatch(r, prog))).filter(r => r.match_score > 0).sort((a,b) => b.match_score - a.match_score).slice(0, lim);
      out.innerHTML = rows.length ? mcaTable(rows, true) : '<p class="muted">No matches for that programme.</p>'; wireMca(rows); };
    $('ms-go').onclick = () => { const q = val('ms-q').toLowerCase(), sc = val('ms-sector').toLowerCase(), stt = val('ms-state').toLowerCase(), mn = parseFloat(val('ms-min')) || 0, un = $('ms-unspent').checked;
      const rows = recs.filter(r => (!q || r.company_name.toLowerCase().includes(q)) && (!sc || r.development_sector.toLowerCase().includes(sc)) && (!stt || r.state.toLowerCase().includes(stt)) && r.csr_spent >= mn && (!un || r.csr_unspent > 0))
        .map(r => Object.assign({}, r, mcaMatch(r, '')));
      $('ms-out').innerHTML = rows.length ? mcaTable(rows, false) : '<p class="muted">No records match those filters.</p>'; wireMca(rows); };
  },

  research(){
    root.innerHTML = `<div class="panel"><h2>Research a company's CSR</h2>
        <p class="muted">Searches the web for what this company actually funds, who to approach, and which of our programmes fits best. In the demo, results come from sample profiles. Try <b>Orbit Pharma Labs</b> or <b>Halcyon Chemicals</b>, or any name.</p>
        <div class="row"><div class="field" style="flex:2"><label>Company name</label><input id="rc-name" placeholder="e.g. Orbit Pharma Labs"></div><div class="field"><label>Website (optional)</label><input id="rc-site" placeholder="https://…"></div></div>
        <button class="btn btn-primary" id="rc-go">Research this company</button><div id="rc-out" style="margin-top:16px"></div></div>
      <div class="panel"><h2>Suggest companies to approach</h2>
        <p class="muted">Finds Indian companies whose CSR aligns with diabetes prevention, nutrition, school or workplace health.</p>
        <div class="row"><div class="field"><label>Sector (optional)</label><select id="rp-sector"><option value="">Any sector</option>${SECTORS.map(x => `<option>${esc(x)}</option>`).join('')}</select></div>
        <div class="field"><label>How many</label><select id="rp-limit"><option>5</option><option selected>10</option><option>15</option></select></div></div>
        <button class="btn btn-primary" id="rp-go">Find prospects</button><div id="rp-out" style="margin-top:16px"></div></div>`;
    $('rc-go').onclick = async () => {
      const name = val('rc-name'); if(!name){ toast('Enter a company name.', false); return; }
      const btn = $('rc-go'), out = $('rc-out'); btn.disabled = true; btn.textContent = 'Researching…';
      out.innerHTML = thinking('Searching public sources, reading CSR reports and MCA filings…'); await sleep(1600);
      const r = researchProfile(name); setAI(0.06);
      out.innerHTML = `<div class="research-card"><span class="conf conf-${r.confidence}">Confidence: ${r.confidence}</span><h3>${esc(r.display)}</h3><p>${esc(r.summary)}</p>
        <p><b>CSR focus:</b> ${esc(r.focus.join(', '))}</p>${r.past.length ? `<p><b>Past work found:</b></p><ul>${r.past.map(p => `<li>${esc(p)}</li>`).join('')}</ul>` : ''}
        <p><b>CSR spend:</b> ${esc(r.budget)}</p><p><b>Fit with our work:</b> ${esc(r.fit)}</p><p><b>Best programme:</b> ${esc(PROGRAMS[r.best])}</p><p><b>Who to approach:</b> ${esc(r.who)}</p>
        <div class="opener-box"><b>Suggested email opener</b><br>${esc(r.opener)}</div><p class="muted" style="font-size:12px">Sources: sample data in the demo. The live tool lists the pages it used.</p>
        <button class="btn btn-primary" id="rc-save">Save as lead</button></div>`;
      $('rc-save').onclick = () => addLeadModal({ company: r.display, website: val('rc-site'), csr_focus: r.focus.join(', '), company_note: r.opener, program_id: r.best, csr_spent: r.spent, mca_sectors: r.mca });
      btn.disabled = false; btn.textContent = 'Research this company'; renderSide();
    };
    $('rp-go').onclick = async () => {
      const btn = $('rp-go'), out = $('rp-out'), sec = $('rp-sector').value, lim = parseInt($('rp-limit').value, 10);
      btn.disabled = true; btn.textContent = 'Searching…'; out.innerHTML = thinking('Finding companies whose CSR fits our programmes…'); await sleep(1400); setAI(0.05);
      let list = SAMPLE_PROSPECTS.filter(p => !sec || p[1] === sec);
      const note = sec && !list.length ? 'No strong matches in that sector, so here are the best matches across sectors.' : 'Check each company\'s latest CSR report before reaching out.';
      if(!list.length) list = SAMPLE_PROSPECTS;
      list = list.slice(0, lim);
      out.innerHTML = `<div class="tablewrap"><table><thead><tr><th>Company</th><th>Sector</th><th>CSR focus</th><th>Why a fit</th><th></th></tr></thead><tbody>${list.map((p, i) => `<tr><td><b>${esc(p[0])}</b></td><td>${esc(p[1])}</td><td class="muted">${esc(p[2])}</td><td class="muted">${esc(p[3])}</td>
        <td><button class="icon-btn" data-prospect="${i}">${S.leads.some(l => l.company.name === p[0]) ? 'Added' : '+ Add'}</button></td></tr>`).join('')}</tbody></table></div><p class="muted" style="margin-top:10px;font-size:13px">${esc(note)}</p>`;
      out.querySelectorAll('[data-prospect]').forEach(b => b.onclick = () => { const p = list[+b.dataset.prospect]; if(S.leads.some(l => l.company.name === p[0])){ toast('Already in your leads.'); return; }
        const mca = MCA_RECORDS.find(r => r[0] === p[0]);
        addLeadQuick({ company: p[0], sector: p[1], csr_focus: p[2], company_note: '', csr_spent: mca ? mca[3] : null, mca_sectors: mca ? mca[1] : '' });
        b.textContent = 'Added'; toast(`${p[0]} added to leads. Add a contact email to start outreach.`); });
      btn.disabled = false; btn.textContent = 'Find prospects'; renderSide();
    };
  },

  funding(){
    root.innerHTML = `<div class="panel"><h2>Find grants, RFPs and CSR funding calls</h2>
      <p class="muted">Searches for current funding opportunities in health, nutrition and education, in India and abroad. The NGO holds FCRA, so foreign funding is possible. In the demo, every funder below is fictional.</p>
      <div class="row"><div class="field"><label>Theme</label><select id="fd-theme"><option value="">All (health, nutrition, education)</option><option value="ncd">Diabetes and NCD prevention</option><option value="school">School health and child nutrition</option><option value="women">Women, livelihoods and nutrition</option><option value="digital">Digital and mobile health</option></select></div>
      <div class="field"><label>Region</label><select id="fd-region"><option value="india">India</option><option value="">India and international</option><option value="international">International funders</option></select></div></div>
      <button class="btn btn-primary" id="fd-go">Search for funding</button><div id="fd-out" style="margin-top:16px"></div></div>`;
    $('fd-go').onclick = async () => {
      const btn = $('fd-go'), out = $('fd-out'), th = $('fd-theme').value, rg = $('fd-region').value;
      btn.disabled = true; btn.textContent = 'Searching…'; out.innerHTML = thinking('Searching funder sites and CSR portals for open calls…'); await sleep(1700); setAI(0.08);
      let list = FUNDING.filter(f => (!th || f.themes.includes(th)) && (!rg || f.region === rg));
      out.innerHTML = list.length ? list.map(o => `<div class="research-card"><span class="conf conf-${o.status === 'open' ? 'high' : 'medium'}">${esc(o.status)}</span><h3>${esc(o.title)}</h3><p class="muted">${esc(o.funder)}</p><p>${esc(o.what)}</p>
        <p><b>Amount:</b> ${esc(o.amount)} &nbsp;·&nbsp; <b>Deadline:</b> ${esc(o.deadline)}</p><p><b>Eligibility:</b> ${esc(o.elig)}</p><p><b>Fit for us:</b> ${esc(o.fit)}</p></div>`).join('')
        : '<p class="muted">No clear open calls for that combination. Try another theme or region.</p>';
      out.innerHTML += '<p class="muted" style="font-size:12px">Always verify deadlines and eligibility on the funder\'s own website before acting.</p>';
      btn.disabled = false; btn.textContent = 'Search for funding'; renderSide();
    };
  },

  proposals(){
    actionsEl.innerHTML = `<button class="btn btn-primary" id="pr-new">+ New proposal</button>`;
    $('pr-new').onclick = newProposalModal;
    const list = [...S.proposals].sort((a,b) => new Date(b.created_at) - new Date(a.created_at));
    root.innerHTML = list.length ? `<div class="panel" style="padding:0"><div class="tablewrap"><table><thead><tr><th>Company</th><th>Title</th><th>Programme</th><th>Status</th><th>Created</th><th></th></tr></thead>
      <tbody>${list.map(p => `<tr><td><b>${esc(p.company)}</b></td><td>${esc(p.title.slice(0, 60))}${p.title.length > 60 ? '…' : ''}</td><td>${esc(PROGRAMS[p.program_id])}</td><td><span class="pill ${esc(p.status)}">${esc(p.status)}</span></td><td class="muted">${fmtDate(p.created_at)}</td>
      <td class="row-actions"><button class="icon-btn" data-viewp="${p.id}">View</button><button class="icon-btn" data-editp="${p.id}" title="Edit">✎</button><button class="icon-btn danger" data-delp="${p.id}" title="Delete">✕</button></td></tr>`).join('')}</tbody></table></div></div>
      <p class="muted" style="font-size:12.5px">Each concept note is written for one company and one programme, and draws on the Knowledge Hub so figures come from real material.</p>`
      : '<div class="empty">No proposals yet. Click <b>+ New proposal</b> to build a concept note for a company.</div>';
    root.querySelectorAll('[data-viewp]').forEach(b => b.onclick = () => viewProposal(S.proposals.find(x => x.id === b.dataset.viewp)));
    root.querySelectorAll('[data-editp]').forEach(b => b.onclick = () => editProposal(S.proposals.find(x => x.id === b.dataset.editp)));
    root.querySelectorAll('[data-delp]').forEach(b => b.onclick = async () => { if(!await askConfirm('Delete this proposal?', 'Delete')) return; S.proposals = S.proposals.filter(p => p.id !== b.dataset.delp); toast('Deleted.'); go('proposals'); });
  },

  knowledge(){
    actionsEl.innerHTML = `<button class="btn btn-primary" id="kh-add">+ Add document</button>`;
    $('kh-add').onclick = () => knowledgeModal();
    const docs = S.knowledge;
    root.innerHTML = `<div class="panel"><h2>Knowledge Hub</h2><p class="muted" style="margin:0">Your own documents: annual reports, programme flyers, past proposals, policies. Proposals and emails draw on these, so they use real figures rather than approximations.</p></div>` +
      (docs.length ? `<div class="panel" style="padding:0"><div class="tablewrap"><table><thead><tr><th>Title</th><th>Type</th><th>Programme</th><th>Added</th><th></th></tr></thead>
      <tbody>${docs.map(d => `<tr><td><b>${esc(d.title)}</b>${d.source_note ? `<div class="muted" style="font-size:12px">${esc(d.source_note)}</div>` : ''}</td><td><span class="pill">${esc((d.doc_type || 'other').replace('_', ' '))}</span></td>
      <td class="muted">${esc(PROGRAMS[d.programme] || '-')}</td><td class="muted">${fmtDate(d.created_at)}</td>
      <td class="row-actions"><button class="icon-btn" data-viewk="${d.id}">View</button><button class="icon-btn" data-editk="${d.id}" title="Edit">✎</button><button class="icon-btn danger" data-delk="${d.id}" title="Remove">✕</button></td></tr>`).join('')}</tbody></table></div></div>`
      : '<div class="empty">No documents yet. Add your annual report or a programme flyer to start.</div>');
    root.querySelectorAll('[data-viewk]').forEach(b => b.onclick = () => { const d = S.knowledge.find(x => x.id === b.dataset.viewk);
      modal(`<h3>${esc(d.title)}</h3><p style="white-space:pre-wrap;font-size:14px;line-height:1.6">${esc(d.content)}</p><div class="modal-actions"><button class="btn btn-line" id="kv-close">Close</button></div>`); $('kv-close').onclick = closeModal; });
    root.querySelectorAll('[data-editk]').forEach(b => b.onclick = () => knowledgeModal(S.knowledge.find(x => x.id === b.dataset.editk)));
    root.querySelectorAll('[data-delk]').forEach(b => b.onclick = async () => { if(!await askConfirm('Remove this document from the Knowledge Hub?', 'Remove')) return; S.knowledge = S.knowledge.filter(d => d.id !== b.dataset.delk); toast('Removed.'); go('knowledge'); });
  },

  test(){
    const me = (S.user || {}).email || TEAM[0].email;
    root.innerHTML = `<div class="panel" style="max-width:560px"><h2>Send a test email</h2>
      <p class="muted">Builds the real outreach email (with a sample company line) for any address, so you can check how it lands in an inbox. No lead is created.</p>
      <div class="field"><label>Send to</label><input id="t-to" value="${esc(me)}"></div>
      <div class="field"><label>Recipient name</label><input id="t-name" placeholder="e.g. Meera"></div>
      <div class="field"><label>Programme template</label><select id="t-prog">${programmeOptions('general', false)}</select></div>
      <button class="btn btn-primary" id="t-send">Send test email</button> <button class="btn btn-line" id="t-verify">Check mail connection</button>
      <div id="t-status" class="muted" style="margin-top:12px;font-size:13px"></div></div>`;
    $('t-verify').onclick = async () => { $('t-status').innerHTML = thinking('Checking the Gmail connection…'); await sleep(900);
      $('t-status').innerHTML = `<span style="color:var(--ok)">✓ Connected as ${esc(me)}. Sending and reply checking both work. (Simulated in the demo.)</span>`; };
    $('t-send').onclick = () => { const to = val('t-to'); if(!to){ toast('Enter an email address.', false); return; }
      const p = $('t-prog').value, PI = PROGRAMME_INFO[p];
      const html = renderEmailHtml({ recipient: val('t-name') || 'there', paragraphs: ['Your foundation\'s work on community health in three districts caught our attention.', `I work on partnerships at ${ORG.name}. ${PI.pitch}`, `Here is what ${PROGRAMS[p]} would cover:`], highlights: PI.highlights, band: PI.band, ask: 'Would you be open to a 20-minute call in the next two weeks?', sender: senderOf(me) });
      $('t-status').textContent = 'Demo: nothing was sent. This is the email that would have arrived:';
      modal(`<h3>Test email preview</h3><div class="mail-preview"><iframe id="t-frame" style="width:100%;height:60vh;border:0"></iframe></div><div class="modal-actions"><button class="btn btn-line" id="t-close">Close</button></div>`, true);
      $('t-frame').srcdoc = html; $('t-close').onclick = closeModal; };
  }
};

function rankLeads(list, mode){
  const fit = l => l.company.alignment_score != null ? l.company.alignment_score : -1;
  if(mode === 'fit') return [...list].sort((a,b) => fit(b) - fit(a));
  if(mode === 'stale') return [...list].sort((a,b) => { const at = a.last_contacted_at, bt = b.last_contacted_at; if(!at && !bt) return 0; if(!at) return 1; if(!bt) return -1; return new Date(at) - new Date(bt); });
  return [...list].sort((a,b) => { const ra = STAGE_RANK[a.bounced ? 'bounced' : a.stage], rb = STAGE_RANK[b.bounced ? 'bounced' : b.stage];
    if(ra !== rb) return ra - rb; if(ra === 0) return new Date(b.created_at) - new Date(a.created_at);
    return new Date(b.last_contacted_at || 0) - new Date(a.last_contacted_at || 0); });
}

function rowFor(l){
  const c = l.company;
  const canFollow = (l.stage === 'contacted' || l.stage === 'follow_up') && (l.followups_sent || 0) < 3;
  const pending = S.drafts.some(d => d.lead_id === l.id);
  let draftLabel = l.stage === 'new' ? 'Draft intro' : canFollow ? `Draft FU${(l.followups_sent || 0) + 1}` : '';
  if(pending) draftLabel = 'In queue';
  const lc = daysSince(l.last_contacted_at);
  return `<tr data-id="${l.id}"><td><input type="checkbox" class="row-sel" value="${l.id}"></td>
    <td><div class="lead-name">${esc(l.name || '—')}</div><div class="lead-email">${l.email ? esc(l.email) : '<span style="color:var(--rose)">add contact email</span>'}</div></td>
    <td style="white-space:nowrap">${c.company_note ? '<span class="researched" title="Researched">●</span>' : ''}${esc(c.name)} ${c.alignment_score != null ? fitBadge(l) : `<button class="icon-btn" data-score="${l.id}">Score</button>`}</td>
    <td>${esc(c.sector || '—')}</td><td class="muted focus-cell" title="${esc(c.csr_focus || '')}">${esc(c.csr_focus || '—')}</td>
    <td><select class="prog-sel" data-prog="${l.id}" title="Which programme to pitch">${programmeOptions(l.program_id, true)}</select></td>
    <td><select class="stage-sel inrow" data-stage="${l.id}">${STAGES.map(s => `<option value="${s}" ${l.stage === s ? 'selected' : ''}>${STAGE_LABEL[s]}</option>`).join('')}</select></td>
    <td class="lc-cell ${lc.cls}" title="${l.last_contacted_at ? esc(new Date(l.last_contacted_at).toLocaleString('en-IN')) : 'Not contacted yet'}">${lc.label}</td>
    <td class="fu-badge">${l.followups_sent || 0}/3</td>
    <td><label class="switch" title="Automatic follow-ups"><input type="checkbox" data-fu="${l.id}" ${l.followup_enabled !== false ? 'checked' : ''}><span class="slider"></span></label></td>
    <td>${l.owner_email ? `<span class="owner-chip" title="${esc(l.owner_email)}">${esc(ownerLabel(l.owner_email))}</span>` : '<span class="muted">—</span>'}</td>
    <td class="row-actions">${draftLabel ? `<button class="icon-btn" data-draft="${l.id}" ${pending ? 'disabled' : ''}>${draftLabel}</button>` : ''}${l.thread.length ? `<button class="icon-btn" data-thread="${l.id}" title="Email thread">✉</button>` : ''}<button class="icon-btn" data-edit="${l.id}" title="Edit lead">✎</button><button class="icon-btn danger" data-del="${l.id}" title="Delete lead">✕</button></td></tr>`;
}

function wireRows(){
  const boxes = () => Array.from(root.querySelectorAll('.row-sel'));
  const selected = () => boxes().filter(b => b.checked).map(b => b.value);
  const updateBulk = () => {
    const n = selected().length; let bar = $('bulk-bar');
    if(!n){ if(bar) bar.remove(); return; }
    if(!bar){ bar = document.createElement('div'); bar.id = 'bulk-bar'; bar.className = 'bulk-bar'; document.body.appendChild(bar); }
    bar.innerHTML = `<span><b>${n}</b> selected</span><select id="bulk-prog" class="stage-sel"><option value="">Set programme…</option>${programmeOptions('', false)}</select>
      <select id="bulk-owner" class="stage-sel"><option value="">Assign to…</option>${TEAM.map(t => `<option value="${t.email}">${t.name}</option>`).join('')}</select>
      <button class="btn btn-line" id="bulk-clear">Clear</button><button class="btn btn-danger" id="bulk-del">Delete ${n} lead${n > 1 ? 's' : ''}</button>`;
    $('bulk-prog').onchange = ev => { const p = ev.target.value; if(!p) return; selected().forEach(id => leadById(id).program_id = p); toast(`Programme set for ${n} lead(s).`); go('leads'); };
    $('bulk-owner').onchange = ev => { const o = ev.target.value; if(!o) return; selected().forEach(id => leadById(id).owner_email = o); toast(`Assigned ${n} lead(s) to ${ownerLabel(o)}.`); go('leads'); };
    $('bulk-clear').onclick = () => { boxes().forEach(b => b.checked = false); if($('sel-all')) $('sel-all').checked = false; updateBulk(); };
    $('bulk-del').onclick = async () => { const ids = selected(); if(!await askConfirm(`Delete ${ids.length} lead(s) and their drafts?`, 'Delete')) return;
      S.leads = S.leads.filter(l => !ids.includes(l.id)); S.drafts = S.drafts.filter(d => !ids.includes(d.lead_id)); toast(`Deleted ${ids.length} lead(s).`); go('leads'); };
  };
  boxes().forEach(b => b.onchange = () => { if($('sel-all')) $('sel-all').checked = boxes().every(x => x.checked); updateBulk(); });
  if($('sel-all')) $('sel-all').onchange = () => { boxes().forEach(b => b.checked = $('sel-all').checked); updateBulk(); };
  root.querySelectorAll('[data-stage]').forEach(s => s.onchange = () => { const L = leadById(s.dataset.stage); L.stage = s.value; toast('Stage updated.'); renderStrip(); save(); });
  root.querySelectorAll('[data-prog]').forEach(s => s.onchange = () => { leadById(s.dataset.prog).program_id = s.value || null; toast(`Programme set to ${s.value ? PROGRAMS[s.value] : 'Auto (picked from CSR focus)'}.`); save(); });
  root.querySelectorAll('[data-fu]').forEach(cb => cb.onchange = () => { leadById(cb.dataset.fu).followup_enabled = cb.checked; toast(cb.checked ? 'Auto follow-ups ON for this lead.' : 'Auto follow-ups OFF for this lead.'); save(); });
  root.querySelectorAll('[data-why]').forEach(b => b.onclick = () => whyModal(leadById(b.dataset.why)));
  root.querySelectorAll('[data-score]').forEach(b => b.onclick = () => { const L = leadById(b.dataset.score); const r = applyScore(L.company); toast(`Fit score ${r.score}: ${band(r.score)}`); go('leads'); });
  root.querySelectorAll('[data-edit]').forEach(b => b.onclick = () => editLeadModal(leadById(b.dataset.edit)));
  root.querySelectorAll('[data-thread]').forEach(b => b.onclick = () => threadModal(leadById(b.dataset.thread)));
  root.querySelectorAll('[data-del]').forEach(b => b.onclick = async () => { if(!await askConfirm('Delete this lead and its drafts?', 'Delete')) return;
    S.leads = S.leads.filter(l => l.id !== b.dataset.del); S.drafts = S.drafts.filter(d => d.lead_id !== b.dataset.del); toast('Lead deleted.'); go('leads'); });
  root.querySelectorAll('[data-draft]').forEach(b => b.onclick = async () => {
    const L = leadById(b.dataset.draft); if(!L.email){ toast('Add a contact email first (✎ Edit).', false); return; }
    b.disabled = true; b.textContent = 'Drafting…'; await sleep(900);
    const d = buildDraft(L, (S.user || {}).email); S.drafts.unshift(d); toast(`Draft ready (${d.kind}). Review it in the Draft Queue.`); go('pipeline');
  });
}

/* ---------------- modals ---------------- */
function whyModal(L){
  const c = L.company, b = c.alignment_breakdown || {}, pct = Math.round((c.alignment_score || 0) * 100);
  modal(`<h3>Why ${esc(c.name)} scores ${pct}</h3><p style="font-size:14px">${esc(band(pct))}</p>
    <div class="breakdown"><div><b>${b.theme || 0}/50</b>Theme match</div><div><b>${b.scheduleVii || 0}/20</b>Schedule VII</div><div><b>${b.evidence || 0}/20</b>Evidence</div><div><b>${b.capacity || 0}/10</b>Budget capacity</div></div>
    <p style="font-size:14px;line-height:1.6">${esc(c.alignment_reason)}</p>
    <p class="muted" style="font-size:12.5px">Best programme to pitch: <b>${esc(PROGRAMS[c.matched_programme])}</b>. Matched words: ${esc((c.matched_themes || []).join(', ') || 'none')}. The score is rule-based on purpose, so the team can check the reasoning and disagree with it.</p>
    <div class="modal-actions"><button class="btn btn-line" id="w-close">Close</button></div>`);
  $('w-close').onclick = closeModal;
}

function threadModal(L){
  const items = [...L.thread].sort((a,b) => new Date(a.at) - new Date(b.at));
  modal(`<h3>${esc(L.company.name)}: email thread</h3><p class="muted" style="font-size:13px">${esc(L.name)} · ${esc(L.email)} · stage <b>${esc(STAGE_LABEL[L.stage])}</b> · follow-ups ${L.followups_sent || 0}/3</p>
    <div class="thread">${items.map(t => `<div class="msg"><b>${t.dir === 'in' ? 'Reply from ' + esc(t.from) : 'Sent by ' + esc(ownerLabel(t.from)) + ' from their own Gmail'}</b> <span class="muted">· ${fmtDate(t.at)}</span><br><span class="muted">${esc(t.subject)}</span><br>${esc(t.text)}</div>`).join('') || '<p class="muted">No emails yet.</p>'}</div>
    <p class="muted" style="font-size:12.5px">Follow-ups go out as replies in this same thread, so they read as a reminder rather than a new cold email.</p>
    <div class="modal-actions"><button class="btn btn-line" id="th-close">Close</button></div>`);
  $('th-close').onclick = closeModal;
}

function reviewEmail(e){
  modal(`<h3>Review, edit and send</h3><p class="muted" style="font-size:13px;margin-top:-8px">${esc(e.company)} · ${esc(e.kind)} · sends from ${esc(ownerLabel((S.user || {}).email))}'s own Gmail</p>
    <div class="field"><label>Subject</label><input id="m-subject" value="${esc(e.subject)}"></div>
    <div class="edit-tabs"><button class="edit-tab active" data-mode="text">Edit text (easy)</button><button class="edit-tab" data-mode="html">Edit HTML (advanced)</button><button class="edit-tab" data-mode="preview">Preview</button></div>
    <div id="m-pane-text"><p class="muted" style="font-size:12px">Edit the wording below. Branding, the highlight box, the compliance line and your signature stay as they are.</p><div id="m-paras"></div><button class="btn btn-line" id="m-apply">Apply changes</button></div>
    <div id="m-pane-html" style="display:none"><div class="field"><label>Full HTML</label><textarea id="m-body" rows="14">${esc(e.body_html)}</textarea></div></div>
    <div id="m-pane-preview" style="display:none"><div class="mail-preview"><iframe id="m-frame" style="width:100%;height:440px;border:0"></iframe></div></div>
    <div class="modal-actions"><button class="btn btn-line" id="m-close">Close</button><button class="btn btn-line" id="m-save">Save, do not send</button><button class="btn btn-primary" id="m-send">Send now</button></div>`, true);
  const bodyEl = $('m-body'), frame = $('m-frame');
  const paint = () => { frame.srcdoc = bodyEl.value; };
  const loadParas = () => {
    const wrap = $('m-paras'); const doc = new DOMParser().parseFromString(bodyEl.value, 'text/html');
    const paras = Array.from(doc.querySelectorAll('p')).map(p => p.textContent.trim()).filter(t => t.length > 25 && !/CSR-ready|prefer not to hear|Warm regards/i.test(t));
    wrap._orig = paras; wrap.innerHTML = paras.map((t, i) => `<div class="field"><label>Paragraph ${i + 1}</label><textarea class="m-para" rows="3">${esc(t)}</textarea></div>`).join('');
  };
  $('m-apply').onclick = () => { const wrap = $('m-paras'); let html = bodyEl.value;
    Array.from(wrap.querySelectorAll('.m-para')).forEach((t, i) => { const o = wrap._orig[i], n = t.value.trim(); if(n && n !== o) html = html.split(esc(o)).join(esc(n)); });
    bodyEl.value = html; paint(); toast('Changes applied. Check Preview, then Save or Send.'); };
  document.querySelectorAll('.edit-tab').forEach(tab => tab.onclick = () => {
    document.querySelectorAll('.edit-tab').forEach(t => t.classList.remove('active')); tab.classList.add('active');
    const m = tab.dataset.mode; $('m-pane-text').style.display = m === 'text' ? '' : 'none'; $('m-pane-html').style.display = m === 'html' ? '' : 'none'; $('m-pane-preview').style.display = m === 'preview' ? '' : 'none';
    if(m === 'preview') paint(); if(m === 'text') loadParas(); });
  loadParas(); paint();
  $('m-close').onclick = closeModal;
  $('m-save').onclick = () => { e.subject = val('m-subject'); e.body_html = bodyEl.value; toast('Saved. It stays in the Draft Queue.'); closeModal(); go('pipeline'); };
  $('m-send').onclick = async () => {
    const btn = $('m-send'); btn.disabled = true; btn.textContent = 'Sending…'; await sleep(900);
    e.subject = val('m-subject');
    const L = leadById(e.lead_id); const me = (S.user || {}).email;
    if(L){
      const now = new Date().toISOString();
      if(e.kind === 'intro'){ L.stage = 'contacted'; } else { L.followups_sent = (L.followups_sent || 0) + 1; L.stage = 'follow_up'; }
      L.last_contacted_at = now;
      L.thread.push({ dir:'out', from: me, subject: e.subject, at: now, text: e.kind === 'intro' ? 'Introduction email sent.' : `Follow-up ${L.followups_sent} sent in the same thread.` });
    }
    S.drafts = S.drafts.filter(d => d.id !== e.id);
    closeModal(); toast(`Demo: marked as sent from ${ownerLabel(me)}'s Gmail. Nothing actually left your browser.`); go('leads');
  };
}

function leadForm(prefix, v = {}){
  return `<div class="field"><label>Company *</label><input id="${prefix}-company" value="${esc(v.company || '')}"></div>
    <div class="row"><div class="field"><label>Sector</label><select id="${prefix}-sector"><option value="">Select sector…</option>${SECTORS.map(s => `<option ${v.sector === s ? 'selected' : ''}>${esc(s)}</option>`).join('')}</select></div>
    <div class="field"><label>Website</label><input id="${prefix}-web" value="${esc(v.website || '')}" placeholder="https://…"></div></div>
    <div class="field"><label>CSR focus (drives the fit score)</label><input id="${prefix}-csr" value="${esc(v.csr_focus || '')}" placeholder="e.g. child health and school nutrition"></div>
    <div class="field"><label>Line about them (email opener; the research worker fills this if left blank)</label><input id="${prefix}-note" value="${esc(v.company_note || '')}" placeholder="e.g. Your foundation funds rural school infrastructure in Karnataka."></div>
    <div class="row"><div class="field"><label>Contact name</label><input id="${prefix}-name" value="${esc(v.name || '')}"></div><div class="field"><label>Role</label><input id="${prefix}-role" value="${esc(v.role || '')}" placeholder="CSR Head"></div></div>
    <div class="field"><label>Contact email ${prefix === 'l' ? '*' : ''}</label><input id="${prefix}-email" value="${esc(v.email || '')}" placeholder="name@company.example"></div>
    <div class="field"><label>Programme</label><select id="${prefix}-prog">${programmeOptions(v.program_id, true)}</select></div>`;
}
function addLeadModal(pre = {}){
  modal(`<h3>Add lead</h3>${leadForm('l', pre)}<div class="modal-actions"><button class="btn btn-line" id="l-cancel">Cancel</button><button class="btn btn-primary" id="l-save">Add lead</button></div>`);
  $('l-cancel').onclick = closeModal;
  $('l-save').onclick = () => {
    const company = val('l-company'), email = val('l-email');
    if(!company || !email){ toast('Company and email are required.', false); return; }
    addLeadQuick({ company, sector: $('l-sector').value, website: val('l-web'), csr_focus: val('l-csr'), company_note: val('l-note'), name: val('l-name'), role: val('l-role'), email, program_id: $('l-prog').value || null, csr_spent: pre.csr_spent, mca_sectors: pre.mca_sectors });
    toast('Lead added and scored.'); closeModal(); go('leads');
  };
}
function addLeadQuick(v){
  const L = { id: uid(), name: v.name || '', role: v.role || '', email: v.email || '', owner_email: (S.user || {}).email || TEAM[0].email, stage:'new', program_id: v.program_id || null,
    created_at: new Date().toISOString(), last_contacted_at: null, followups_sent: 0, followup_enabled: true, bounced: false, thread: [],
    company: { name: v.company, sector: v.sector || '', website: v.website || '', csr_focus: v.csr_focus || '', company_note: v.company_note || '', csr_spent: v.csr_spent || null, mca_sectors: v.mca_sectors || '' } };
  applyScore(L.company); S.leads.unshift(L); save(); return L;
}
function editLeadModal(L){
  const c = L.company;
  modal(`<h3>Edit lead</h3>${leadForm('e', { company: c.name, sector: c.sector, website: c.website, csr_focus: c.csr_focus, company_note: c.company_note, name: L.name, role: L.role, email: L.email, program_id: L.program_id })}
    <div class="modal-actions"><button class="btn btn-line" id="e-cancel">Cancel</button><button class="btn btn-primary" id="e-save">Save changes</button></div>`);
  $('e-cancel').onclick = closeModal;
  $('e-save').onclick = () => { Object.assign(c, { name: val('e-company'), sector: $('e-sector').value, website: val('e-web'), csr_focus: val('e-csr'), company_note: val('e-note') });
    Object.assign(L, { name: val('e-name'), role: val('e-role'), email: val('e-email'), program_id: $('e-prog').value || null }); applyScore(c);
    toast('Lead updated and re-scored.'); closeModal(); go('leads'); };
}

function parseCSV(text){
  const rows = []; let row = [], cell = '', q = false;
  for(let i = 0; i < text.length; i++){ const ch = text[i];
    if(q){ if(ch === '"' && text[i+1] === '"'){ cell += '"'; i++; } else if(ch === '"') q = false; else cell += ch; }
    else if(ch === '"') q = true; else if(ch === ','){ row.push(cell); cell = ''; } else if(ch === '\n' || ch === '\r'){ if(ch === '\r' && text[i+1] === '\n') i++; row.push(cell); rows.push(row); row = []; cell = ''; } else cell += ch; }
  if(cell || row.length){ row.push(cell); rows.push(row); }
  const head = (rows.shift() || []).map(h => h.trim().toLowerCase());
  return rows.filter(r => r.some(x => x.trim())).map(r => Object.fromEntries(head.map((h, i) => [h, (r[i] || '').trim()])));
}
const SAMPLE_CSV = 'company,sector,csr_focus,company_note,website,email,name,role\nOrbit Pharma Labs,Pharmaceuticals,"diabetes awareness, screening camps","Your screening camps in Telangana find many people at risk every year.",https://orbit.example,meena.shah@orbitpharma.example,Meena Shah,Foundation Director\nCoral Beverages,Food & Beverages,"school sports, healthy habits","Your school sports league runs in 300 schools.",https://coral.example,ajay.menon@coral.example,Ajay Menon,CSR Head\nOpal Retail,Retail & E-commerce,"women street vendors, livelihoods","Your vendor support programme works with 5,000 women.",https://opal.example,sana.qureshi@opal.example,Sana Qureshi,Social Impact Lead\n';
function importModal(){
  modal(`<h3>Import leads from CSV</h3><p class="muted" style="font-size:13px">Columns: <b>company, sector, csr_focus, company_note, website, email, name, role</b>. Only company and email are required. Duplicates are skipped automatically, and every new lead is scored on import.</p>
    <div class="csv-hint">company,sector,csr_focus,company_note,website,email,name,role</div>
    <div class="row" style="margin-top:14px;align-items:center"><input type="file" id="csv-file" accept=".csv"><button class="btn btn-ghost" id="csv-sample">Use a sample file</button></div>
    <div id="imp-status" class="muted" style="margin-top:8px;font-size:13px"></div>
    <div class="modal-actions"><button class="btn btn-line" id="imp-cancel">Cancel</button><button class="btn btn-primary" id="imp-go" disabled>Import</button></div>`);
  let rows = [];
  const ready = text => { try{ rows = parseCSV(text).filter(r => r.company && r.email); $('imp-status').textContent = `${rows.length} valid row(s) ready.`; $('imp-go').disabled = !rows.length; }catch(e){ $('imp-status').textContent = 'Could not read that CSV.'; } };
  $('csv-file').onchange = ev => { const f = ev.target.files[0]; if(!f) return; const r = new FileReader(); r.onload = () => ready(r.result); r.readAsText(f); };
  $('csv-sample').onclick = () => ready(SAMPLE_CSV);
  $('imp-cancel').onclick = closeModal;
  $('imp-go').onclick = () => { let created = 0, skipped = 0;
    rows.forEach(r => { if(S.leads.some(l => l.email && l.email.toLowerCase() === r.email.toLowerCase())){ skipped++; return; }
      const mca = MCA_RECORDS.find(m => m[0] === r.company);
      addLeadQuick({ company: r.company, sector: r.sector, website: r.website, csr_focus: r.csr_focus, company_note: r.company_note, name: r.name, role: r.role, email: r.email, csr_spent: mca ? mca[3] : null, mca_sectors: mca ? mca[1] : '' }); created++; });
    toast(`Imported ${created}, skipped ${skipped} duplicate(s).`); closeModal(); go('leads'); };
}
function downloadTemplate(){
  try{ const blob = new Blob(['company,sector,csr_focus,company_note,website,email,name,role\nSample Company,FMCG,"school nutrition","Your foundation runs school meals in 50 schools.",https://sample.example,csr@sample.example,Contact Name,CSR Head\n'], { type:'text/csv' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'leads-template.csv'; document.body.appendChild(a); a.click(); a.remove(); }
  catch(e){ toast('Download blocked here. Columns: company, sector, csr_focus, company_note, website, email, name, role', false); }
}

function newProposalModal(){
  const companies = S.leads.filter(l => l.company.name);
  if(!companies.length){ toast('Add a lead first, then build a proposal for them.', false); return; }
  modal(`<h3>Build a concept note</h3>
    <div class="field"><label>Company</label><select id="np-company">${companies.map(l => `<option value="${l.id}">${esc(l.company.name)}</option>`).join('')}</select></div>
    <div class="field"><label>Programme</label><select id="np-prog">${programmeOptions(progFor(companies[0]), false)}</select></div>
    <div class="row"><div class="field"><label>Duration</label><input id="np-dur" value="12 months"></div><div class="field"><label>Budget guidance (optional)</label><input id="np-budget" placeholder="e.g. Rs 25 lakh"></div></div>
    <div class="field"><label>Anything specific they asked for (optional)</label><input id="np-ask" placeholder="e.g. focus on Karnataka schools"></div>
    <p class="muted" style="font-size:12px">Uses your Knowledge Hub documents where relevant, so figures come from real material.</p>
    <div class="modal-actions"><button class="btn btn-line" id="np-cancel">Cancel</button><button class="btn btn-primary" id="np-go">Build proposal</button></div>`);
  $('np-company').onchange = () => { $('np-prog').innerHTML = programmeOptions(progFor(leadById($('np-company').value)), false); };
  $('np-cancel').onclick = closeModal;
  $('np-go').onclick = async () => { const btn = $('np-go'); btn.disabled = true; btn.textContent = 'Writing, this takes a few seconds…'; await sleep(1800);
    const L = leadById($('np-company').value);
    const p = buildProposal(L, $('np-prog').value, val('np-dur') || '12 months', val('np-budget'), val('np-ask'), (S.user || {}).email, 'draft', 0);
    S.proposals.unshift(p); setAI(0.14); closeModal(); toast(`Proposal ready. Drew on: ${p.knowledge_used.join(', ')}.`); go('proposals'); viewProposal(p); };
}
function viewProposal(p){
  modal(`<h3>${esc(p.title)}</h3><div class="mail-preview"><iframe id="pp-frame" style="width:100%;height:62vh;border:0"></iframe></div>
    <div class="modal-actions"><button class="btn btn-line" id="pp-close">Close</button><button class="btn btn-line" id="pp-copy">Copy text</button><button class="btn btn-primary" id="pp-print">Print / Save as PDF</button></div>`, true);
  $('pp-frame').srcdoc = p.body_html; $('pp-close').onclick = closeModal;
  $('pp-copy').onclick = () => { try{ navigator.clipboard.writeText(p.body_text).then(() => toast('Copied.'), () => toast('Copy blocked here.', false)); }catch(e){ toast('Copy blocked here.', false); } };
  $('pp-print').onclick = () => { try{ $('pp-frame').contentWindow.print(); }catch(e){ toast('Printing is blocked here. Open the demo in its own tab to print.', false); } };
}
function editProposal(p){
  modal(`<h3>Edit proposal</h3><div class="field"><label>Title</label><input id="ep-title" value="${esc(p.title)}"></div>
    <div class="row"><div class="field"><label>Status</label><select id="ep-status">${['draft','sent','won','lost'].map(x => `<option ${p.status === x ? 'selected' : ''}>${x}</option>`).join('')}</select></div><div class="field"><label>Duration</label><input id="ep-dur" value="${esc(p.duration)}"></div></div>
    <div class="field"><label>Content (HTML)</label><textarea id="ep-body" rows="10">${esc(p.body_html)}</textarea></div>
    <div class="modal-actions"><button class="btn btn-line" id="ep-cancel">Cancel</button><button class="btn btn-primary" id="ep-save">Save changes</button></div>`, true);
  $('ep-cancel').onclick = closeModal;
  $('ep-save').onclick = () => { Object.assign(p, { title: val('ep-title'), status: $('ep-status').value, duration: val('ep-dur'), body_html: $('ep-body').value }); toast('Proposal updated.'); closeModal(); go('proposals'); };
}
function knowledgeModal(d){
  const isNew = !d; d = d || {};
  modal(`<h3>${isNew ? 'Add a document to the Knowledge Hub' : 'Edit document'}</h3>
    <p class="muted" style="font-size:13px">Paste the text of an annual report, flyer, past proposal or policy. Proposals draw on it for accurate detail.</p>
    <div class="field"><label>Title *</label><input id="kd-title" value="${esc(d.title || '')}" placeholder="e.g. Annual Report 2025"></div>
    <div class="row"><div class="field"><label>Type</label><select id="kd-type">${[['annual_report','Annual report'],['flyer','Programme flyer'],['proposal','Past proposal'],['policy','Policy or note'],['other','Other']].map(([k, v]) => `<option value="${k}" ${d.doc_type === k ? 'selected' : ''}>${v}</option>`).join('')}</select></div>
    <div class="field"><label>Programme (optional)</label><select id="kd-prog"><option value="">Not specific</option>${programmeOptions(d.programme, false)}</select></div></div>
    <div class="field"><label>Or upload a .txt / .md file</label><input type="file" id="kd-file" accept=".txt,.md,.csv"></div>
    <div class="field"><label>Content *</label><textarea id="kd-content" rows="7">${esc(d.content || '')}</textarea></div>
    <div class="field"><label>Note (optional)</label><input id="kd-note" value="${esc(d.source_note || '')}" placeholder="e.g. figures verified Jan 2026"></div>
    <div class="modal-actions"><button class="btn btn-line" id="kd-cancel">Cancel</button><button class="btn btn-primary" id="kd-save">${isNew ? 'Add document' : 'Save changes'}</button></div>`);
  $('kd-file').onchange = ev => { const f = ev.target.files[0]; if(!f) return; const r = new FileReader(); r.onload = () => { $('kd-content').value = r.result; if(!val('kd-title')) $('kd-title').value = f.name.replace(/\.[^.]+$/, ''); }; r.readAsText(f); };
  $('kd-cancel').onclick = closeModal;
  $('kd-save').onclick = () => { const title = val('kd-title'), content = $('kd-content').value.trim(); if(!title || !content){ toast('Title and content are required.', false); return; }
    const patch = { title, content, doc_type: $('kd-type').value, programme: $('kd-prog').value || null, source_note: val('kd-note') };
    if(isNew) S.knowledge.unshift(Object.assign({ id: uid(), created_at: new Date().toISOString() }, patch)); else Object.assign(d, patch);
    toast(isNew ? 'Document added.' : 'Document updated.'); closeModal(); go('knowledge'); };
}

/* ---------------- jobs (what the scheduled tasks do) ---------------- */
function isFollowupDue(l){
  if(!(l.stage === 'contacted' || l.stage === 'follow_up') || l.followup_enabled === false || l.bounced) return false;
  const n = l.followups_sent || 0; if(n >= 3) return false;
  if(S.drafts.some(d => d.lead_id === l.id)) return false;
  const gap = n === 0 ? FU_DAYS[0] : FU_DAYS[n] - FU_DAYS[n-1];
  return daysSince(l.last_contacted_at).days >= gap;
}
async function runFollowupCheck(){
  const btn = $('run-fu'); btn.disabled = true; btn.textContent = 'Checking…'; await sleep(900);
  const due = S.leads.filter(isFollowupDue);
  due.forEach(L => S.drafts.push(buildDraft(L, L.owner_email)));
  toast(due.length ? `${due.length} follow-up(s) drafted into the queue. Replied, closed and switched-off leads were skipped.` : 'No follow-ups due right now.');
  go('pipeline');
}
async function pollReplies(){
  const btn = $('poll'); btn.disabled = true; btn.textContent = 'Checking Gmail…'; await sleep(1100);
  const cand = S.leads.filter(l => (l.stage === 'contacted' || l.stage === 'follow_up') && l.email && !S.replies.some(r => r.lead_id === l.id));
  if(!cand.length){ toast('No new replies.'); go('replies'); return; }
  const L = cand[Math.floor(Math.random() * cand.length)];
  const lines = ['Thanks for reaching out. Could you share a short concept note and your latest annual report?', 'This is timely. Our CSR committee is reviewing health proposals next month. Can we speak on Friday?', 'Please send details of costs per beneficiary and the reporting you provide.'];
  const R = { id: uid(), lead_id: L.id, company: L.company.name, from_addr: L.email, snippet: lines[Math.floor(Math.random() * lines.length)], received_at: new Date().toISOString() };
  S.replies.push(R); L.stage = 'replied';
  L.thread.push({ dir:'in', from: L.email, subject: 'Re: ' + introSubject(progFor(L), L.company.name), at: R.received_at, text: R.snippet });
  S.drafts = S.drafts.filter(d => d.lead_id !== L.id);
  toast(`New reply from ${L.company.name}. Moved to Replied and follow-ups stopped.`); go('replies');
}

/* ---------------- MCA matching ---------------- */
const SECTOR_TO_PROG = [['hunger','plate'],['malnutrition','plate'],['education','schools'],['sports','schools'],['livelihood','vendors'],['gender','vendors'],['slum','city'],['rural development','city'],['health care','coaching']];
function mcaMatch(r, prog){
  const s = r.development_sector.toLowerCase();
  const progs = [...new Set(SECTOR_TO_PROG.filter(([k]) => s.includes(k)).map(x => x[1]))];
  if(s.includes('health care')) progs.push('workplaces', 'city');
  const p = prog ? (progs.includes(prog) ? prog : null) : progs[0];
  if(!p) return { match_score: 0, matched_programme: null };
  let score = 45 + (s.includes('health') ? 10 : 0);
  if(r.csr_unspent > 0) score += Math.min(30, Math.round(r.csr_unspent / 1e6));
  score += r.csr_spent >= 1e8 ? 15 : r.csr_spent >= 5e7 ? 10 : 5;
  return { match_score: Math.min(score, 100), matched_programme: p };
}
function mcaTable(rows, showScore){
  return `<div class="tablewrap"><table><thead><tr><th>Company</th><th>Sector</th><th>State</th><th>Spent</th><th>Unspent</th>${showScore ? '<th>Fit</th>' : ''}<th>Programme</th><th></th></tr></thead>
    <tbody>${rows.map((r, i) => `<tr><td><b>${esc(r.company_name)}</b><div class="muted" style="font-size:12px">${esc(r.project_name)}</div></td><td class="muted">${esc(r.development_sector.slice(0, 30))}</td><td class="muted">${esc(r.state)}</td>
      <td>${inr(r.csr_spent)}</td><td>${r.csr_unspent > 0 ? `<span style="color:var(--ok);font-weight:600">${inr(r.csr_unspent)}</span>` : '-'}</td>
      ${showScore ? `<td><span class="conf static conf-${r.match_score >= 70 ? 'high' : r.match_score >= 50 ? 'medium' : 'low'}">${r.match_score}</span></td>` : ''}
      <td>${esc(PROGRAMS[r.matched_programme] || '-')}</td><td><button class="icon-btn" data-mca="${i}">${S.leads.some(l => l.company.name === r.company_name) ? 'In leads' : '+ Lead'}</button></td></tr>`).join('')}</tbody></table></div>
    <p class="muted" style="margin-top:8px;font-size:12px">Unspent CSR shown in green: these companies are legally required to deploy those funds. All records here are made up.</p>`;
}
function wireMca(rows){
  root.querySelectorAll('[data-mca]').forEach(b => b.onclick = () => { const r = rows[+b.dataset.mca];
    if(S.leads.some(l => l.company.name === r.company_name)){ toast('Already in your leads.'); return; }
    addLeadQuick({ company: r.company_name, sector: '', csr_focus: r.development_sector.toLowerCase() + ', ' + r.project_name.toLowerCase(), csr_spent: r.csr_spent, mca_sectors: r.development_sector, program_id: r.matched_programme });
    b.textContent = 'In leads'; toast(`${r.company_name} added. Add a contact email to start outreach.`); });
}

function researchProfile(name){
  const key = name.toLowerCase().trim(); const known = RESEARCH_PROFILES[key];
  const mca = MCA_RECORDS.find(r => r[0].toLowerCase() === key);
  if(known) return Object.assign({ display: mca ? mca[0] : name, spent: mca ? mca[3] : null, mca: mca ? mca[1] : '' }, known, { past: known.past, focus: known.focus });
  if(mca){ const m = mcaMatch({ development_sector: mca[1], csr_spent: mca[3], csr_unspent: mca[4] }, '');
    return { display: mca[0], confidence:'medium', summary:`${mca[0]} files CSR spending mainly under ${mca[1].toLowerCase()}, with projects in ${mca[2]}.`, focus: mca[1].toLowerCase().split(', '), past: [mca[5] + ' (' + mca[2] + ')'],
      budget: `About ${inr(mca[3])} spent${mca[4] ? ', with ' + inr(mca[4]) + ' unspent' : ''}.`, fit:`Their filed spending points to ${PROGRAMS[m.matched_programme || 'general']}.`, best: m.matched_programme || 'general',
      who:'The CSR Head named in the annual report, or the foundation\'s programme director.', opener:`Your ${mca[5].toLowerCase()} work in ${mca[2]} is the kind of long-term commitment we look for in a partner.`, spent: mca[3], mca: mca[1] }; }
  return { display: name, confidence:'low', summary:`Little public CSR information found for ${name}. The live tool would list what it found and where.`, focus:['community development'], past:[], budget:'Not found in public filings.',
    fit:'Unclear on public information. Worth a short exploratory email before investing time.', best:'general', who:'Start with the general CSR or sustainability contact on their website.', opener:`I came across ${name}'s community work and wanted to explore whether our prevention programmes could support it.`, spent:null, mca:'' };
}

/* ---------------- login + boot ---------------- */
function showApp(){ $('login-screen').classList.add('hidden'); go('leads'); }
function doLogin(email){
  email = (email || val('li-email')).toLowerCase(); const pass = $('li-pass').value;
  if(!TEAM.some(t => t.email === email)){ $('li-err').textContent = 'Use asha@healthyfutures.example or ravi@healthyfutures.example.'; return; }
  if(pass !== 'demo'){ $('li-err').textContent = 'The demo password is "demo".'; return; }
  S.user = { email }; save(); showApp();
}
$('li-go').onclick = () => doLogin();
document.querySelectorAll('[data-as]').forEach(b => b.onclick = () => { $('li-email').value = b.dataset.as; $('li-pass').value = 'demo'; doLogin(b.dataset.as); });
['li-email','li-pass'].forEach(id => $(id).addEventListener('keydown', e => { if(e.key === 'Enter') doLogin(); }));
document.querySelectorAll('.nav-item').forEach(b => b.onclick = () => go(b.dataset.view));
$('side-import').onclick = () => { go('leads'); importModal(); };
$('demo-reset').onclick = e => { e.preventDefault(); try{ localStorage.removeItem(STORE_KEY); }catch(x){} location.reload(); };

load();
if(S.user) showApp(); else renderSide();
})();

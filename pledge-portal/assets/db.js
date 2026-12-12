// Demo data layer: same functions as the live version, but everything is kept in this browser (localStorage).
// All organisations, people and figures below are fictional.
(function () {
  const KEY = 'hc_demo_v1';
  const C = (title, mode, committed, unit, said, prompt) => ({ title, mode, committed, unit, said, prompt });
  const SEED = {
    pledges: [
      { id: 'p1', token: 'green-bakery', org: 'Greenleaf Bakeries', contact: 'Ritu Sharma', title: 'Healthier breads and snacks for Bengaluru',
        recap: 'You set out to <span class="hl">cut salt and sugar across your bread range</span> and to run <span class="hl">free cooking workshops</span> for school canteen staff.',
        commitments: [C('Reformulate the bread range', 'offline', 12, 'products reformulated', 'Cut salt by 15% in 12 bread and bun products.', 'Which product change surprised you most?'),
                      C('Workshops for canteen staff', 'offline', 300, 'staff trained', 'Train 300 school canteen staff on low-salt cooking.', 'Which schools joined, and what did staff change afterwards?')] },
      { id: 'p2', token: 'metro-cycles', org: 'Metro Cycle Club', contact: 'Arjun Nair', title: 'Car-free Sundays and cycling to work',
        recap: 'You promised <span class="hl">monthly car-free Sunday rides</span> and a <span class="hl">cycle-to-work challenge</span> for offices.',
        commitments: [C('Car-free Sunday rides', 'offline', 5000, 'riders', '5,000 people ride or walk on car-free Sundays.', 'Which ride drew the biggest crowd?'),
                      C('Cycle-to-work challenge', 'online', 40, 'offices joined', '40 offices join a month-long challenge.', 'What helped offices keep going after the month?')] },
      { id: 'p3', token: 'sunrise-hospital', org: 'Sunrise Community Hospital', contact: 'Dr Kavitha Rao', title: 'Free BP and sugar screening in wards',
        recap: 'You committed to <span class="hl">free blood pressure and sugar screening</span> in 20 city wards with referral for anyone at risk.',
        commitments: [C('Screening camps', 'offline', 10000, 'people screened', 'Screen 10,000 adults in 20 wards.', 'How many were referred, and did they reach care?')] },
      { id: 'p4', token: 'byte-tech', org: 'ByteWorks Technologies', contact: 'Neha Iyer', title: 'Healthy workplace for 3,000 staff',
        recap: 'You pledged a <span class="hl">healthier canteen menu</span> and <span class="hl">wellness talks</span> for all staff.',
        commitments: [C('Healthier canteen menu', 'offline', 3, 'canteens changed', 'Change the menu in all 3 campus canteens.', 'What did staff say about the new menu?'),
                      C('Wellness talks', 'online', 3000, 'staff reached', 'Reach all 3,000 staff with monthly talks.', 'Which talk had the best turnout?')] },
      { id: 'p5', token: 'lakeview-rwa', org: 'Lakeview Residents Association', contact: 'Suresh Gowda', title: 'Walking track and yoga in the park',
        recap: 'You set out to <span class="hl">restore the lake walking track</span> and hold <span class="hl">free weekend yoga</span>.',
        commitments: [C('Restore the walking track', 'offline', 2, 'km of track', 'Repair and light 2 km of lakeside track.', 'How many people use it now?'),
                      C('Weekend yoga', 'offline', 800, 'participants', '800 residents join weekend yoga.', 'Who kept coming back?')] },
      { id: 'p6', token: 'campus-college', org: 'Riverside Arts College', contact: 'Prof Meena Das', title: 'Student-led nutrition campaign',
        recap: 'Your students promised a <span class="hl">social media campaign on healthy eating</span>.',
        commitments: [C('Social media campaign', 'online', 50000, 'people reached', 'Reach 50,000 young people online.', 'Which post did best?')] }
    ],
    subs: {
      'green-bakery': { status: 'submitted', opened_at: '2026-11-02T10:00:00Z', submitted_at: '2026-11-05T15:20:00Z', sent_at: '2026-10-28T09:00:00Z',
        answers: [{ actual: 14, story: 'We reformulated 14 products, two more than planned, and sales held steady.' }, { actual: 260, story: 'Canteen staff from 18 schools joined four workshops.' }], closing: 'Happy to share recipes with other bakeries.' },
      'metro-cycles': { status: 'submitted', opened_at: '2026-11-01T08:00:00Z', submitted_at: '2026-11-03T18:00:00Z', sent_at: '2026-10-28T09:00:00Z',
        answers: [{ actual: 6200, story: 'Six rides; the lake loop in October drew 1,800 people.' }, { actual: 33, story: 'Thirty-three offices finished the month.' }], closing: '' },
      'sunrise-hospital': { status: 'partial', opened_at: '2026-11-06T11:00:00Z', sent_at: '2026-10-28T09:00:00Z', answers: [{ actual: 7400, story: 'Camps in 15 wards so far.' }], closing: '' },
      'byte-tech': { status: 'partial', opened_at: '2026-11-08T07:30:00Z', sent_at: '2026-10-30T09:00:00Z', answers: [{ actual: 3, story: 'All three canteens now offer millet meals.' }, {}], closing: '' },
      'lakeview-rwa': { status: 'not_opened', sent_at: '2026-10-30T09:00:00Z', answers: [] },
      'campus-college': { status: 'not_opened', answers: [] }
    }
  };
  const load = () => { try { const s = JSON.parse(localStorage.getItem(KEY)); if (s) return s; } catch (e) {} return JSON.parse(JSON.stringify(SEED)); };
  const save = d => { try { localStorage.setItem(KEY, JSON.stringify(d)); } catch (e) {} };
  let D = load();
  const sub = t => D.subs[t] ? Object.assign({ token: t, answers: [], closing: '', status: 'not_opened' }, D.subs[t]) : null;
  window.DB = {
    async getPledge(token) { const p = D.pledges.find(x => x.token === token); if (!p) throw new Error('not found'); return p; },
    async getSubmission(token) { return sub(token); },
    async openSubmission(pledge) {
      if (!D.subs[pledge.token]) D.subs[pledge.token] = { status: 'partial', answers: [], opened_at: new Date().toISOString() };
      else if (D.subs[pledge.token].status === 'not_opened') { D.subs[pledge.token].status = 'partial'; D.subs[pledge.token].opened_at = new Date().toISOString(); }
      save(D); return sub(pledge.token);
    },
    async saveAnswers(token, answers, closing, status, extra) {
      const s = D.subs[token] || (D.subs[token] = {});
      s.answers = answers; s.closing = closing; if (extra) s.extra = extra; if (status) s.status = status;
      if (status === 'submitted') s.submitted_at = new Date().toISOString(); s.updated_at = new Date().toISOString(); save(D);
    },
    async uploadEvidence(token, i, file) { return { url: '#', name: file.name + ' (demo: not uploaded)' }; },
    async allForDashboard() { return D.pledges.slice().sort((a, b) => a.org.localeCompare(b.org)).map(p => ({ pledge: p, sub: sub(p.token) })); },
    async addPledge(row) { const p = Object.assign({ id: 'p' + Date.now() }, row); D.pledges.push(p); D.subs[p.token] = { status: 'not_opened', answers: [] }; save(D); return p; },
    async updatePledge(token, fields) { Object.assign(D.pledges.find(x => x.token === token) || {}, fields); save(D); },
    async markSent(token) { (D.subs[token] || (D.subs[token] = { status: 'not_opened', answers: [] })).sent_at = new Date().toISOString(); save(D); },
    reset() { localStorage.removeItem(KEY); D = load(); }
  };
})();

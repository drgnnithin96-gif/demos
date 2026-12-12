/* Sample data for the public demo. Every organisation, person, figure and
   funding call here is made up. */

const ORG = {
  name: 'Healthy Futures Trust',
  short: 'HF',
  tagline: 'Preventing diabetes and heart disease, one community at a time',
  site: 'https://example.org',
  domain: 'healthyfutures.example'
};

const TEAM = [
  { email: 'asha@healthyfutures.example', name: 'Asha', role: 'Admin, sends email', title: 'Partnerships Manager' },
  { email: 'ravi@healthyfutures.example', name: 'Ravi', role: 'Drafts and leads', title: 'Partnerships Associate' }
];

const PROGRAMS = {
  general: 'Healthy Futures (all)',
  schools: 'Healthy Schools',
  coaching: 'Mobile Diabetes Coaching',
  plate: 'Balanced Plate',
  vendors: 'Street Food Vendors',
  workplaces: 'Healthy Workplaces',
  city: 'Healthy Neighbourhoods'
};

// Programme content used by the email drafter and the proposal builder.
const PROGRAMME_INFO = {
  general: {
    headline: 'Community programmes that prevent diabetes and heart disease',
    pitch: 'We run prevention programmes in schools, workplaces and city neighbourhoods, built on published evidence and delivered with local partners.',
    facts: ['Programmes running in 4 states', 'Every programme has a baseline and endline survey', 'Quarterly reports shared with funders'],
    outcomes: ['Measurable change in daily food and activity habits', 'Screening and referral for people at risk', 'Data you can report in your CSR filing'],
    highlights: ['School, workplace and community programmes you can co-brand', 'A clear baseline and endline for every rupee spent', 'Quarterly progress reports in your CSR format'],
    band: 'Since 2019, our programmes have reached **over 1.2 lakh people** across four states.',
    clause: 'promoting preventive health care and education'
  },
  schools: {
    headline: 'Healthy habits for school children, measured in every classroom',
    pitch: 'A year-long school curriculum on food, activity and screen time for classes 6 to 9, run by trained teachers with home activities for parents.',
    facts: ['Running in 240 schools', 'Pre and post knowledge and behaviour survey in every school', 'Teacher training plus a parent module'],
    outcomes: ['More children eating fruit and vegetables daily', 'Fewer sugary drinks and packaged snacks', 'More time in active play'],
    highlights: ['Classroom sessions, a parent module and a school health day', 'Pre and post surveys in every school', 'Ready-made reporting for your CSR committee'],
    band: 'Last year, **68% of students** in our schools cut down on sugary drinks.',
    clause: 'promoting education, and promoting preventive health care'
  },
  coaching: {
    headline: 'Text and voice coaching that helps people prevent type 2 diabetes',
    pitch: 'A six-month mobile coaching programme in local languages for adults at risk of diabetes, with simple tips on food, activity and screening.',
    facts: ['Messages in 6 Indian languages', 'Works on basic phones', 'Follow-up survey at 6 months'],
    outcomes: ['More people getting their blood sugar checked', 'Better daily food choices', 'Higher weekly physical activity'],
    highlights: ['Reaches people on any phone, in their own language', 'Low cost per person reached', 'Six-month follow-up results you can report'],
    band: 'Participants who finished the programme were **twice as likely** to get a blood sugar test.',
    clause: 'promoting preventive health care'
  },
  plate: {
    headline: 'Balanced meals for families, using local foods',
    pitch: 'Community sessions and cooking demonstrations that help women plan balanced, affordable meals with local foods, less oil, salt and sugar.',
    facts: ['Sessions run by trained community nutrition volunteers', 'Plate measurement before and after', 'Recipes built from local markets'],
    outcomes: ['More vegetables and pulses on the family plate', 'Lower oil, salt and sugar use at home', 'Better knowledge of anaemia and iron-rich foods'],
    highlights: ['Cooking demonstrations with local foods', 'Before and after plate measurement', 'Women volunteers trained as nutrition leaders'],
    band: 'Families in the programme **doubled the share of vegetables** on their plate.',
    clause: 'eradicating hunger, poverty and malnutrition'
  },
  vendors: {
    headline: 'Healthier street food, and better livelihoods for vendors',
    pitch: 'Training for street food vendors on oil reuse, salt and sugar, food safety and basic health screening, with follow-up visits at the stall.',
    facts: ['27-point stall checklist', 'Blood pressure and blood sugar screening for vendors', 'Three follow-up visits per vendor'],
    outcomes: ['Less reuse of frying oil', 'Lower salt and sugar in common dishes', 'Vendors screened and referred where needed'],
    highlights: ['Training plus three follow-up visits at the stall', 'Health screening for every vendor', 'A stall checklist that shows change over time'],
    band: 'After training, **7 in 10 vendors** stopped reusing frying oil more than once.',
    clause: 'livelihood enhancement, and promoting preventive health care'
  },
  workplaces: {
    headline: 'Workplace health programmes your employees will actually use',
    pitch: 'Screening, healthy canteen menus and a 12-week challenge for employees and contract workers, with results shared with your HR team.',
    facts: ['Screening camps at your site', 'Canteen menu review by nutritionists', 'Anonymised results dashboard for HR'],
    outcomes: ['More employees knowing their numbers', 'Healthier canteen choices', 'Higher participation in activity challenges'],
    highlights: ['On-site screening and follow-up', 'Healthier canteen menus', 'A 12-week team challenge'],
    band: 'In our last workplace programme, **84% of staff** took part in screening.',
    clause: 'promoting preventive health care'
  },
  city: {
    headline: 'A whole-neighbourhood approach to healthier living',
    pitch: 'Working with schools, shops, clinics and resident groups in one neighbourhood at a time, so healthy choices are easy everywhere people live and work.',
    facts: ['Baseline survey of the neighbourhood', 'Pledges from local organisations', 'Public results wall'],
    outcomes: ['More organisations making and keeping health pledges', 'Healthier options in local shops and canteens', 'Better awareness of diabetes risk'],
    highlights: ['Brings schools, shops and clinics together', 'Organisations pledge and report back', 'Results shared publicly'],
    band: 'In our pilot neighbourhood, **42 organisations** made and reported on health pledges.',
    clause: 'promoting preventive health care'
  }
};

// Rule-based fit scoring themes (transparent on purpose).
const PROGRAMME_THEMES = {
  schools: ['school', 'education', 'child', 'adolescent', 'student', 'youth', 'anganwadi', 'literacy'],
  plate: ['nutrition', 'food', 'malnutrition', 'diet', 'hunger', 'anaemia', 'women', 'meal'],
  coaching: ['health', 'healthcare', 'diabetes', 'ncd', 'digital', 'mobile', 'rural', 'screening'],
  vendors: ['livelihood', 'skill', 'vocational', 'vendor', 'entrepreneur', 'informal', 'employment'],
  workplaces: ['employee', 'workplace', 'occupational', 'worker', 'workforce', 'wellbeing', 'staff', 'driver'],
  city: ['community', 'urban', 'city', 'slum', 'municipal', 'public health', 'neighbourhood']
};

const SECTORS = [
  'IT & Software','Banking & Financial Services','Insurance','NBFC & Microfinance',
  'Pharmaceuticals','Healthcare & Hospitals','FMCG','Food & Beverages',
  'Automotive','Steel & Metals','Cement & Construction','Infrastructure',
  'Oil & Gas','Power & Energy','Renewable Energy','Chemicals & Fertilisers',
  'Textiles & Apparel','Retail & E-commerce','Telecom','Media & Entertainment',
  'Real Estate','Logistics & Transportation','Aviation','Hospitality & Tourism',
  'Agriculture & Agribusiness','Mining','Consumer Durables & Electronics',
  'Engineering & Capital Goods','Education & EdTech','Conglomerate','Foundation / Trust','Other'
];

// d = days ago the lead was last contacted (null = never), add = days ago added
const SEED_LEADS = [
  ['Meridian Foods','FMCG','child nutrition, school meals, anaemia','Your foundation runs a mid-morning meal programme in 120 government schools.','Ananya Rao','CSR Head','asha',null,1,0,'mer',4.2e7,'Health care, Eradicating hunger, poverty and malnutrition'],
  ['Brightline Pharma','Pharmaceuticals','preventive health care, diabetes screening, rural health','Your rural screening vans covered 300 villages last year.','Dr Kavya Menon','Head, Community Health','asha',null,2,0,'bri',9.6e7,'Health care'],
  ['Northstar Steel','Steel & Metals','school education, adolescent health','Your foundation has rebuilt 40 schools near your plants.','Vikram Shetty','GM, CSR','ravi',null,3,0,'nor',1.8e8,'Education, Health care'],
  ['ByteWave Technologies','IT & Software','digital health, employee wellbeing, STEM education','Your volunteering programme had 6,000 employees take part this year.','Neha Iyer','Director, Social Impact','ravi',null,5,0,'byt',6.1e7,'Education'],
  ['Lotus Hospitals Group','Healthcare & Hospitals','community health camps, NCD screening, urban slums','Your health camps in city slums screened 50,000 people.','Dr Suresh Gowda','CSR Lead','asha',7,20,1,'lot',2.2e7,'Health care'],
  ['Kestrel Bank','Banking & Financial Services','financial literacy, women livelihoods, skill training','Your women entrepreneur programme trained 10,000 micro-business owners.','Meera Pillai','VP, CSR','asha',12,30,1,'kes',3.4e8,'Livelihood enhancement, Gender equality'],
  ['Greenfield Agro','Agriculture & Agribusiness','farmer nutrition, food security, malnutrition','Your farmer producer groups cover three districts.','Rohan Kapoor','Head of Sustainability','ravi',3,15,0,'gre',1.1e7,'Eradicating hunger, poverty and malnutrition, Rural development'],
  ['Crestline Insurance','Insurance','preventive health care, health awareness','Your wellness campaign reached a million policyholders.','Priya Nair','CSR Manager','ravi',16,40,2,'cre',7.5e7,'Health care'],
  ['Harbor Logistics','Logistics & Transportation','driver health, workforce wellbeing, road safety','Your driver welfare centres run at 14 highway hubs.','Farhan Ali','Head, People and CSR','asha',21,45,2,'har',1.6e7,'Health care, Livelihood enhancement'],
  ['Pebble Retail','Retail & E-commerce','street vendors, informal workers, women entrepreneurs','Your marketplace onboarded 20,000 small sellers last year.','Divya Thomas','Social Impact Lead','ravi',9,25,1,'peb',2.9e7,'Livelihood enhancement'],
  ['Silverline Telecom','Telecom','mobile health, rural connectivity','Your rural connectivity programme reached 2,000 villages.','Arjun Desai','CSR Director','asha',4,18,0,'sil',1.2e8,'Rural development, Health care'],
  ['Daily Basket Foods','Food & Beverages','nutrition, healthy eating, food safety','Your reformulation pledge cut sugar across your product range.','Karthik Reddy','Head, Corporate Affairs','ravi',2,12,0,'dai',8.2e6,'Health care, Eradicating hunger, poverty and malnutrition'],
  ['Vista Cement','Cement & Construction','worker health, community development','Your community centres serve families near all six plants.','Lakshmi Varma','CSR Officer','asha',30,60,3,'vis',5.3e7,'Rural development'],
  ['Riverstone Foundation','Foundation / Trust','public health, city health, municipal partnerships','Your foundation partners with three city corporations on public health.','Rahul Bose','Programme Director','asha',1,22,0,'riv',null,''],
  ['Sunpeak Renewables','Renewable Energy','rural livelihoods, clean cooking, environment','Your clean cooking programme reached 15,000 homes.','Nisha Kulkarni','CSR Head','ravi',8,35,1,'sun',3.1e7,'Environment, Rural development'],
  ['Aurora Auto Components','Automotive','school infrastructure, youth skills','Your skills centre trains 800 young people a year.','Aditya Jain','Manager, CSR','ravi',null,6,0,'aur',4.4e7,'Education, Livelihood enhancement']
];
// stage overrides by key
const SEED_STAGE = { lot:'contacted', kes:'follow_up', gre:'replied', cre:'follow_up', har:'follow_up', peb:'contacted', sil:'replied', dai:'replied', vis:'closed', riv:'replied', sun:'contacted' };
const SEED_NOFU = { vis:true };

const SEED_REPLIES = [
  ['gre','rohan.kapoor@greenfieldagro.example','Thanks for writing. Our board meets in January to finalise next year\'s CSR plan. Could you send a short concept note on the Balanced Plate work by then?',3],
  ['sil','arjun.desai@silverlinetelecom.example','This looks relevant to our rural health plans. Can we set up a call next week? Tuesday or Wednesday afternoon works.',4],
  ['dai','karthik.reddy@dailybasket.example','Happy to talk. We are looking at a nutrition awareness partnership for FY27. Please share your annual report.',2],
  ['riv','rahul.bose@riverstonefdn.example','We like the neighbourhood model. Let us discuss how it could work with one of our city partners.',1]
];

// Statutory CSR spending records (made up), in rupees.
const MCA_RECORDS = [
  ['Meridian Foods','Eradicating hunger, poverty and malnutrition','Karnataka',4.2e7,0,'School meal support programme'],
  ['Brightline Pharma','Health care','Maharashtra',9.6e7,1.1e7,'Mobile screening vans'],
  ['Northstar Steel','Education','Odisha',1.8e8,2.4e7,'School rebuilding near plant sites'],
  ['Kestrel Bank','Livelihood enhancement','Maharashtra',3.4e8,0,'Women entrepreneur training'],
  ['Crestline Insurance','Health care','Tamil Nadu',7.5e7,6.0e6,'Health awareness campaign'],
  ['Silverline Telecom','Rural development','Karnataka',1.2e8,1.8e7,'Rural connectivity and e-health kiosks'],
  ['Aurora Auto Components','Education','Haryana',4.4e7,3.2e6,'Youth skills centre'],
  ['Halcyon Chemicals','Health care','Gujarat',6.8e7,9.5e6,'Community health centre support'],
  ['Copperleaf Mining','Rural development','Jharkhand',2.6e8,4.1e7,'Village water and sanitation'],
  ['Bluepeak Power','Health care, Education','Madhya Pradesh',1.5e8,0,'Primary health centre upgrades'],
  ['Saffron Textiles','Livelihood enhancement, Gender equality','Tamil Nadu',2.3e7,2.1e6,'Women weavers collective'],
  ['Orbit Pharma Labs','Health care','Telangana',1.1e8,1.5e7,'Diabetes awareness and screening'],
  ['Kingfisher Grains','Eradicating hunger, poverty and malnutrition','Punjab',3.7e7,4.4e6,'Child nutrition centres'],
  ['Neon Software','Education','Karnataka',2.1e8,0,'Digital classrooms'],
  ['Trident Infra','Health care','Delhi',5.9e7,7.0e6,'Urban health camps for workers'],
  ['Golden Harvest Dairy','Eradicating hunger, poverty and malnutrition, Health care','Gujarat',4.8e7,5.6e6,'Anaemia reduction among adolescent girls'],
  ['Pinnacle Bank','Education, Livelihood enhancement','Maharashtra',4.1e8,3.3e7,'Financial literacy and skills'],
  ['Evergreen Hotels','Livelihood enhancement','Goa',1.4e7,0,'Hospitality skills for youth'],
  ['Summit Cement','Rural development, Health care','Rajasthan',8.7e7,1.2e7,'Community health workers programme'],
  ['Lighthouse Shipping','Health care','Kerala',2.7e7,2.9e6,'Fisherfolk health camps'],
  ['Matrix Electronics','Education','Uttar Pradesh',6.2e7,0,'STEM labs in schools'],
  ['Vertex Insurance','Health care','Karnataka',9.1e7,1.3e7,'Preventive health awareness'],
  ['Coral Beverages','Health care, Sports','Maharashtra',3.3e7,3.9e6,'School sports and healthy habits'],
  ['Redwood Fertilisers','Eradicating hunger, poverty and malnutrition, Rural development','Andhra Pradesh',7.9e7,8.8e6,'Farmer family nutrition'],
  ['Skyline Realty','Slum area development','Maharashtra',4.6e7,6.4e6,'Urban community centres'],
  ['Granite Engineering','Education, Health care','Tamil Nadu',5.4e7,0,'School health check-ups'],
  ['Quantum Telecom','Health care, Rural development','Bihar',1.3e8,2.2e7,'Telemedicine kiosks'],
  ['Maple Foods','Eradicating hunger, poverty and malnutrition','West Bengal',2.9e7,3.1e6,'Community kitchens'],
  ['Ironclad Motors','Livelihood enhancement','Maharashtra',1.9e8,0,'Driver training and welfare'],
  ['Harbor Logistics','Health care, Livelihood enhancement','Tamil Nadu',1.6e7,1.4e6,'Highway driver health centres'],
  ['Sterling Pharma','Health care','Himachal Pradesh',7.2e7,9.9e6,'Hypertension screening'],
  ['Opal Retail','Livelihood enhancement, Gender equality','Karnataka',3.8e7,4.0e6,'Women street vendor support'],
  ['Cobalt Steel','Education','Chhattisgarh',2.2e8,2.8e7,'Residential schools'],
  ['Willow Healthcare','Health care','Karnataka',3.5e7,0,'Cancer screening camps'],
  ['Prism Paints','Environment','Gujarat',4.0e7,0,'Lake restoration'],
  ['Banyan Microfinance','Livelihood enhancement, Health care','Odisha',1.9e7,2.6e6,'Health awareness for borrower groups']
];

const SAMPLE_PROSPECTS = [
  ['Halcyon Chemicals','Chemicals & Fertilisers','community health centres','Already funds community health; a prevention add-on fits Healthy Neighbourhoods.'],
  ['Orbit Pharma Labs','Pharmaceuticals','diabetes awareness and screening','Spends on diabetes screening; Mobile Diabetes Coaching extends it after the camp.'],
  ['Golden Harvest Dairy','Food & Beverages','anaemia, adolescent girls','Anaemia work with girls maps to Balanced Plate and Healthy Schools.'],
  ['Vertex Insurance','Insurance','preventive health awareness','Preventive health focus and unspent CSR; strong fit for coaching.'],
  ['Opal Retail','Retail & E-commerce','women street vendors','Supports women vendors; the vendor training adds a health angle.'],
  ['Ironclad Motors','Automotive','driver training and welfare','Driver welfare spend suits Healthy Workplaces screening at depots.'],
  ['Coral Beverages','Food & Beverages','school sports, healthy habits','School sports and habits fit Healthy Schools directly.'],
  ['Summit Cement','Cement & Construction','community health workers','Health worker programme could carry our prevention modules.'],
  ['Sterling Pharma','Pharmaceuticals','hypertension screening','Screening spend; we add follow-up and lifestyle change.'],
  ['Neon Software','IT & Software','digital classrooms','Digital classrooms could host the Healthy Schools curriculum.'],
  ['Skyline Realty','Real Estate','urban community centres','Community centres are natural hubs for Healthy Neighbourhoods.'],
  ['Quantum Telecom','Telecom','telemedicine kiosks','Telemedicine reach suits mobile coaching in local languages.'],
  ['Banyan Microfinance','NBFC & Microfinance','borrower group health awareness','Women borrower groups are a ready audience for Balanced Plate.'],
  ['Maple Foods','Food & Beverages','community kitchens','Community kitchens can adopt balanced, low-oil menus.'],
  ['Lighthouse Shipping','Logistics & Transportation','fisherfolk health camps','Health camps for fisherfolk could add diabetes screening.']
];

const FUNDING = [
  { title:'Community Health Innovation Grants 2027', funder:'Northwind Health Foundation (fictional)', status:'open', themes:['ncd','health','digital'], region:'international', what:'Grants for community programmes that prevent diabetes and heart disease in low and middle income countries.', amount:'Up to USD 150,000 over two years', deadline:'28 Feb 2027', elig:'Registered nonprofits with FCRA; two years of audited accounts.', fit:'Strong fit for Mobile Diabetes Coaching and Healthy Neighbourhoods.' },
  { title:'School Nutrition Partners Call', funder:'Bright Plate CSR Collective (fictional)', status:'open', themes:['school','nutrition'], region:'india', what:'CSR funding for school-based nutrition and healthy habits programmes in South India.', amount:'Rs 20 to 60 lakh', deadline:'15 Jan 2027', elig:'Schedule VII aligned NGOs with CSR-1 registration.', fit:'Healthy Schools is a direct match; ask for Karnataka schools.' },
  { title:'Women and Livelihoods Fund, Round 3', funder:'Lantern Foundation (fictional)', status:'rolling', themes:['women','livelihood','nutrition'], region:'india', what:'Supports programmes that raise women\'s income and family wellbeing.', amount:'Rs 10 to 40 lakh', deadline:'Rolling, reviewed quarterly', elig:'NGOs working directly with women\'s groups.', fit:'Street Food Vendors (women vendors) and Balanced Plate.' },
  { title:'Digital Health for All Challenge', funder:'Open Health Labs (fictional)', status:'open', themes:['digital','health'], region:'international', what:'Seed funding for mobile and digital tools that improve primary prevention.', amount:'USD 50,000', deadline:'31 Mar 2027', elig:'Pilots with measurable outcomes within 12 months.', fit:'Mobile Diabetes Coaching, framed as a language expansion pilot.' },
  { title:'Urban Wellbeing Partnerships', funder:'Riverbank City Trust (fictional)', status:'upcoming', themes:['health','ncd','city'], region:'india', what:'Multi-year support for neighbourhood health programmes with city partners.', amount:'Rs 50 lakh to 1.5 crore', deadline:'Call opens Feb 2027', elig:'Partnership with a local government body preferred.', fit:'Healthy Neighbourhoods; start the conversation now.' },
  { title:'Employee Health Impact Awards', funder:'WorkWell Alliance (fictional)', status:'open', themes:['health','workplace'], region:'india', what:'Funds workplace health programmes for contract and informal workers.', amount:'Rs 15 lakh', deadline:'20 Jan 2027', elig:'Programmes covering at least 500 workers.', fit:'Healthy Workplaces for a logistics or construction partner.' }
];

const SEED_KNOWLEDGE = [
  { title:'Annual Report 2025', doc_type:'annual_report', programme:null, source_note:'Figures verified Jan 2026', content:'Healthy Futures Trust reached 1.2 lakh people across four states in 2025. Healthy Schools ran in 240 schools; 68% of students reduced sugary drinks. Mobile Diabetes Coaching enrolled 18,000 adults in six languages.' },
  { title:'Healthy Schools programme flyer', doc_type:'flyer', programme:'schools', source_note:'', content:'Year-long curriculum for classes 6 to 9. Teacher training, parent module, school health day, pre and post survey.' },
  { title:'Concept note: Balanced Plate pilot', doc_type:'proposal', programme:'plate', source_note:'Submitted 2025', content:'Pilot in 25 villages with women nutrition volunteers. Plate measurement before and after; cooking demonstrations with local foods.' },
  { title:'Safeguarding and data policy', doc_type:'policy', programme:null, source_note:'Board approved', content:'All personal data is stored securely and shared with funders only in anonymised form.' }
];

const RESEARCH_PROFILES = {
  'halcyon chemicals': { confidence:'high', summary:'A mid-sized chemicals company with a steady CSR budget focused on community health around its two plants in Gujarat.', focus:['community health centres','women\'s health','sanitation'], past:['Supports two community health centres near its plants','Annual health camps for plant villages'], budget:'About Rs 6.8 crore spent last year, with Rs 95 lakh unspent.', fit:'Already funds curative care; a prevention and screening layer would complement it.', best:'city', who:'The CSR Head, usually listed in the annual report\'s CSR section.', opener:'Your community health centres near the Gujarat plants already reach thousands of families each year.' },
  'orbit pharma labs': { confidence:'high', summary:'A pharma company whose foundation runs diabetes awareness and screening camps in Telangana.', focus:['diabetes awareness','screening camps','rural health'], past:['Diabetes screening camps in 60 villages','Awareness drives on World Diabetes Day'], budget:'About Rs 11 crore spent, Rs 1.5 crore unspent.', fit:'Screening finds people at risk; our coaching helps them change habits after the camp.', best:'coaching', who:'Foundation Programme Director.', opener:'Your screening camps in Telangana find many people at risk of diabetes every year.' }
};

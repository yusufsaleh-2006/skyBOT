import { universityData } from "./university.js";

// words too common to be useful for intent matching
const STOP_WORDS = new Set([
  'a','an','the','is','are','was','were','be','been','being','have','has','had',
  'do','does','did','will','would','could','should','may','might','shall','can',
  'need','dare','i','you','he','she','it','we','they','me','him','her','us','them',
  'my','your','his','its','our','their','this','that','these','those','what','which',
  'who','whom','whose','when','where','why','how','and','but','or','nor','so','yet',
  'for','of','in','on','at','to','by','from','with','about','into','through',
  'please','tell','give','know','want','like','need','get','show','find',
]);

function tokenize(text: string): string[] {
  return text.toLowerCase()
    .replace(/[^\w\s]/g, ' ')
    .split(/\s+/)
    .filter(w => w.length > 1 && !STOP_WORDS.has(w));
}

function stem(word: string): string {
  return word
    .replace(/ing$/, '').replace(/tion$/, '').replace(/ies$/, 'y')
    .replace(/ness$/, '').replace(/ment$/, '').replace(/ful$/, '')
    .replace(/ous$/, '').replace(/ive$/, '').replace(/ise$|ize$/, '')
    .replace(/ed$/, '').replace(/ly$/, '').replace(/er$/, '')
    .replace(/est$/, '').replace(/s$/, '');
}

function normalize(text: string): string[] {
  return tokenize(text).map(stem);
}

function scoreAgainst(queryTokens: string[], targetText: string): number {
  const targetSet = new Set(normalize(targetText));
  return queryTokens.filter(t => targetSet.has(t)).length;
}

function escapeRe(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

// word-boundary match so "cs" doesn't fire inside "access" or "across"
function aliasMatches(text: string, alias: string): boolean {
  const re = new RegExp(`(?<![a-z])${escapeRe(alias)}(?![a-z])`, 'i');
  return re.test(text);
}

const INTENTS = [
  { name: 'greeting',       phrases: ['hello','hi','hey','good morning','good afternoon','good evening','howdy','start','welcome','hiya','sup','whats up','what\'s up'] },
  { name: 'how_are_you',    phrases: ['how are you','how are you doing','how\'s it going','how do you do','are you okay','you good','how you doing'] },
  { name: 'personal_share', phrases: ['i\'m stressed','i\'m tired','i\'m sad','i\'m happy','i\'m excited','i had a rough','rough day','not feeling well','feeling down','i\'m struggling','having a bad day','i\'m worried','i\'m nervous','i\'m anxious','i\'m bored','i\'m lonely'] },
  { name: 'datetime',       phrases: ['what day','what date','what time','today\'s date','current time','day is it','what is today','what year','what month'] },
  { name: 'compliment',     phrases: ['you are great','you\'re great','you\'re amazing','you\'re helpful','well done','good job','nice one','you\'re smart','great job','brilliant','you\'re the best','love you','thank you so much','very helpful'] },
  { name: 'courses',        phrases: ['courses','programmes','programs','departments','what do you offer','what can i study','list programmes','available programmes','list of courses','schools offered','study here'] },
  { name: 'fees',           phrases: ['fees','tuition','cost','how much','price','payment','afford','expensive','amount','fee structure','school fees'] },
  { name: 'hostel',         phrases: ['hostel','accommodation','dormitory','room','housing','stay','lodge','boarding','bed space','student accommodation'] },
  { name: 'admission',      phrases: ['admission','apply','application','jamb','utme','requirement','qualify','eligible','waec','neco','nabteb','olevel','direct entry','enrol','register','screening','post-utme','how to get in'] },
  { name: 'facilities',     phrases: ['facilities','infrastructure','laboratory','library','sport','campus','amenities','equipment','internet','wifi','clinic','hospital','mosque','church','cafeteria','student lounge'] },
  { name: 'contact',        phrases: ['contact','phone','call','reach','number','address','location','whatsapp','social media','facebook','instagram','website','twitter','email','find you'] },
  { name: 'leadership',     phrases: ['leadership','management','vice chancellor','vc','chancellor','founder','rector','registrar','who runs','who is in charge','head of','director','faculty','key staff','principal officers'] },
  { name: 'rankings',       phrases: ['ranking','ranked','best','top university','number one','rated','accredited','award','achievement','recognition','position'] },
  { name: 'about',          phrases: ['about','overview','history','established','founded','background','information','general','what is sun','tell me about','skyline university','accreditation'] },
  { name: 'apply',          phrases: ['how to apply','application link','apply now','application portal','application steps','application process','registration','step by step'] },
  { name: 'lms',            phrases: ['lms','portal','elearning','online learning','moodle','student portal','learning system','learning management','login','course materials'] },
  { name: 'postgraduate',   phrases: ['postgraduate','msc','mba','phd','masters','doctorate','pgd','graduate school','spgs','postgrad','higher degree','research degree'] },
  { name: 'scholarship',    phrases: ['scholarship','bursary','financial aid','discount','waiver','sponsor','grant','award','reduce fees','fee reduction','merit award'] },
  { name: 'studentlife',    phrases: ['student life','club','association','event','activities','extracurricular','convocation','sports','recreation','welfare','counselling','students union','cultural week'] },
  { name: 'thanks',         phrases: ['thank you','thanks','appreciate','helpful','great help','well done'] },
  { name: 'bye',            phrases: ['bye','goodbye','see you','later','exit','done','close','that is all','no more'] },
];

const PROGRAM_KEYS = [
  { key: 'computer science',         aliases: ['computer science','bsc computer','compsci'] },
  { key: 'software engineering',     aliases: ['software engineering','software eng','software development'] },
  { key: 'cyber security',           aliases: ['cyber security','cybersecurity','ethical hacking'] },
  { key: 'data science',             aliases: ['data science','data scientist','datascience','machine learning','data analytics','big data'] },
  { key: 'geology',                  aliases: ['geology','geologist','petroleum geology'] },
  { key: 'biology',                  aliases: ['biology','biologist','zoology','botany'] },
  { key: 'chemistry',                aliases: ['chemistry','chemist'] },
  { key: 'biochemistry',             aliases: ['biochemistry','biochem'] },
  { key: 'industrial chemistry',     aliases: ['industrial chemistry','industrial chem'] },
  { key: 'microbiology',             aliases: ['microbiology','microbiologist'] },
  { key: 'physics with electronics', aliases: ['physics with electronics','physics electronics'] },
  { key: 'economics',                aliases: ['economics','economist'] },
  { key: 'accounting',               aliases: ['accounting','accountant','audit'] },
  { key: 'business administration',  aliases: ['business administration','business admin'] },
  { key: 'mass communication',       aliases: ['mass communication','mass comm','journalism','broadcasting','public relations'] },
  { key: 'entrepreneurship',         aliases: ['entrepreneurship','entrepreneur'] },
  { key: 'tourism',                  aliases: ['tourism','hospitality management','hotel management','tourism hospitality'] },
  { key: 'international relations',  aliases: ['international relations','diplomacy','foreign affairs','political science'] },
  { key: 'nursing',                  aliases: ['nursing science','nursing','bnsc'] },
  { key: 'physiotherapy',            aliases: ['physiotherapy','physical therapy','rehabilitation'] },
  { key: 'medical laboratory',       aliases: ['medical laboratory','lab science','bmls','laboratory science'] },
  { key: 'law',                      aliases: ['llb law','llb','barrister','legal studies'] },
  { key: 'postgraduate',             aliases: ['postgraduate','graduate school','spgs'] },
];

export function detectIntent(query: string): string {
  const lower = query.toLowerCase();
  const tokens = normalize(query);
  let best = { name: 'unknown', score: 0 };
  for (const intent of INTENTS) {
    let s = 0;
    for (const phrase of intent.phrases) {
      if (lower.includes(phrase)) s += phrase.split(' ').length * 3;
      s += scoreAgainst(tokens, phrase);
    }
    if (s > best.score) best = { name: intent.name, score: s };
  }
  return best.name;
}

export function detectProgram(query: string): string | null {
  const lower = query.toLowerCase();
  for (const p of PROGRAM_KEYS) {
    const sorted = [...p.aliases].sort((a, b) => b.length - a.length);
    for (const alias of sorted) {
      if (aliasMatches(lower, alias)) return p.key;
    }
  }
  return null;
}

function detectFocusArea(query: string): string {
  const lower = query.toLowerCase();
  if (/fee|cost|how much|price|pay|tuition|amount/i.test(lower)) return 'fee';
  if (/career|job|work|profession|employ|graduate|future|opportunity/i.test(lower)) return 'career';
  if (/require|qualify|eligib|olevel|waec|jamb|utme|entry|accept/i.test(lower)) return 'requirements';
  if (/topic|study|course|learn|subject|curriculum|content/i.test(lower)) return 'topics';
  return 'overview';
}

// Checks if the message looks like the user is asking about a specific
// subject/course but we just don't offer it — e.g. "fees for medicine"
function looksLikeUnknownProgramQuery(query: string): boolean {
  const lower = query.toLowerCase();
  const hasFeeWord = /fee|cost|how much|tuition|price|pay/i.test(lower);
  const hasForWord = /\bfor\b|\babout\b|\bon\b/.test(lower);
  // has meaningful non-stop words after stripping known program aliases
  const tokens = tokenize(lower);
  const hasSubjectWord = tokens.some(t =>
    !['sun','skyline','university','nigeria','programme','program','course','general'].includes(t)
  );
  return hasFeeWord && hasForWord && hasSubjectWord;
}

// For short follow-ups like "what about the fees?" after a specific programme
// was already discussed — only use this when the previous bot message was
// clearly about ONE programme and not a general listing.
function inferProgramFromHistory(query: string, history: { role: string; content: string }[]): string | null {
  const lower = query.toLowerCase();
  const isFollowUp =
    lower.split(/\s+/).length <= 6 &&
    /fee|cost|how much|require|qualify|career|job|topic|what about|more about|tell me more/i.test(lower);

  if (!isFollowUp) return null;

  const lastBot = [...history].reverse().find(m => m.role === 'assistant');
  if (!lastBot) return null;

  const content = lastBot.content.toLowerCase();
  const isListing = content.includes('school of science') || content.includes('school of arts') ||
    content.includes('all programmes') || content.includes('26 across') || content.includes('list of');
  if (isListing) return null;

  for (const pk of PROGRAM_KEYS) {
    const sorted = [...pk.aliases].sort((a, b) => b.length - a.length);
    for (const alias of sorted) {
      if (aliasMatches(content, alias)) return pk.key;
    }
  }
  return null;
}

function getDateTimeString(): string {
  const now = new Date();
  const days = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
  const months = ['January','February','March','April','May','June','July','August','September','October','November','December'];
  const day = days[now.getDay()];
  const date = now.getDate();
  const month = months[now.getMonth()];
  const year = now.getFullYear();
  const hrs = now.getHours();
  const mins = String(now.getMinutes()).padStart(2, '0');
  const ampm = hrs >= 12 ? 'PM' : 'AM';
  const hour12 = hrs % 12 || 12;
  return `Today is **${day}, ${date} ${month} ${year}**, and the time is **${hour12}:${mins} ${ampm}** (server time).`;
}

const greetingReplies = [
  `Hello there! 👋 I'm **skyBOT**, your guide to everything about Skyline University Nigeria. How can I help you today?`,
  `Hey! 😊 Welcome to skyBOT. I'm here to help with courses, fees, admission, and anything else about SUN. What's on your mind?`,
  `Hi! Great to see you. I'm skyBOT — Skyline University Nigeria's assistant. Ask me anything about programmes, fees, hostel, or admission!`,
];

export function buildResponse(intent: string, program: string | null, query: string, history: { role: string; content: string }[]): string {
  const U = universityData;
  const c = U.contact;

  // Programme-specific query — user explicitly named a programme
  if (program && U.programs[program]) {
    const p = U.programs[program];
    const focus = detectFocusArea(query);
    if (focus === 'fee')          return `**Tuition Fee — ${p.title}** 💰\n\n**Annual Fee:** ${p.fee}\n**School:** ${p.school}\n\nFor installment payment plans, contact the Bursary:\n📞 ${c.phone}`;
    if (focus === 'career')       return `**Career Paths — ${p.title}** 🎯\n\n${p.careers}\n\n**School:** ${p.school}\n\nAsk me about requirements or fees for this programme!`;
    if (focus === 'requirements') return `**Entry Requirements — ${p.title}** 📋\n\n${p.requirements}\n\n📞 Admissions: ${c.phone}\n🔗 Apply: ${c.apply}`;
    if (focus === 'topics')       return `**What You'll Study — ${p.title}** 📚\n\n**Key Topics:**\n${p.topics.map(t => `• ${t}`).join('\n')}\n\n**School:** ${p.school}\n\nAsk me about fees, careers, or entry requirements!`;
    return `**${p.title}** 🎓\n\n**School:** ${p.school}\n**Annual Fee:** ${p.fee}\n\n**Overview:** ${p.description}\n\n**Key Topics:**\n${p.topics.map(t => `• ${t}`).join('\n')}\n\n**Career Options:** ${p.careers}\n\n**Entry Requirements:** ${p.requirements}\n\n🔗 Apply at: ${c.apply}`;
  }

  // User seems to be asking about fees for something we don't offer
  if (program === null && looksLikeUnknownProgramQuery(query) && intent === 'fees') {
    return `Hmm, I don't have a programme matching that in our catalogue. 🤔\n\nHere's a quick look at our general fee ranges:\n\n• **Science & IT Programmes:** ${U.fees.scienceIT}\n• **Arts, Management & Social Science:** ${U.fees.artsManagement}\n• **Medical Sciences:** ${U.fees.medical}\n• **Law:** ${U.fees.law}\n• **Postgraduate:** ${U.fees.postgraduate}\n\nYou can also type the name of a specific programme and I'll pull up its exact fee — for example: *"How much is Accounting?"* or *"Computer Science fees"*.\n\n📞 Bursary: ${c.phone}`;
  }

  // Short follow-up that references the previous programme in context
  const inferredProgram = inferProgramFromHistory(query, history);
  if (inferredProgram && U.programs[inferredProgram]) {
    const p = U.programs[inferredProgram];
    const focus = detectFocusArea(query);
    if (focus === 'fee')          return `**Tuition Fee — ${p.title}** 💰\n\n**Annual Fee:** ${p.fee}\n\nContact the Bursary for payment plans: 📞 ${c.phone}`;
    if (focus === 'requirements') return `**Entry Requirements — ${p.title}** 📋\n\n${p.requirements}\n\nApply at: ${c.apply}`;
    if (focus === 'career')       return `**Career Paths — ${p.title}** 🎯\n\n${p.careers}`;
    if (focus === 'topics')       return `**What You'll Study — ${p.title}** 📚\n\n${p.topics.map(t => `• ${t}`).join('\n')}`;
  }

  // General conversation intents
  switch (intent) {
    case 'greeting':
      return greetingReplies[Math.floor(Math.random() * greetingReplies.length)] +
        `\n\nI can help with:\n• 📚 Courses & programmes (26 across 5 schools)\n• 🎓 Admission requirements\n• 💰 Fees & hostel info\n• 📞 Contacts & how to apply\n• ℹ️ About SUN, rankings & leadership`;

    case 'how_are_you':
      return `I'm doing great, thanks for asking! 😄 I'm always ready to help.\n\nIs there something on your mind regarding Skyline University — maybe courses, fees, or admission? I've got you covered. Or if you just want to chat, I'm here for that too! 😊`;

    case 'personal_share': {
      const lower = query.toLowerCase();
      if (/happy|excited|great|good|amazing|fantastic|wonderful/.test(lower)) {
        return `That's wonderful to hear! 😄 Good energy is everything. If there's anything about Skyline University I can help you with today, just let me know!`;
      }
      if (/stress|worried|anxious|nervous/.test(lower)) {
        return `I hear you — school stuff can feel overwhelming sometimes. 😔 Take it one step at a time.\n\nIf any part of the stress is about admission, fees, or choosing a programme, tell me and I'll do my best to clear things up for you. You've got this! 💪`;
      }
      return `Sorry to hear that. 😕 I hope things look up for you soon — you deserve a good day.\n\nWhenever you're ready, I'm here if you have questions about Skyline University. Even small steps forward count. 💙`;
    }

    case 'datetime':
      return `🗓️ ${getDateTimeString()}\n\n*Just a heads up — this is the time on the server, which runs on West Africa Time (WAT, UTC+1).*`;

    case 'compliment':
      return `Aww, thank you so much! 😊 That means a lot. I'm just here doing my best to help.\n\nIs there anything else about Skyline University Nigeria you'd like to know?`;

    case 'courses':
      return `**All Programmes at Skyline University Nigeria** 📚\n\n${U.schools.map(s => `**${s.name}**\n${s.programs.map(p => `• ${p}`).join('\n')}`).join('\n\n')}\n\nAsk me about any specific programme for fees, careers, and requirements!`;

    case 'fees':
      return `**Tuition Fees at SUN** 💰\n\nFees are charged per academic year:\n\n• **Science & IT Programmes:** ${U.fees.scienceIT}\n• **Arts, Management & Social Science:** ${U.fees.artsManagement}\n• **Medical Sciences (Nursing, Physiotherapy, BMLS):** ${U.fees.medical}\n• **Law:** ${U.fees.law}\n• **Postgraduate:** ${U.fees.postgraduate}\n\n💳 **Installment Plans:** Available — contact the Bursary to set yours up.\n\nFor a specific programme, just ask — e.g. *"How much is Accounting?"*\n📞 Bursary: ${c.phone} | ${c.altPhone}`;

    case 'hostel':
      return `**Student Accommodation at SUN** 🏠\n\nSUN provides on-campus hostel accommodation for both male and female students.\n\n**What's included:**\n• Furnished rooms (beds, wardrobes, study area)\n• 24-hour security and campus lighting\n• Shared bathrooms and kitchenette areas\n• Close proximity to lecture halls\n\n**Note:** Places are limited and filled on a first-come, first-served basis — apply early!\n\n**Hostel Fees:**\nRates are set each session by Student Affairs. Contact them for the current figure:\n\n📞 Student Affairs: ${c.phone} | ${c.altPhone}\n🌐 ${c.website}`;

    case 'admission':
      return `**Admission Requirements at SUN** 🎓\n\n**O'Level Results:** ${U.admission.olevel}\n\n**UTME (JAMB):** ${U.admission.utme}\n\n**Direct Entry:** ${U.admission.directEntry}\n\n**International Students:** ${U.admission.international}\n\n**Application Process:**\n1. Visit 👉 ${c.apply}\n2. Enter your JAMB/UTME registration number\n3. Upload your O'Level results (WAEC/NECO/NABTEB)\n4. Pay the application fee\n5. Await your post-UTME screening invitation\n\n**Post-UTME Screening:** ${U.admission.screening}\n\nFor subject-specific requirements, ask about a programme — e.g. *"Requirements for Nursing"*\n\n📞 Admissions Office: ${c.phone}`;

    case 'apply':
      return `**How to Apply to SUN** ✅\n\n1. Go to 👉 ${c.apply}\n2. Create an applicant account\n3. Enter your JAMB/UTME registration number\n4. Upload your O'Level results\n5. Pay the application fee online\n6. Submit and await a screening invitation\n\n**Minimum Requirements:**\n• 5 O'Level credits including English and Maths\n• UTME score of 140+\n\n📞 Need help? Call: ${c.phone}`;

    case 'facilities':
      return `**Campus Facilities at SUN** 🏛️\n\n${U.facilities.map(f => `• ${f}`).join('\n')}\n\nSUN provides a modern, well-equipped campus in Kano State, designed for academic excellence and student wellbeing.`;

    case 'contact':
      return `**Contact Skyline University Nigeria** 📞\n\n📞 Main: ${c.phone}\n📞 Alternative: ${c.altPhone}\n\n🌐 Website: ${c.website}\n📖 LMS Portal: ${c.lms}\n✅ Apply Now: ${c.apply}\n\n📍 Location: ${U.location}\n\n**Social Media:**\n• Facebook: ${c.facebook}\n• Instagram: ${c.instagram}`;

    case 'leadership': {
      const L = U.leadership;
      return `**SUN Principal Officers** 👔\n\n**Founder-Chairman & Chancellor:** ${L.founder}\n${L.founderNote}\n\n**Vice-Chancellor:** ${L.currentVC} (${L.currentVCTitle})\n${L.currentVCNote}\n\n**Pioneer Vice-Chancellor:** ${L.pioneerVC}\n${L.pioneerVCNote}\n\n**Board of Trustees:** ${L.bot.members} members\n${L.bot.role}\n\n**Key Administrative Staff:**\n${L.keyStaff.map(s => `• ${s}`).join('\n')}`;
    }

    case 'rankings':
      return `**SUN Rankings & Recognition** 🏆\n\n• 🥇 ${U.rankings.internationalization}\n• 🥇 ${U.rankings.northwest}\n• 🏅 ${U.rankings.private}\n• 🏅 ${U.rankings.overall}\n\nSUN is especially recognised for international education standards, cultural diversity, and academic quality.`;

    case 'about':
      return `**About Skyline University Nigeria (SUN)** 🏛️\n\n**Full Name:** ${U.name}\n**Location:** ${U.location}\n**Established:** ${U.established}\n**License:** ${U.license}\n\nSUN is a private university committed to quality education and global standards. It's affiliated with Skyline University College (SUC) in Sharjah, UAE, bringing international academic values to Nigeria.\n\n**5 Schools | 26+ Programmes**\n\n🏆 #1 in Internationalization in Nigeria | #1 Private University in North-Western Nigeria\n\n🌐 ${c.website}`;

    case 'lms':
      return `**SUN Learning Management System (LMS)** 💻\n\nThe LMS is where students access course materials, submit assignments, take quizzes, and communicate with lecturers.\n\n🔗 Login at: ${c.lms}\n\nHaving trouble logging in? Contact the ICT Department or your faculty administrator.\n📞 ${c.phone}`;

    case 'postgraduate':
      return `**Postgraduate Programmes — SPGS** 🎓\n\n**School:** ${U.schools[4].name}\n\n**Available Awards:**\n${U.schools[4].programs.map(p => `• ${p}`).join('\n')}\n\nFor entry requirements, fees, and application deadlines:\n📞 ${c.phone}\n🌐 ${c.website}`;

    case 'scholarship':
      return `**Scholarships & Financial Aid at SUN** 🎓\n\nSUN offers merit-based scholarships and bursary support for qualifying students. Installment payment plans are also available.\n\nFor current opportunities and eligibility:\n📞 Bursary / Student Affairs: ${c.phone}\n🌐 ${c.website}`;

    case 'studentlife':
      return `**Student Life at SUN** 🎉\n\n**Clubs & Associations:** Academic, cultural, and sports clubs are active on campus.\n\n**Events:** Annual matriculation, convocation, cultural week, inter-house sports, and community outreach.\n\n**Support Services:** Counselling unit, welfare office, and Student Affairs.\n\nSUN provides a vibrant, inclusive campus community that balances academic excellence with personal development.`;

    case 'thanks':
      return `You're welcome! 😊 Happy to help. Anything else you'd like to know?`;

    case 'bye':
      return `Take care! 👋 It was great chatting with you. Come back anytime you have questions about Skyline University Nigeria. Best of luck! 🎓`;

    default:
      return `I'm here for you! 😊 I can chat about Skyline University Nigeria or just have a general conversation.\n\nFor SUN topics, you can ask about:\n• 📚 Specific courses (e.g. *"Tell me about Computer Science"*)\n• 🎓 Admission requirements\n• 💰 Tuition fees\n• 🏛️ Campus facilities\n• 📞 Contact information\n\nOr just say hi and we can talk! 💬\n\n📞 ${c.phone} | 🌐 ${c.website}`;
  }
}

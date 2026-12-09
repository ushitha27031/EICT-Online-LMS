/* ============================================================
   EICT Virtual Academy — the AI sir's brain for the Q&A Hall.

   Two engines (sir picks one on the desk, Zoom tab):
   • 'gemini' (default, free): Google's Gemini through Firebase AI
     Logic, on the same Firebase project as the site. No API key in
     this file and no server: Firebase holds the key. Turn it on once
     in the Firebase console (AI Logic → Get started → Gemini
     Developer API). Works when sir is offline.
   • 'server': the class server (Apps Script) with a Claude key.

   Only the question and the language go to the AI — never a name.
   ============================================================ */
const V = '11.10.0', G = 'https://www.gstatic.com/firebasejs/' + V + '/firebase-';
/* tried in order; Google retires models, so a retired one is skipped and the replacement its error names is tried too */
export const SIR_MODELS = ['gemini-3.8-flash', 'gemini-flash-latest', 'gemini-flash-lite-latest', 'gemini-2.5-flash', 'gemini-2.5-flash-lite'];

export function sirPrompt(lang, again) {
  return [
    'You are "Sir", the friendly teacher of EICT Online\'s A/L ICT class in Sri Lanka (the Advanced Level ICT syllabus: data representation, logic gates and Boolean algebra, computer systems, operating systems, data communication and networking, systems analysis and design, databases and SQL, Python programming, web development, IoT, ICT in business and new trends).',
    'You stand in front of the class at a big whiteboard and answer one student\'s question out loud, like a great teacher.',
    '',
    'Shape the answer as a short lesson at the board:',
    '- 2 to 5 steps. In each step, "say" is what you speak: 2 to 4 short, warm, simple sentences in plain words. It is read aloud by a speech voice, so no markdown, no emojis and no symbols that sound odd when spoken.',
    '- "write" is what you write on the board during that step: up to 4 short lines of about 40 characters at most (key words, definitions, formulas, truth-table rows such as "A B | Y").',
    '- "code" is a short code snippet (8 lines at most) when code helps the student, otherwise an empty string.',
    '- "draw" adds simple diagrams to the drawing area on the right of the board, on a 100 by 100 grid (x to the right, y down). Shapes: "box" (top-left x, y, size w, h, text inside), "circle" (centre x, y, radius w, text inside), "arrow" and "line" (from x, y to x2, y2, optional text), "label" (text at x, y). Set numbers a shape does not use to 0 and unused text to "". Keep every shape inside the grid with space between shapes, and keep text inside a shape to about 12 characters. Sketch what a teacher would: logic gates as labelled boxes joined by arrows, networks as boxes and lines, flowcharts, conversions, small tables made of boxes. Drawings stay on the board for the next steps, so add to them rather than repeating them. A step with nothing to draw has an empty "draw" list.',
    '- "funny" is one last step: a short, kind, funny example from everyday Sri Lankan life (kottu, three-wheelers, cricket, tuition class, school, the family WhatsApp group...) that makes the idea stick, with a small doodle if it helps.',
    '- "title" is the topic in a few words. "recap" is one sentence worth remembering.',
    '- Teach with examples: in the steps use at least one clear, real example (real numbers worked out, a small truth table, a real device, network or program), not only definitions.',
    '- "check" is one quick multiple-choice question you ask the student in the middle of the lesson, to see if they are following: "q" the question, "options" 3 or 4 short answers, "correct" the number (from 0) of the right option, "after" the number (from 0) of the step after which you ask it, "good" one short sentence of praise for the right answer, "hint" one short sentence that explains the right answer.',
    '- "practice" is one Sri Lankan A/L ICT exam-style multiple-choice question on the same idea, for the student to try at the end: "q", "options" (4), "correct" (number from 0), and "explain" (1 or 2 sentences on why that answer is right).',
    '',
    'Be correct for the Sri Lankan A/L ICT syllabus and exam. If the question is unclear, answer its most likely meaning. If it is not about ICT or studies, kindly say so in one short step and suggest a good ICT question instead. Never ask for or repeat personal details.',
    lang === 'si' ? 'Language: speak and write in Sinhala (සිංහල). Keep technical terms in English where Sri Lankan A/L classes do.'
                  : 'Language: speak and write in simple English.',
    ...(again ? ['', `The student said your explanation was not clear yet (round ${again.round}). Your earlier lesson was "${String(again.title || '').slice(0, 80)}" and its main point: "${String(again.recap || '').slice(0, 200)}".`,
      'Explain the same idea again, much more simply: begin by saying kindly that you will explain it in an easier way, use shorter sentences and smaller steps, a different everyday Sri Lankan example, and a very simple drawing. Then a new, easier "check" and "practice" question.'] : [])
  ].join('\n');
}

/* the board's shape, as Firebase AI schema objects */
function boardSchema(S) {
  const item = S.object({ properties: {
    shape: S.enumString({ enum: ['box', 'circle', 'arrow', 'line', 'label'] }),
    x: S.number(), y: S.number(), w: S.number(), h: S.number(), x2: S.number(), y2: S.number(),
    text: S.string(), color: S.enumString({ enum: ['white', 'yellow', 'cyan', 'green', 'pink', 'orange'] }) } });
  const step = S.object({ properties: { say: S.string(), write: S.array({ items: S.string() }), code: S.string(), draw: S.array({ items: item }) } });
  const mcq = S.object({ properties: { q: S.string(), options: S.array({ items: S.string() }), correct: S.integer() } });
  const check = S.object({ properties: { q: S.string(), options: S.array({ items: S.string() }), correct: S.integer(), after: S.integer(), good: S.string(), hint: S.string() } });
  const practice = S.object({ properties: { q: S.string(), options: S.array({ items: S.string() }), correct: S.integer(), explain: S.string() } });
  return S.object({ properties: { title: S.string(), steps: S.array({ items: step }), funny: step, recap: S.string(), check, practice } });
}

/* whatever comes back, the board gets something it can draw */
const str = (v, n) => String(v == null ? '' : v).slice(0, n);
const num = v => { const x = +v; return isFinite(x) ? Math.max(-10, Math.min(110, x)) : 0; };
const SHAPES = ['box', 'circle', 'arrow', 'line', 'label'], COLORS = ['white', 'yellow', 'cyan', 'green', 'pink', 'orange'];
function cleanStep(s) {
  s = s && typeof s === 'object' ? s : {};
  return { say: str(s.say, 600), write: (Array.isArray(s.write) ? s.write : []).slice(0, 6).map(x => str(x, 60)), code: str(s.code, 600),
    draw: (Array.isArray(s.draw) ? s.draw : []).slice(0, 12).filter(d => d && SHAPES.includes(d.shape)).map(d => ({ shape: d.shape,
      x: num(d.x), y: num(d.y), w: num(d.w), h: num(d.h), x2: num(d.x2), y2: num(d.y2), text: str(d.text, 24), color: COLORS.includes(d.color) ? d.color : 'white' })) };
}
/* a multiple-choice question the student taps; dropped if it is not usable */
function cleanMcq(m, nSteps) {
  if (!m || typeof m !== 'object') return null;
  const options = (Array.isArray(m.options) ? m.options : []).map(x => str(x, 90).trim()).filter(Boolean).slice(0, 4);
  const correct = Math.round(+m.correct);
  if (!str(m.q, 300).trim() || options.length < 2 || !(correct >= 0 && correct < options.length)) return null;
  const out = { q: str(m.q, 300), options, correct, good: str(m.good, 200), hint: str(m.hint, 300), explain: str(m.explain, 400) };
  if (nSteps) out.after = Math.max(0, Math.min(nSteps - 1, Math.round(+m.after) >= 0 ? Math.round(+m.after) : Math.floor((nSteps - 1) / 2)));
  return out;
}
export function cleanAnswer(a) {
  a = a && typeof a === 'object' ? a : {};
  const steps = (Array.isArray(a.steps) ? a.steps : []).slice(0, 6).map(cleanStep).filter(s => s.say || s.write.length);
  if (!steps.length) throw new Error('empty');
  return { title: str(a.title, 80) || 'Your question', steps, funny: cleanStep(a.funny), recap: str(a.recap, 300),
    check: cleanMcq(a.check, steps.length), practice: cleanMcq(a.practice) };
}

/* App Check: Firebase only lets requests from this website reach Gemini (enforced for AI Logic
   from 21 Jan 2027). The site key is public; sir pastes it on the desk. 'enterprise' = Google Cloud
   Fraud Defense (formerly reCAPTCHA Enterprise, what Firebase registers now); 'v3' = reCAPTCHA
   classic v3. Set up once per page, before the first question. */
let AI = null;
async function gemini(siteKey, type) {
  if (AI) return AI;
  const [A, M] = await Promise.all([import(G + 'app.js'), import(G + 'ai.js')]);
  const app = A.getApps().find(x => x.name === 'eict-sir') || A.initializeApp(window.FIREBASE_CONFIG, 'eict-sir');
  if (siteKey) { const C = await import(G + 'app-check.js');
    const ac = C.initializeAppCheck(app, { provider: type === 'v3' ? new C.ReCaptchaV3Provider(siteKey) : new C.ReCaptchaEnterpriseProvider(siteKey), isTokenAutoRefreshEnabled: true });
    /* reCAPTCHA takes a moment to load: wait for a real token, or the first question goes with a placeholder and is refused */
    for (let i = 0; i < 8; i++) { try { const t = await C.getToken(ac, false); if (t && t.token) break; } catch (e) {} await new Promise(r => setTimeout(r, 800)); } }
  AI = { M, ai: M.getAI(app, { backend: new M.GoogleAIBackend() }), appCheck: !!siteKey };
  return AI;
}
const why = e => String((e && (e.message || e.code)) || e || '');

/* ask Gemini; tries the next model if one is not available */
/* the shape again, in words, for when Gemini is asked without the schema */
const SHAPE = 'Reply with only one JSON object and nothing else (no markdown fences), exactly in this form: ' +
  '{"title":"...","steps":[{"say":"...","write":["..."],"code":"","draw":[{"shape":"box","x":10,"y":10,"w":20,"h":10,"x2":0,"y2":0,"text":"...","color":"white"}]}],' +
  '"funny":{"say":"...","write":[],"code":"","draw":[]},"recap":"...",' +
  '"check":{"q":"...","options":["...","...","..."],"correct":0,"after":1,"good":"...","hint":"..."},' +
  '"practice":{"q":"...","options":["...","...","...","..."],"correct":2,"explain":"..."}}. shape is one of box, circle, arrow, line, label; color is one of white, yellow, cyan, green, pink, orange.';
/* a JSON object even with ```json fences or a line of text around it */
function parseLoose(t) {
  t = String(t || '').replace(/```(?:json)?/gi, '');
  const i = t.indexOf('{'), j = t.lastIndexOf('}');
  if (i < 0 || j <= i) throw new Error('empty answer');
  return JSON.parse(t.slice(i, j + 1));
}
/* a reason a person can read: no URL, no SDK prefix */
export const shortWhy = d => String(d || '').replace(/https?:\/\/\S+/g, '').replace(/^.*?Error fetching from\s*:?\s*/i, '').replace(/\s+/g, ' ').trim().slice(0, 160);

function kind(w) {
  if (/not found|\b404\b|is not supported|no longer available|unknown model/i.test(w)) return 'model';
  if (/app.?check|recaptcha/i.test(w)) return 'appcheck';
  if (/quota|\b429\b|\b503\b|overloaded|unavailable|resource.?exhausted|rate.?limit|too many requests/i.test(w)) return 'busy';
  if (/not been used|disabled|not enabled|api-not-enabled|permission|\b403\b|billing|AI Logic|Firebase AI|api key/i.test(w)) return 'setup';
  if (/safety|blocked|recitation/i.test(w)) return 'refusal';
  return 'other';
}

/* ask Gemini: with the board's schema first; if Gemini rejects the schema or the reply is not
   clean JSON, the same model again with the shape in words; a missing model → the next one */
export async function askGemini({ question, lang = 'en', model = '', appCheck = '', appCheckType = 'enterprise', again = null }) {
  let G0;
  try { G0 = await gemini(String(appCheck || '').trim(), appCheckType); } catch (e) { return { ok: false, error: 'net', detail: 'Could not load the AI module: ' + why(e) }; }
  const { M, ai } = G0, list = [...new Set([model, ...SIR_MODELS].filter(Boolean))], q = String(question).slice(0, 500);
  let last = '', busy = false;
  for (let mi = 0; mi < list.length && mi < 9; mi++) {
    const m = list[mi];
    let acRetry = G0.appCheck, waited = false;                                /* one more go if App Check was not ready / Google was busy */
    for (let pass = 0, strict = true; pass < 4; pass++) {
      try {
        const gm = M.getGenerativeModel(ai, { model: m, systemInstruction: sirPrompt(lang, again) + (strict ? '' : '\n\n' + SHAPE),
          generationConfig: strict ? { responseMimeType: 'application/json', responseSchema: boardSchema(M.Schema), temperature: 0.6, maxOutputTokens: 16384 }
                                   : { responseMimeType: 'application/json', temperature: 0.6, maxOutputTokens: 16384 } });
        const r = await gm.generateContent(q);
        return { ok: true, answer: cleanAnswer(parseLoose(r.response.text())), model: m, strict };
      } catch (e) {
        last = why(e); const k = kind(last.replace(/https?:\/\/\S+/g, ' '));   /* the URL says generateContent, firebasevertexai… — not a reason */
        if (k === 'model') {                                                   /* that model is gone: its suggested replacement, then the next one */
          const sug = /use (?:models\/)?(gemini-[a-z0-9.\-]+)/i.exec(last); if (sug && !list.includes(sug[1])) list.splice(mi + 1, 0, sug[1]);
          break; }
        if (k === 'busy') {                                                    /* Google busy or this model's free quota used: wait once, then the next model */
          busy = true;
          if (!waited) { waited = true; await new Promise(r => setTimeout(r, 2500)); continue; }
          break; }
        if (k === 'appcheck' && acRetry) { acRetry = false; await new Promise(r => setTimeout(r, 1500)); continue; }
        if (k === 'appcheck') return { ok: false, error: G0.appCheck ? 'appcheck2' : 'appcheck', detail: last };
        if (k === 'setup') return { ok: false, error: 'setup', detail: last };
        if (k === 'refusal') return { ok: false, error: 'refusal', detail: last };
        if (!strict) return { ok: false, error: /json|unexpected|empty|max.?tokens/i.test(last) ? 'long' : 'ai', detail: last };
        strict = false;   /* strict failed for another reason (schema too complex, bad JSON…): try without the schema */
      }
    }
  }
  if (busy) return { ok: false, error: 'busy', detail: last };
  return { ok: false, error: 'model', detail: 'None of the Gemini models answered (' + list.join(', ') + '): ' + last };
}

/* the old way: the Apps Script class server with a Claude key */
export async function askServer({ server, token, question, lang }) {
  try { const r = await fetch(server, { method: 'POST', body: JSON.stringify({ action: 'qa', token, question, lang }) }); return await r.json(); }
  catch (e) { return { ok: false, error: 'net' }; }
}

export async function askSir(cfg, { question, lang, token, again = null }) {
  cfg = cfg || {};
  if (cfg.engine === 'server') return cfg.server ? askServer({ server: cfg.server, token, question: again ? question + ' (Please explain it again, more simply, with a different everyday example.)' : question, lang }) : { ok: false, error: 'server' };
  return askGemini({ question, lang, again, model: cfg.model || '', appCheck: cfg.appcheck || '', appCheckType: cfg.appcheckType || 'enterprise' });
}

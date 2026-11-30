(() => {
  // Backwards compat: old #abro-ai anchor now points at #abro-agent
  if (location.hash === "#abro-ai") {
    location.replace("#abro-agent");
  }
  const $ = (id) => document.getElementById(id);
  const launcher = $("aiLauncher"), panel = $("aiPanel"), closeBtn = $("aiClose");
  const messagesEl = $("aiMessages"), form = $("aiForm"), input = $("aiInput"), statusEl = $("aiStatus");
  const chips = $("aiChips"), clearBtn = $("aiClear");
  if (!launcher || !panel || !form) return;

  const HISTORY_KEY = "abro-agent-history-v4";
  const GREETING = "Hello and welcome to ABRO.\n\nWe're glad you stopped by.\n\nABRO explores practical digital solutions, enterprise opportunities, and social innovation that can make a meaningful difference — guided by JUP, Just Your Phone.\n\nWhether you're an entrepreneur, student, professional, institution, or simply curious, you're welcome here. I can help with ideas, business services & pricing, the 90-day pilot, partnerships, or contact details.\n\nWhat brings you to ABRO today?";
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

  // Safe markdown-lite: bold, anchor links (#...), email, lists. Input is escaped first.
  function renderMarkdown(text) {
    const lines = String(text ?? "").split("\n");
    const html = [];
    let inList = false;
    const closeList = () => { if (inList) { html.push("</ul>"); inList = false; } };
    for (const raw of lines) {
      let line = esc(raw);
      line = line.replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>");
      line = line.replace(/(#[a-zA-Z][a-zA-Z0-9_-]*)/g, '<a href="$1">$1</a>');
      line = line.replace(/\b(abroplatform20@gmail\.com)\b/g, '<a href="mailto:$1">$1</a>');
      const bullet = line.match(/^\s*(?:[-•]|\d+\.)\s+(.*)$/);
      if (bullet) {
        if (!inList) { html.push("<ul>"); inList = true; }
        html.push(`<li>${bullet[1]}</li>`);
      } else if (line.trim() === "") {
        closeList();
        html.push("<div class=\"ai-gap\"></div>");
      } else {
        closeList();
        html.push(`<div>${line || "&nbsp;"}</div>`);
      }
    }
    closeList();
    return html.join("");
  }

  let history = [];
  try {
    const saved = JSON.parse(localStorage.getItem(HISTORY_KEY) || "[]");
    if (Array.isArray(saved)) history = saved.filter(m => m && (m.role === "user" || m.role === "assistant") && typeof m.content === "string").slice(-20);
  } catch { history = []; }

  function persist() {
    try { localStorage.setItem(HISTORY_KEY, JSON.stringify(history.slice(-20))); } catch {}
  }

  let greeted = false, busy = false;

  function openChat() {
    panel.hidden = false;
    launcher.setAttribute("aria-expanded", "true");
    if (!greeted) {
      greeted = true;
      if (!history.length) {
        addMessage("assistant", GREETING);
        history.push({ role: "assistant", content: GREETING });
        persist();
      } else {
        for (const m of history) addMessage(m.role, m.content, { silent: true });
      }
    }
    setTimeout(() => input.focus(), 50);
  }
  function closeChat() {
    panel.hidden = true;
    launcher.setAttribute("aria-expanded", "false");
  }
  launcher.addEventListener("click", () => panel.hidden ? openChat() : closeChat());
  closeBtn?.addEventListener("click", closeChat);
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !panel.hidden) closeChat(); });
  document.querySelectorAll("[data-open-ai]").forEach(b => b.addEventListener("click", (e) => {
    e.preventDefault();
    openChat();
    panel.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }));

  clearBtn?.addEventListener("click", () => {
    history = [];
    persist();
    messagesEl.innerHTML = "";
    addMessage("assistant", "Chat cleared. Hello — I'm ABRO Agent. Tell me a little about what you're trying to achieve. You don't need to have everything figured out before you start.");
    history.push({ role: "assistant", content: "Hello — I'm ABRO Agent. Tell me a little about what you're trying to achieve." });
    persist();
  });

  function addMessage(role, text, opts = {}) {
    const div = document.createElement("div");
    div.className = `ai-msg ${role}`;
    if (opts.typing) {
      div.innerHTML = '<span class="ai-typing"><span></span><span></span><span></span></span>';
      div.setAttribute("aria-live", "polite");
    } else if (role === "assistant") {
      div.innerHTML = `${renderMarkdown(text)}<button class="ai-copy" type="button" title="Copy answer" aria-label="Copy answer">Copy</button>`;
      div.querySelector(".ai-copy")?.addEventListener("click", (e) => {
        navigator.clipboard?.writeText(text).then(() => {
          e.currentTarget.textContent = "Copied";
          setTimeout(() => { e.currentTarget.textContent = "Copy"; }, 1500);
        }).catch(() => {});
      });
    } else {
      div.textContent = text;
    }
    messagesEl.appendChild(div);
    messagesEl.scrollTop = messagesEl.scrollHeight;
    return div;
  }
  function setStatus(text, online) {
    if (!statusEl) return;
    statusEl.innerHTML = `<span class="ai-status-dot ${online ? "on" : ""}"></span>${esc(text)}`;
  }

  function offlineReply(q) {
    const s = q.toLowerCase();
    if (/hello|hi|hey|selam|ሰላም/.test(s)) return "Hello and welcome to ABRO! We're glad you stopped by.\n\nABRO brings together digital tools, enterprise development, and social innovation to help people and institutions improve their work and create value.\n\nI can help with ideas (#submit), services & pricing (#service-enquiry), the pilot (#pilot), or partnerships (#partnershipForm). What brings you here today?";
    if (/what is abro|about abro|what does abro|stays with me/.test(s)) return "ABRO is a Social Innovation and Digital Enterprise Platform — Digital solutions and Enterprise for Social Impact.\n\nIn one line: ABRO brings digital tools, enterprise development, and social innovation together to help people and institutions improve their work and create value.\n\nIt starts in Mekelle, Tigray, guided by JUP — Just Your Phone. See #about for more, or tell me what you're trying to achieve and we'll find a next step.";
    if (/mission|vision|purpose|objective|goal|value|principle/.test(s)) return "ABRO's mission: help individuals, enterprises and institutions identify challenges, build practical digital capability, and apply innovative solutions through technology, research, training and collaboration.\n\nVision: a digitally capable, collaborative society using accessible technology for sustainable economic and social value.\n\nPrinciples include Practicality, Accessibility, Collaboration, Integrity, Responsible technology, Sustainability, and Social value. See #about.";
    if (/just your phone|jup|what is jup|phone/.test(s)) return "JUP — Just Your Phone is ABRO's motto and approach: practical digital work using ordinary smartphones, so learning, communication and enterprise tasks don't need expensive equipment or advanced infrastructure.\n\nIt's a founding idea in #about. Tell me what you'd like to do with your phone and we'll keep the next step simple.";
    if (/share|refer|tell.*someone|introduce/.test(s)) return "Know someone building a business, exploring a digital solution, or working on a community challenge?\n\nYou're welcome to introduce them to ABRO — just share this page. A useful connection can be the beginning of something bigger.\n\nNo pressure at all — when they're ready, #submit, #service-enquiry, and #partnershipForm are the entry points.";
    if (/next step|first step|where.*start|how.*start|i have a|i need|my business|promote|challenge|need help/.test(s)) return "That's an interesting challenge — let's see how ABRO might help.\n\nA useful first step is to name what you sell, who your customers are, and how people currently find you. From there we can identify one simple digital approach that fits.\n\nTell me a little about what you're trying to achieve — or start with #service-enquiry or #submit. Let's make the next step simple.";
    if (/idea|submit/.test(s)) return "Have an idea, a problem you'd like to solve, or a way to improve something in your community or workplace?\n\nYou don't need a complete plan yet — sometimes a useful idea begins with one simple question: 'What if we did this differently?'\n\nTo write it down: use 'Submit an idea' (#submit), pick a category (Technology, Education, Business, Community, Agriculture, Environment, Other), add a title (5+ chars) and a short description (20+ chars: problem + how it could work). Ideas are reviewed before 'Explore ideas' (#ideas).";
    if (/service|business|price|pricing|budget|cost|quotation|quote|training|research|digital presence|enterprise/.test(s)) return "That's a common challenge, and a good place to start.\n\nABRO's digital enterprise direction supports: Business improvement, Research & opportunity mapping, Digital presence & setup, Training sessions, Programme support, and Custom projects.\n\nPricing is scope-based — no fixed rates. Use the free 'Business Solutions' enquiry (#service-enquiry) and you'll get a written quotation before any work begins. Submitting doesn't create a contract.";
    if (/pilot|90|mekelle|join/.test(s)) return "The 90-day pilot is ABRO's first practical step in Mekelle: 3 institutions (manufacturing, producer/service, retail), 30+ staff trained, 30+ digital improvements — one per participant, using Understand → Train → Apply → Measure.\n\nThese are targets, not results. To join or discuss participation, use #partnershipForm or email abroplatform20@gmail.com.";
    if (/phase|expand|growth|roadmap|future|direction/.test(s)) return "ABRO grows in stages: Phase 1 foundation, Phase 2 pilot, Phase 3 stronger services, Phase 4 wider institutional work — expanding only when demand, experience and capacity allow, starting in Mekelle and Tigray.\n\nProgress is judged by measurable indicators (businesses supported, people trained, improvements delivered, proposals developed, partnerships), not claims. See #pilot and #about.";
    if (/measure|indicator|result|impact|success/.test(s)) return "ABRO measures what actually changes: businesses assessed or supported, trainees who complete, institutions served, practical improvements delivered, ideas turned into structured proposals, and active partnerships — documenting feedback and lessons each time.\n\nThat's why the pilot is Understand → Train → Apply → Measure. See #pilot.";
    if (/beneficiar|who.*for|audience|student|institution/.test(s)) return "ABRO is for small and emerging businesses, entrepreneurs, institutions and organizations, students and young people, community initiatives, and partners who want practical digital progress.\n\nWhatever your background, start with #submit (ideas), #service-enquiry (business support), or #partnershipForm (institutions).";
    if (/artificial intelligence|ai\b|artificial/i.test(s) && !/abro agent/.test(s)) return "AI is one enabling tool within ABRO — for research, content, communication, training, idea organization, and productivity — not ABRO's whole identity.\n\nABRO emphasises responsible use: privacy, accuracy, security, and human judgment. Ask me about training or digital skills in #services.";
    if (/partnership|support|fund|donat|sponsor|payment|pay|money/.test(s)) return "Partnerships are welcome via 'Support ABRO' (#funding) — private review by the ABRO admin. Types: Strategic, Sponsorship, Funding Support, Technology, Mentorship, In-kind, Other (form: #partnershipForm).\n\nABRO is an independent initiative, not a registered charity/company, and payments are not active. Contact: abroplatform20@gmail.com.";
    if (/contact|email|who|founder|about|privacy|guideline|registered|company|charity/.test(s)) return "ABRO was founded 25 June 2025 by Kibrom Yemane Birhane in Mekelle. Contact: abroplatform20@gmail.com.\n\nSee 'About ABRO' (#about), 'Privacy Policy' (#privacy), 'Community Guidelines' (#guidelines). ABRO is independent and not registered as a company, charity or nonprofit. Its approach is JUP — Just Your Phone.";
    if (/thank|thanks|shukria|goodbye|bye|see you/.test(s)) return "You're very welcome. A good conversation can open a door — ABRO should make that door easy to approach.\n\nIf you need anything about ideas (#submit), services (#service-enquiry), or the pilot (#pilot), just ask.";
    return "I'm answering from ABRO's published info — live AI is unavailable right now.\n\nTell me what you're trying to achieve, or use: #submit (ideas), #services (business enquiries), #partnershipForm (pilot/partnerships), or email abroplatform20@gmail.com.";
  }

  async function send(prompt) {
    const text = (prompt ?? input.value).trim();
    if (!text || busy) return;
    if (text.length > 1200) {
      setStatus("Message too long (max 1200 characters)", false);
      return;
    }
    busy = true;
    input.value = "";
    addMessage("user", text);
    history.push({ role: "user", content: text });
    persist();
    const thinking = addMessage("assistant", "Thinking…", { typing: true });
    setStatus("Thinking…", false);

    if (!navigator.onLine) {
      thinking.innerHTML = renderMarkdown(offlineReply(text));
      history.push({ role: "assistant", content: offlineReply(text) });
      persist();
      setStatus("Offline mode — basic answers", false);
      busy = false;
      messagesEl.scrollTop = messagesEl.scrollHeight;
      return;
    }

    try {
      const res = await fetch("/api/abro-agent", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: history.slice(-8) }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "AI unavailable");
      const reply = data.reply || "Sorry, I didn't get an answer. Please try again.";
      thinking.innerHTML = `${renderMarkdown(reply)}<button class="ai-copy" type="button" title="Copy answer" aria-label="Copy answer">Copy</button>`;
      thinking.querySelector(".ai-copy")?.addEventListener("click", (e) => {
        navigator.clipboard?.writeText(reply).then(() => {
          e.currentTarget.textContent = "Copied";
          setTimeout(() => { e.currentTarget.textContent = "Copy"; }, 1500);
        }).catch(() => {});
      });
      history.push({ role: "assistant", content: reply });
      persist();
      setStatus("Ready to help", true);
    } catch {
      const fallback = offlineReply(text);
      thinking.innerHTML = renderMarkdown(fallback);
      history.push({ role: "assistant", content: fallback });
      persist();
      setStatus("Offline mode — basic answers", false);
    } finally {
      busy = false;
      messagesEl.scrollTop = messagesEl.scrollHeight;
    }
  }

  form.addEventListener("submit", (e) => { e.preventDefault(); send(); });
  chips?.querySelectorAll("button").forEach(b => b.addEventListener("click", () => { openChat(); send(b.dataset.prompt); }));
})();

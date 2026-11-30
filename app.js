(() => {
  const cfg = window.ABRO_CONFIG || {};
  const ready = !!(window.supabase && cfg.SUPABASE_URL && cfg.SUPABASE_PUBLISHABLE_KEY);
  const client = ready ? window.supabase.createClient(cfg.SUPABASE_URL, cfg.SUPABASE_PUBLISHABLE_KEY, {
    auth: { autoRefreshToken: true, persistSession: true, detectSessionInUrl: true }
  }) : null;

  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  let ideas = [];

  $("year").textContent = new Date().getFullYear();
  $("menuBtn").addEventListener("click", () => $("nav").classList.toggle("open"));
  $("nav").querySelectorAll("a").forEach(a => a.addEventListener("click", () => $("nav").classList.remove("open")));

  function setMessage(el, text, kind="") { el.textContent = text; el.className = `message ${kind}`; }

  function ideaCard(item) {
    return `<article class="idea-card"><div class="card-meta"><span>${esc(item.category)}</span><span>${new Date(item.created_at).toLocaleDateString()}</span></div><h3>${esc(item.title)}</h3><p>${esc(item.description)}</p><div class="credit">${item.name ? `Shared by ${esc(item.name)}` : "Shared by an ABRO contributor"}</div></article>`;
  }
  function renderIdeas() {
    const q = $("searchInput").value.trim().toLowerCase();
    const cat = $("categoryFilter").value;
    const filtered = ideas.filter(i => (!cat || i.category === cat) &&
      (!q || `${i.title} ${i.description} ${i.category} ${i.name || ""}`.toLowerCase().includes(q)));
    $("ideaCount").textContent = `${filtered.length} ${filtered.length === 1 ? "idea" : "ideas"}`;
    $("ideasGrid").innerHTML = filtered.length ? filtered.map(ideaCard).join("") : `<div class="empty">No approved ideas match that search yet.</div>`;
  }
  async function loadIdeas() {
    if (!client) {
      $("ideasGrid").innerHTML = `<div class="empty">The app configuration or Supabase library is unavailable. Check your connection and config.js.</div>`;
      $("ideaCount").textContent = "Not connected";
      return;
    }
    try {
      const { data, error } = await client.from("ideas").select("id,name,title,category,description,created_at").eq("status","approved").order("created_at",{ascending:false}).limit(60);
      if (error) throw error;
      ideas = data || [];
      renderIdeas();
    } catch (error) {
      $("ideasGrid").innerHTML = `<div class="empty">Could not load ideas: ${esc(error.message || "Connection error")}</div>`;
      $("ideaCount").textContent = "Connection issue";
    }
  }
  $("searchInput").addEventListener("input", renderIdeas);
  $("categoryFilter").addEventListener("change", renderIdeas);

  $("ideaForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const form = e.currentTarget, btn = form.querySelector("button[type=submit]");
    if (!client) return setMessage($("formMessage"), "ABRO is not connected. Please try again later.", "error");
    const f = new FormData(form);
    const payload = {
      name: (f.get("name") || "").trim() || null,
      title: (f.get("title") || "").trim(),
      category: f.get("category"),
      description: (f.get("description") || "").trim(),
      status: "pending"
    };
    btn.disabled = true; btn.textContent = "Sending…";
    try {
      const { error } = await client.from("ideas").insert(payload);
      if (error) throw error;
      form.reset();
      setMessage($("formMessage"), "Thank you. Your idea has been submitted for review.", "success");
    } catch (error) {
      setMessage($("formMessage"), `Submission failed: ${error.message || "Please try again."}`, "error");
    } finally {
      btn.disabled = false; btn.innerHTML = 'Send for review <span>↗</span>';
    }
  });

  $("partnershipForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const form = e.currentTarget;
    const btn = form.querySelector('button[type="submit"]');
    if (!client) return setMessage($("partnershipMessage"), "ABRO is not connected. Please try again later.", "error");
    const f = new FormData(form);
    const payload = {
      organization_name: (f.get("organization_name") || "").trim(),
      contact_person: (f.get("contact_person") || "").trim(),
      email: (f.get("email") || "").trim(),
      partnership_type: f.get("partnership_type"),
      website: (f.get("website") || "").trim() || null,
      proposal: (f.get("proposal") || "").trim()
    };
    btn.disabled = true; btn.textContent = "Submitting…";
    setMessage($("partnershipMessage"), "Sending your proposal…");
    try {
      const { error } = await client.from("partnership_applications").insert(payload);
      if (error) throw error;
      form.reset();
      setMessage($("partnershipMessage"), "Thank you. Your partnership proposal has been received for review.", "success");
    } catch (error) {
      setMessage($("partnershipMessage"), `Submission failed: ${error.message || "Please try again."}`, "error");
    } finally {
      btn.disabled = false;
      btn.innerHTML = 'Submit partnership proposal <span>↗</span>';
    }
  });

  $("serviceRequestForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const form = e.currentTarget;
    const btn = form.querySelector('button[type="submit"]');
    if (!client) return setMessage($("serviceRequestMessage"), "ABRO is not connected. Please try again later.", "error");
    const f = new FormData(form);
    const payload = {
      customer_name: (f.get("customer_name") || "").trim(),
      organization_name: (f.get("organization_name") || "").trim() || null,
      email: (f.get("email") || "").trim(),
      phone: (f.get("phone") || "").trim() || null,
      service_type: f.get("service_type"),
      budget_range: (f.get("budget_range") || "").trim() || null,
      project_description: (f.get("project_description") || "").trim()
    };
    btn.disabled = true; btn.textContent = "Sending…";
    setMessage($("serviceRequestMessage"), "Sending your enquiry…");
    try {
      const { error } = await client.from("service_requests").insert(payload);
      if (error) throw error;
      form.reset();
      setMessage($("serviceRequestMessage"), "Thank you. Your service enquiry has been received. ABRO will review it before discussing any proposal.", "success");
    } catch (error) {
      setMessage($("serviceRequestMessage"), `Enquiry not sent: ${error.message || "Please try again later."}`, "error");
    } finally {
      btn.disabled = false;
      btn.innerHTML = 'Send service enquiry <span>↗</span>';
    }
  });

  function openAdmin() {
    $("adminModal").classList.add("show");
    $("adminModal").setAttribute("aria-hidden","false");
    checkSession();
  }
  function closeAdmin() {
    $("adminModal").classList.remove("show");
    $("adminModal").setAttribute("aria-hidden","true");
  }
  $("adminOpen").addEventListener("click", openAdmin);
  $("adminClose").addEventListener("click", closeAdmin);
  $("adminModal").addEventListener("click", e => { if (e.target === $("adminModal")) closeAdmin(); });

  async function checkSession() {
    if (!client) return setMessage($("loginMessage"), "Supabase is not configured.", "error");
    try {
      const { data: { session } } = await client.auth.getSession();
      if (session) await showAdmin(session.user);
    } catch {
      setMessage($("loginMessage"), "Could not verify your session. Please sign in again.", "error");
    }
  }
  async function showAdmin(user) {
    const { data: isAdmin, error: adminCheckError } = await client.rpc("is_admin");
    if (adminCheckError || isAdmin !== true) {
      await client.auth.signOut();
      showLogin();
      setMessage($("loginMessage"), adminCheckError
        ? "Administrator verification failed. Please try again or contact ABRO support."
        : "This account is not authorized to access the administrator dashboard.", "error");
      return;
    }
    $("loginForm").hidden = true;
    $("adminPanel").hidden = false;
    $("adminEmail").textContent = user.email || "Administrator";
    await Promise.all([loadAdminIdeas(), loadPartnershipApplications(), loadServiceRequests()]);
  }
  function showLogin() { $("loginForm").hidden = false; $("adminPanel").hidden = true; }
  $("loginForm").addEventListener("submit", async e => {
    e.preventDefault();
    if (!client) return setMessage($("loginMessage"), "Supabase is not configured.", "error");
    const f = new FormData(e.currentTarget);
    setMessage($("loginMessage"), "Signing in…");
    const { data, error } = await client.auth.signInWithPassword({
      email: f.get("email"), password: f.get("password")
    });
    if (error) return setMessage($("loginMessage"), error.message, "error");
    setMessage($("loginMessage"), "");
    await showAdmin(data.user);
  });
  $("logoutBtn").addEventListener("click", async () => {
    await client.auth.signOut(); showLogin();
    setMessage($("loginMessage"), "You have signed out.", "success");
  });

  function adminCard(item) {
    const options = ["pending","approved","incubating","declined"].map(s => `<option value="${s}" ${item.status===s?"selected":""}>${s}</option>`).join("");
    return `<article class="admin-card"><div class="card-meta"><span>${esc(item.category)}</span><span>${new Date(item.created_at).toLocaleString()}</span></div><h4>${esc(item.title)}</h4><p>${esc(item.description)}</p><small>${esc(item.name || "Anonymous")}</small><div class="admin-actions"><select aria-label="Change status" data-status="${esc(item.id)}">${options}</select><button class="secondary" data-save="${esc(item.id)}">Save status</button></div></article>`;
  }
  async function loadAdminIdeas() {
    $("pendingList").textContent = "Loading…";
    $("allIdeasList").textContent = "Loading…";
    const { data, error } = await client.from("ideas").select("*").order("created_at",{ascending:false}).limit(100);
    if (error) {
      $("pendingList").textContent = `Could not load admin records: ${error.message}`;
      $("allIdeasList").textContent = "";
      return;
    }
    const rows = data || [];
    const pending = rows.filter(x => x.status === "pending");
    $("pendingList").innerHTML = pending.length ? pending.map(adminCard).join("") : `<div class="empty">No pending submissions.</div>`;
    $("allIdeasList").innerHTML = rows.length ? rows.map(adminCard).join("") : `<div class="empty">No submissions yet.</div>`;
    document.querySelectorAll("[data-save]").forEach(btn => btn.addEventListener("click", async () => {
      const id = btn.dataset.save;
      const select = btn.closest(".admin-card").querySelector(`[data-status="${CSS.escape(id)}"]`);
      btn.disabled = true; btn.textContent = "Saving…";
      const { error: updateError } = await client.from("ideas").update({status:select.value}).eq("id",id);
      btn.disabled = false; btn.textContent = "Save status";
      if (updateError) alert(`Could not update status: ${updateError.message}`);
      else { await loadAdminIdeas(); await loadIdeas(); }
    }));
  }

  function partnershipCard(item) {
    const statuses = ["pending", "reviewing", "approved", "declined"];
    const options = statuses.map(s => `<option value="${s}" ${item.status === s ? "selected" : ""}>${s}</option>`).join("");
    const websiteLine = item.website ? `<p><strong>Website:</strong> ${esc(item.website)}</p>` : "";
    return `<article class="admin-card partnership-admin-card">
      <div class="card-meta"><span>${esc(item.partnership_type)}</span><span>${new Date(item.created_at).toLocaleString()}</span></div>
      <h4>${esc(item.organization_name)}</h4>
      <p><strong>Contact:</strong> ${esc(item.contact_person)} · ${esc(item.email)}</p>
      ${websiteLine}<p class="proposal-text">${esc(item.proposal)}</p>
      <div class="admin-actions"><select aria-label="Partnership application status" data-partnership-status="${esc(item.id)}">${options}</select>
      <button class="secondary" type="button" data-partnership-save="${esc(item.id)}">Save status</button></div>
      <p class="message" data-partnership-message="${esc(item.id)}" role="status"></p>
    </article>`;
  }
  async function loadPartnershipApplications() {
    const list = $("partnershipList");
    list.textContent = "Loading partnership applications…";
    const { data, error } = await client.from("partnership_applications")
      .select("id,organization_name,contact_person,email,partnership_type,website,proposal,status,created_at")
      .order("created_at", { ascending: false }).limit(100);
    if (error) { list.textContent = `Could not load partnership applications: ${error.message}`; return; }
    const rows = data || [];
    list.innerHTML = rows.length ? rows.map(partnershipCard).join("") : `<div class="empty">No partnership applications received yet.</div>`;
    list.querySelectorAll("[data-partnership-save]").forEach(btn => btn.addEventListener("click", async () => {
      const id = btn.dataset.partnershipSave, card = btn.closest(".partnership-admin-card");
      const select = card.querySelector("[data-partnership-status]"), message = card.querySelector("[data-partnership-message]");
      btn.disabled = true; btn.textContent = "Saving…";
      const { error: updateError } = await client.from("partnership_applications").update({ status: select.value }).eq("id", id);
      btn.disabled = false; btn.textContent = "Save status";
      if (updateError) setMessage(message, `Could not update status: ${updateError.message}`, "error");
      else setMessage(message, "Status updated.", "success");
    }));
  }

  function serviceRequestCard(item) {
    const statuses = ["new", "reviewing", "proposal_sent", "accepted", "declined", "completed"];
    const options = statuses.map(s => `<option value="${s}" ${item.status === s ? "selected" : ""}>${s.replaceAll("_"," ")}</option>`).join("");
    return `<article class="admin-card service-admin-card">
      <div class="card-meta"><span>${esc(item.service_type)}</span><span>${new Date(item.created_at).toLocaleString()}</span></div>
      <h4>${esc(item.customer_name)}${item.organization_name ? " — " + esc(item.organization_name) : ""}</h4>
      <p><strong>Email:</strong> ${esc(item.email)}${item.phone ? " · " + esc(item.phone) : ""}</p>
      <p><strong>Budget:</strong> ${esc(item.budget_range || "Not specified")}</p>
      <p class="proposal-text">${esc(item.project_description)}</p>
      <label class="admin-note-label">Private administrator notes
        <textarea class="admin-note-input" data-service-notes="${esc(item.id)}" rows="3" maxlength="3000">${esc(item.admin_notes || "")}</textarea>
      </label>
      <div class="admin-actions"><select aria-label="Service enquiry status" data-service-status="${esc(item.id)}">${options}</select>
      <button class="secondary" type="button" data-service-save="${esc(item.id)}">Save enquiry</button></div>
      <p class="message" data-service-message="${esc(item.id)}" role="status"></p>
    </article>`;
  }
  async function loadServiceRequests() {
    const list = $("serviceRequestsList");
    list.textContent = "Loading service enquiries…";
    const { data, error } = await client.from("service_requests")
      .select("id,customer_name,organization_name,email,phone,service_type,budget_range,project_description,status,admin_notes,created_at")
      .order("created_at", { ascending: false }).limit(100);
    if (error) {
      list.textContent = error.code === "42P01"
        ? "Database setup is not complete yet. Run service_requests_setup.sql in Supabase SQL Editor, then reload this dashboard."
        : `Could not load service enquiries: ${error.message}`;
      return;
    }
    const rows = data || [];
    list.innerHTML = rows.length ? rows.map(serviceRequestCard).join("") : `<div class="empty">No service enquiries received yet.</div>`;
    list.querySelectorAll("[data-service-save]").forEach(btn => btn.addEventListener("click", async () => {
      const id = btn.dataset.serviceSave, card = btn.closest(".service-admin-card");
      const status = card.querySelector("[data-service-status]").value;
      const admin_notes = card.querySelector("[data-service-notes]").value.trim();
      const message = card.querySelector("[data-service-message]");
      btn.disabled = true; btn.textContent = "Saving…";
      const { error: updateError } = await client.from("service_requests").update({ status, admin_notes }).eq("id", id);
      btn.disabled = false; btn.textContent = "Save enquiry";
      if (updateError) setMessage(message, `Could not save: ${updateError.message}`, "error");
      else setMessage(message, "Enquiry updated.", "success");
    }));
  }

  if (client) {
    client.auth.onAuthStateChange((_event, session) => {
      if (!session && !$("adminModal").classList.contains("show")) showLogin();
    });
  }
  loadIdeas();
})();
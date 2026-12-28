const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
const phoneOfficeView = !["localhost", "127.0.0.1", "::1"].includes(location.hostname);

const ui = {
  mode: "simulation",
  connection: { ready: false, installed: false, signedIn: false },
  team: [],
  tasks: [],
  activity: [],
  autopilot: {},
  gmail: { configured: false, connected: false, email: "" },
  emailContacts: [],
  verifiedBusinessEmails: [],
  emailLog: [],
  view: "office",
  selectedEmployee: null,
  selectedTask: null,
  drawerSignature: "",
  zoom: 1,
  toastTimer: null,
};

const statusLabel = {
  planning: "MIRA IS DELEGATING",
  working: "WORKING",
  "manager-review": "MIRA IS REVIEWING",
  "needs-review": "MIRA IS REVIEWING",
  approved: "APPROVED",
  done: "COMPLETE",
  failed: "NEEDS ATTENTION",
  cancelled: "STOPPED",
};

function safe(value = "") {
  return String(value).replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]);
}

function getEmployee(id) {
  return ui.team.find((employee) => employee.id === id);
}

function latestTaskFor(employeeId) {
  return ui.tasks.find((task) => task.assignedTo === employeeId && ["planning", "working", "manager-review", "needs-review"].includes(task.status));
}

function shortText(text = "", limit = 46) {
  const clean = String(text).replace(/\s+/g, " ").trim();
  return clean.length > limit ? `${clean.slice(0, limit - 1)}…` : clean;
}

function initials(name = "") {
  return name.split(/\s+/).map((part) => part[0]).join("").slice(0, 2).toUpperCase();
}

function portraitHair(employee) {
  const shapes = {
    manager: "M9 22C8 10 14 4 24 4c11 0 16 8 15 19l-2 12h-5l-2-8c-2-1-4-3-6-6-3 4-7 7-14 8l-1 7H5z",
    research: "M8 22c-3-5-1-11 4-12-1-6 5-9 9-6 4-5 11-2 12 3 7 1 9 7 6 12l-2 14h-5l-1-10c-3-1-6-3-8-6-2 4-6 6-12 7l-1 9H6z",
    designer: "M8 23c-2-8 2-15 8-17 1-5 8-7 12-3 8-2 15 5 12 12 5 5 1 13-4 15l-2 14h-5l-1-10c-4-1-7-4-9-7-3 4-6 6-12 7l-1 10H6z",
    builder: "M10 20 7 11l9 4 1-10 7 8 6-10 2 11 10-5-4 12-2 13h-5l-1-10c-4-1-7-3-9-7-3 4-6 6-11 7l-1 10H6z",
    outreach: "M8 23c-2-9 2-16 9-17 4-5 11-3 13 2 8 0 12 7 8 14l-2 14h-5l-1-10c-4-1-7-4-8-8-3 5-7 7-13 8l-1 9H6z",
    video: "M8 22c-4-8 1-17 9-18 5-5 15-3 18 4 7 1 10 9 6 15l-2 16h-5l-1-10c-4-1-7-4-9-8-4 4-8 6-14 6l-1 8H6z",
    copy: "M8 23c-3-9 1-17 9-19 7-4 15 0 17 6 8 2 9 10 5 16l-1 13h-5l-1-10c-4-1-7-4-9-8-3 5-8 7-14 8l-1 8H6z",
  };
  return shapes[employee.id] || shapes.manager;
}

function portraitAccessory(employee) {
  const details = {
    manager: '<path d="m35 10 1.4 3 3.1.4-2.3 2.1.6 3.1-2.8-1.6-2.8 1.6.6-3.1-2.3-2.1 3.1-.4z" fill="#ffd16f" stroke="#8c642e" stroke-width=".7"/>',
    research: '<g fill="none" stroke="#275d5c" stroke-width="1.5"><circle cx="18" cy="23" r="4.3"/><circle cx="30" cy="23" r="4.3"/><path d="M22.3 23h3.4M13.7 22h-2"/></g>',
    designer: '<path d="m36 8 1.5 4.5L42 14l-4.5 1.5L36 20l-1.5-4.5L30 14l4.5-1.5zM14 11l1 3 3 1-3 1-1 3-1-3-3-1 3-1z" fill="#fff4fb" stroke="#934f77" stroke-width=".8"/><circle cx="35" cy="31" r="2.4" fill="#f7a2c7"/>',
    builder: '<g fill="none" stroke="#273b69" stroke-width="2.2"><path d="M10 23c0-19 28-23 29 0"/><path d="M8 21v9m33-9v9" stroke-linecap="round"/></g><rect x="36" y="22" width="5" height="10" rx="2" fill="#54c8d5"/>',
    outreach: '<g fill="none" stroke="#663d31" stroke-width="1.8"><path d="M9 23c0-17 27-21 29-1v5"/><path d="M11 24v6m25-5v4" stroke-linecap="round"/><path d="M36 30q5 0 5 4t-5 3" stroke-linecap="round"/></g>',
    video: '<path d="M12 11h24v19H12z" fill="#d7e5ff" stroke="#496c99" stroke-width="1.4"/><path d="m21 15 9 5-9 5z" fill="#496c99"/><circle cx="15" cy="14" r="1" fill="#fff"/><circle cx="33" cy="27" r="1" fill="#fff"/>',
    copy: '<g fill="none" stroke="#8d4d62" stroke-width="1.4" stroke-linecap="round"><path d="M13 12h22v18H13z"/><path d="M17 17h14M17 21h14M17 25h9"/></g><path d="m34 11 3 3-8 9-4 1 1-4z" fill="#f7bb72" stroke="#8d4d62" stroke-width=".9"/>',
  };
  return details[employee.id] || "";
}

function avatarPortrait(employee, className = "") {
  const skin = employee.skin || "#c58e6d";
  const hair = employee.hair || "#473b35";
  const shirt = employee.shirt || "#52685d";
  return `<span class="avatar-portrait ${className} avatar-${safe(employee.id)}" style="background:${safe(employee.avatarBg)};color:${safe(employee.avatarInk)}" role="img" aria-label="${safe(employee.name)}"><svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="24" fill="${safe(employee.avatarBg)}"/><path d="M4 49c2-11 9-16 20-16s18 5 20 16" fill="${safe(shirt)}"/><path d="M19 31h10v8H19z" fill="${safe(skin)}"/><ellipse cx="24" cy="23" rx="12" ry="14" fill="${safe(skin)}"/><path d="${portraitHair(employee)}" fill="${safe(hair)}"/><path d="M19 24h1m8 0h1" stroke="#342e2b" stroke-width="2.2" stroke-linecap="round"/><path d="M21 30q3 2 6 0" fill="none" stroke="#935d4d" stroke-width="1.2" stroke-linecap="round"/>${portraitAccessory(employee)}</svg></span>`;
}

function sceneHairMarkup(employee, hair) {
  const shapes = {
    manager: `<path d="M33 29c-3-15 5-25 18-25 13 0 21 10 18 25l-3 31-8-8-2-18c-4-2-8-6-10-11-3 7-8 11-17 13l-2 17-7 8z" fill="${hair}"/>`,
    research: `<path d="M32 29c-5-4-4-13 2-16-1-7 7-12 13-8 5-6 16-3 17 4 8 2 10 12 4 18l-2 17-7-5-1-13c-6-1-11-4-14-9-3 7-8 10-15 12l-1 14-7 2z" fill="${hair}"/>`,
    designer: `<path d="M32 29c-4-7-1-17 6-20 1-8 11-11 17-6 10-2 18 7 14 16 7 6 3 17-5 20l-2 17-8-5-1-13c-5-2-9-5-12-10-4 6-10 9-18 10l-2 17-7 2z" fill="${hair}"/><path d="M29 18Q49 1 72 18L69 25Q50 18 31 25z" fill="#ad5b8a"/><circle cx="64" cy="17" r="4" fill="#ffd0e4"/>`,
    builder: `<path d="M32 28 27 13l13 5 2-14 9 12L61 4l2 14 12-8-6 20-3 22-7-8-1-16c-6-1-11-4-14-9-3 6-7 9-14 11l-1 21-7 2z" fill="${hair}"/>`,
    outreach: `<path d="M32 29c-4-12 1-22 12-25 9-3 20 3 22 13 9 3 9 14 2 20l-3 18-7-7-1-14c-7-1-12-5-15-11-3 7-8 11-16 12l-1 18-7 2z" fill="${hair}"/>`,
    video: `<path d="M32 29c-4-8 0-18 9-20 4-7 17-7 21 2 9 3 11 14 3 20l-2 18-8-7-1-14c-6-1-10-4-13-9-4 6-10 9-18 10l-1 17-7 2z" fill="${hair}"/><path d="M28 14 51 7 73 15 51 22z" fill="#496c99"/><path d="M51 22v5" stroke="#d9e6f5" stroke-width="3"/>`,
    copy: `<path d="M32 29c-4-10 1-21 12-24 11-3 21 4 21 14 8 5 6 15-2 19l-2 17-8-6-1-14c-6-2-10-5-13-10-4 6-10 9-18 10l-1 17-7 2z" fill="${hair}"/><path d="M35 9q14-10 29 1l-2 9q-13-7-26 1z" fill="#e8a1b0"/>`,
  };
  return shapes[employee.id] || shapes.manager;
}

function sceneAccessoryMarkup(employee, skin) {
  const details = {
    manager: '<path d="m67 17 2 4 4 .6-3 2.7.8 4-3.8-2-3.8 2 .8-4-3-2.7 4-.6z" fill="#ffd16f" stroke="#8c642e" stroke-width="1"/><circle cx="32" cy="46" r="2.4" fill="#e8ad5f"/>',
    research: '<g fill="none" stroke="#275d5c" stroke-width="1.8"><circle cx="42" cy="31" r="5.5"/><circle cx="58" cy="31" r="5.5"/><path d="M47.5 31h5M36.5 30h-3M63.5 30h3"/></g><circle cx="38" cy="39" r=".8" fill="#9c6b55"/><circle cx="42" cy="41" r=".8" fill="#9c6b55"/>',
    designer: '<path d="m68 11 2.2 5.8L76 19l-5.8 2.2L68 27l-2.2-5.8L60 19l5.8-2.2z" fill="#ffeaf5" stroke="#934f77" stroke-width="1.3"/><circle cx="35" cy="48" r="3" fill="#f1a2c3"/><circle cx="76" cy="37" r="2.4" fill="#cc70a0"/>',
    builder: '<g fill="none" stroke="#25385f" stroke-width="3"><path d="M31 29C31 5 69 5 69 29"/><path d="M30 25v15M70 25v15" stroke-linecap="round"/></g><rect x="66" y="27" width="8" height="16" rx="4" fill="#57d4d7" stroke="#2b6c76" stroke-width="1"/>',
    outreach: `<g fill="none" stroke="#59372e" stroke-width="2.6"><path d="M31 29c0-23 37-26 38-1v10"/><path d="M30 27v13M70 27v12" stroke-linecap="round"/><path d="M69 42q9 0 9 6t-9 5" stroke-linecap="round"/></g><circle cx="76" cy="51" r="2" fill="${skin}"/>`,
    video: '<path d="M30 13h40v26H30z" fill="#dce8fb" stroke="#496c99" stroke-width="2"/><path d="m46 18 14 8-14 8z" fill="#496c99"/><path d="M34 9h31" stroke="#dce8fb" stroke-width="3"/>',
    copy: '<g fill="none" stroke="#a55770" stroke-width="2.4" stroke-linecap="round"><path d="M34 15h32v27H34z"/><path d="M40 22h20M40 28h20M40 34h13"/></g><path d="m64 13 6 5-18 21-8 3 2-8z" fill="#f3c278" stroke="#a55770" stroke-width="1.5"/>',
  };
  return details[employee.id] || "";
}

function sceneOutfitMarkup(employee) {
  const details = {
    manager: '<path d="M39 69l11 11 11-11 8 31H31z" fill="#f5e9ff" opacity=".9"/><path d="M50 80l-4 11 4 10 4-10z" fill="#ffd16f"/>',
    research: '<path d="M39 70l11 9 11-9 8 30H31z" fill="#d7fff1" opacity=".85"/><path d="M48 80l2 8 2-8" fill="none" stroke="#36b28d" stroke-width="2"/>',
    designer: '<path d="M39 70l11 9 11-9 8 30H31z" fill="#fde7f1" opacity=".9"/><path d="m50 78 3 7-3 6-3-6z" fill="#f3acd0"/><circle cx="50" cy="94" r="2.3" fill="#9a4d76"/>',
    builder: '<path d="M39 70l11 8 11-8 8 30H31z" fill="#c9f7ff" opacity=".8"/><path d="M50 80v19m-5-6h10" stroke="#38c1d0" stroke-width="2"/>',
    outreach: '<path d="M39 70l11 9 11-9 8 30H31z" fill="#ffe2cf" opacity=".85"/><path d="M47 80l3 8 3-8m-3 8v12" fill="none" stroke="#ffe0a0" stroke-width="2"/>',
    video: '<path d="M39 70l11 8 11-8 8 30H31z" fill="#dfe9fa" opacity=".9"/><path d="M45 81h10v8H45z" fill="#496c99"/><path d="m48 82 5 3-5 3z" fill="#fff"/>',
    copy: '<path d="M39 70l11 9 11-9 8 30H31z" fill="#fde6eb" opacity=".9"/><path d="M44 81h12v13H44z" fill="#fff8f8" stroke="#a55770" stroke-width="1.2"/><path d="M47 85h7m-7 3h7m-7 3h4" stroke="#a55770" stroke-width="1"/>',
  };
  return details[employee.id] || "";
}

function employeeMode(employee) {
  const task = latestTaskFor(employee.id);
  if (!task) return "idle";
  if (task.status === "needs-review") return "reviewing";
  if (task.status === "manager-review") return employee.kind === "manager" ? "reviewing" : "idle";
  if (task.status === "planning") return employee.kind === "manager" ? "working" : "idle";
  if (task.status === "working") return "working";
  return "idle";
}

function renderWindow(x, index) {
  const y = 91 + (index % 2 ? 3 : 0);
  const w = 158;
  return `<g class="room-feature">
    <rect x="${x}" y="${y}" width="${w}" height="174" rx="2" class="window-glass"/>
    <path d="M${x + 52} ${y}v174M${x + 106} ${y}v174M${x} ${y + 81}h${w}" class="window-frame"/>
    <path d="M${x + 5} ${y + 133}h${w - 10}M${x + 90} ${y + 5}v70" stroke="#bdd1d1" stroke-width="2" opacity=".65"/>
    <path d="M${x + 12} ${y + 144}l32 -35 22 25 25 -47 38 56" fill="#c3d7d2" opacity=".55"/>
    <rect x="${x + 16}" y="${y + 10}" width="26" height="156" class="sun-stripe"/>
  </g>`;
}

function renderPlant(x, y, scale = 1) {
  return `<g transform="translate(${x} ${y}) scale(${scale})" class="room-feature">
    <path d="M16 0C-3 6 4 23 16 27 24 16 25 7 16 0ZM23 13C34 3 42 13 37 23 29 28 24 22 23 13ZM14 19C0 14 -3 27 7 33 15 31 18 27 14 19Z" class="room-plant"/>
    <path d="M8 31h29l-4 31H13z" class="room-pot"/><ellipse cx="22.5" cy="31" rx="14.5" ry="4" fill="#db9c6c"/>
  </g>`;
}

function personMarkup(employee, cx, headY, mode, assignedTask) {
  const skin = employee.skin || "#c58e6d";
  const hair = employee.hair || "#473b35";
  const shirt = employee.shirt || "#52685d";
  const pants = employee.pants || "#34433c";
  const task = assignedTask ? shortText(assignedTask.title, 32) : "Available for a task";
  const activity = mode === "working" || mode === "reviewing";
  const pillClass = assignedTask?.mode === "live" ? "bubble-live" : activity ? "bubble-sim" : "bubble-idle";
  const pillLabel = assignedTask?.mode === "live" ? "LIVE" : activity ? "PREVIEW" : "AVAILABLE";
  const localX = cx - 49;
  const bodyClass = mode === "working" ? "employee-working" : mode === "reviewing" ? "employee-reviewing" : "employee-idle";
  return `<g class="${bodyClass}" aria-label="${safe(employee.name)}, ${safe(employee.role)}">
    <g transform="translate(${localX} ${headY})"><g class="avatar-shape">
      <ellipse cx="50" cy="94" rx="32" ry="19" fill="#45504b" opacity=".14"/>
      <path d="M24 81c2-24 1-37 5-47 4-10 14-15 22-15s19 5 23 15c4 10 3 24 5 47l-10 13H32z" fill="#4d5a54"/>
      <path d="M35 69h30l10 29H25z" fill="${shirt}"/>
      <path d="M39 69l11 9 11-9 7 31H32z" fill="${employee.shirtLight || "#71857a"}" opacity=".78"/>
      <path d="M42 46h16v24c-4 5-12 5-16 0z" fill="${skin}"/>
      <ellipse cx="50" cy="31" rx="17" ry="20" fill="${skin}" class="employee-face"/>
      ${sceneHairMarkup(employee, hair)}
      <path d="M38 27q3-2 6 0M56 27q3-2 6 0" fill="none" stroke="#4a3a31" stroke-width="1.2" stroke-linecap="round"/>
      <ellipse cx="42" cy="31" rx="1.45" ry="2" fill="#352d29"/><ellipse cx="58" cy="31" rx="1.45" ry="2" fill="#352d29"/>
      <path d="M50 32l-1 4" fill="none" stroke="#a36d59" stroke-width="1" stroke-linecap="round"/>
      <path d="M46 40q4 3 8 0" fill="none" stroke="#8e5c4e" stroke-width="1.4" stroke-linecap="round"/>
      ${sceneAccessoryMarkup(employee, skin)}
      <path d="M31 78c-11 1-18 6-22 12M69 78c12 1 18 6 22 12" fill="none" stroke="${skin}" class="avatar-arm"/>
      <path d="M27 100h46l-7 24H34z" fill="${pants}"/>
      <path d="M37 96v-7M63 96v-7" stroke="#e0e4dc" stroke-width="2" opacity=".6"/>
      ${sceneOutfitMarkup(employee)}
    </g></g>
    <g class="scene-label">
      <rect x="${cx - 52}" y="${headY - 14}" width="104" height="20" rx="6" fill="#fffefa" opacity=".97"/>
      <circle cx="${cx - 42}" cy="${headY - 4}" r="3" fill="${mode === "working" ? "#64a183" : mode === "reviewing" ? "#e2a45b" : "#b7c2b8"}"/>
      <text x="${cx - 35}" y="${headY}" class="employee-label-name">${safe(employee.name)}${employee.kind === "manager" ? " · MGR" : ""}</text>
    </g>
    <g transform="translate(${cx - 49} ${headY + 106})">
      <rect width="98" height="16" rx="5" class="${pillClass}"/>
      <text x="6" y="10.8" class="employee-status-pill" fill="${assignedTask?.mode === "live" ? "#52876d" : activity ? "#b08243" : "#89928a"}">${pillLabel}</text>
      ${activity ? `<circle cx="77" cy="8" r="1.6" fill="#b58b50" class="typing-dots"/><circle cx="83" cy="8" r="1.6" fill="#b58b50" class="typing-dots" style="animation-delay:.15s"/><circle cx="89" cy="8" r="1.6" fill="#b58b50" class="typing-dots" style="animation-delay:.3s"/>` : `<text x="94" y="10.8" text-anchor="end" class="employee-label-role">•</text>`}
    </g>
    <title>${safe(employee.name)} — ${safe(employee.role)} — ${safe(task)}</title>
  </g>`;
}

function renderDesk(employee, cx, y, mode, assignedTask, front = false) {
  const deskLeft = cx - (front ? 120 : 113);
  const tableWidth = front ? 240 : 226;
  const topDepth = front ? 33 : 30;
  const topY = y;
  const monitorX = cx - 23;
  const personY = y - (front ? 147 : 145);
  const id = safe(employee.id);
  const taskText = assignedTask ? shortText(assignedTask.title, 25) : "Available";
  const chair = `<path d="M${cx - 25} ${y - 76}q2 -27 24 -27 22 0 24 27l-5 31h-38z" fill="#68746c"/><path d="M${cx - 29} ${y - 47}h58v7h-58zM${cx} ${y - 39}v22" fill="#58635c"/>`;
  const screenColor = mode === "working" ? "#bfe0d5" : mode === "reviewing" ? "#f4dbaf" : "#d8e7e5";
  return `<g class="desk-group employee-${mode === "working" ? "working" : mode === "reviewing" ? "reviewing" : "idle"}" data-employee="${id}" tabindex="0" role="button" aria-label="Open ${safe(employee.name)}'s details">
    <ellipse class="desk-shadow" cx="${cx}" cy="${y + 80}" rx="168" ry="31"/>
    ${chair}
    ${personMarkup(employee, cx, personY, mode, assignedTask)}
    <polygon points="${deskLeft + 14},${topY + topDepth} ${deskLeft + tableWidth - 12},${topY + topDepth} ${deskLeft + tableWidth - 12},${topY + topDepth + 65} ${deskLeft + 14},${topY + topDepth + 65}" class="desk-face"/>
    <polygon points="${deskLeft + tableWidth - 12},${topY + topDepth} ${deskLeft + tableWidth + 5},${topY + 7} ${deskLeft + tableWidth + 5},${topY + 72} ${deskLeft + tableWidth - 12},${topY + topDepth + 65}" class="desk-side"/>
    <polygon points="${deskLeft},${topY + 9} ${deskLeft + tableWidth - 16},${topY - 18} ${deskLeft + tableWidth + 7},${topY + 9} ${deskLeft + 16},${topY + 39}" class="desk-top"/>
    <path d="M${deskLeft + 31} ${topY + 42}v61m${tableWidth - 62} -61v61" class="desk-leg"/>
    <g transform="translate(${monitorX} ${topY - 39})">
      <path d="M-15 0h45v29h-45z" class="monitor-shell" rx="2"/><rect x="-11" y="4" width="37" height="20" rx="1" fill="${screenColor}" class="monitor-screen"/>
      <path d="M-5 9h19M-5 13h24M-5 17h15" stroke="#83a9a0" stroke-width="1.5" opacity=".75"/>
      <path d="M7 29v7m-9 0h18" stroke="#727e76" stroke-width="2" stroke-linecap="round"/>
      ${mode === "working" ? `<rect x="-4" y="19" width="10" height="3" rx="1.5" fill="#7eb69e" class="monitor-glow"/>` : ""}
    </g>
    <g transform="translate(${deskLeft + 64} ${topY + 11})"><path d="M-17 1h34l-3 9h-28z" class="keyboard"/><path d="M-12 4h24M-10 7h19" stroke="#9ca49a" stroke-width="1" opacity=".75"/></g>
    ${employee.kind === "manager" || employee.id === "builder" ? `<g transform="translate(${deskLeft + tableWidth - 34} ${topY + 1})"><path d="M0 0v-17" class="lamp-stem"/><path d="M-9 -21h19l-4 9H-6z" class="lamp-shade"/><circle cx="0" cy="-10" r="13" fill="#f9ce8b" opacity=".19"/></g>` : ""}
    ${employee.id === "research" || employee.id === "outreach" ? renderPlant(deskLeft + tableWidth - 13, topY - 6, .39) : ""}
    <text x="${cx}" y="${y + topDepth + 52}" text-anchor="middle" class="desk-task">${safe(taskText)}</text>
    <rect x="${deskLeft - 2}" y="${topY - 29}" width="${tableWidth + 20}" height="${topDepth + 120}" fill="transparent"/>
  </g>`;
}

function pixelAvatar(employee, x, floorY, mode, scale) {
  const skin = employee.skin || "#c58e6d";
  const hair = employee.hair || "#473b35";
  const shirt = employee.shirt || "#52685d";
  const pants = employee.pants || "#34433c";
  const face = `<rect x="25" y="13" width="24" height="25" fill="${skin}" stroke="#493b35" stroke-width="2"/><path d="M31 28h2m10 0h2" stroke="#382b28" stroke-width="2.5" stroke-linecap="square"/><path d="M34 34h7" stroke="#9a5f53" stroke-width="2"/>`;
  const hairStyles = {
    manager: `<path d="M23 15V8h6V4h17v4h6v13h-5v-5h-6v-4H32v6h-8z" fill="${hair}"/>`,
    research: `<path d="M22 17V8h5V4h7V1h12v5h5v11h-5v-4H30v7h-8z" fill="${hair}"/><rect x="20" y="14" width="4" height="17" fill="${hair}"/>`,
    designer: `<path d="M22 15V8h6V4h8V1h12v5h5v12h-5v-5H31v7h-9z" fill="${hair}"/><path d="M42 4h8v5h-8z" fill="#c9679a"/>`,
    builder: `<path d="M22 15V8h7V4h17v4h6v13h-5v-6H30v6h-8z" fill="${hair}"/><path d="M20 18h4v11h-4zm32-1h4v11h-4z" fill="#465d78"/>`,
    video: `<path d="M23 15V8h6V4h15v4h7v12h-5v-5H30v6h-7z" fill="${hair}"/><path d="M27 4h20v4H27z" fill="#496c99"/>`,
    copy: `<path d="M22 16V8h6V4h9V1h11v6h5v12h-5v-5H30v7h-8z" fill="${hair}"/><path d="M26 6h20v4H26z" fill="#d7849a"/>`,
    outreach: `<path d="M22 17V8h6V4h15v4h7v14h-5v-7H30v8h-8z" fill="${hair}"/><path d="M28 4h17v4H28z" fill="#79563f"/>`,
  };
  const accessory = {
    manager: `<path d="M43 10l3-6 3 6h-2v5h-3v-5z" fill="#f0bd58"/>`,
    research: `<path d="M24 20h9v7h-9zm15 0h9v7h-9zm-6 3h6" fill="none" stroke="#275d5c" stroke-width="1.5"/>`,
    designer: `<path d="M49 8l2 4 4 2-4 2-2 4-2-4-4-2 4-2z" fill="#ffe79c" stroke="#855b3f"/>`,
    builder: `<path d="M24 12h25v3H24z" fill="#e7cf9a"/><rect x="44" y="22" width="6" height="8" fill="#61c7ce"/>`,
    video: `<rect x="42" y="20" width="9" height="8" fill="#d9e7ff" stroke="#3f5e8b"/><path d="M45 21l5 3-5 3z" fill="#3f5e8b"/>`,
    copy: `<path d="M45 18h8v12h-8z" fill="#fff5f2" stroke="#a55770"/><path d="M47 21h4m-4 3h4m-4 3h3" stroke="#a55770"/>`,
    outreach: `<path d="M23 18q0-7 8-7h14q8 0 8 7" fill="none" stroke="#34313b" stroke-width="3"/><path d="M50 28q7 0 6 5" fill="none" stroke="#34313b" stroke-width="2"/>`,
  }[employee.id] || "";
  const active = mode === "working" || mode === "reviewing";
  const name = safe(employee.name);
  return `<g class="pixel-person ${active ? "person-active" : "person-idle"}" transform="translate(${x - 31 * scale} ${floorY - 112 * scale}) scale(${scale})" aria-label="${name}">
    <rect x="12" y="49" width="52" height="42" fill="#405265" stroke="#293845" stroke-width="3"/><rect x="16" y="54" width="44" height="32" fill="#718394"/><rect x="20" y="58" width="36" height="24" fill="#8998a1"/>
    <rect x="26" y="72" width="22" height="25" fill="#405067" stroke="#2e3442" stroke-width="2"/><rect x="31" y="39" width="14" height="9" fill="${skin}"/>
    <rect x="22" y="48" width="34" height="39" fill="${shirt}" stroke="#35433e" stroke-width="2"/><rect x="27" y="49" width="25" height="8" fill="${employee.shirtLight || "#82998a"}"/><path d="M23 62h-8v15h8m34-15h8v12h-8" fill="${shirt}" stroke="#35433e" stroke-width="2"/><rect x="13" y="74" width="9" height="7" fill="${skin}"/><rect x="58" y="73" width="9" height="7" fill="${skin}"/>
    <rect x="26" y="84" width="12" height="18" fill="${pants}"/><rect x="42" y="84" width="12" height="18" fill="${pants}"/><rect x="23" y="100" width="16" height="7" fill="#37434a"/><rect x="41" y="100" width="16" height="7" fill="#37434a"/>
    ${face}${hairStyles[employee.id] || hairStyles.manager}${accessory}
    <title>${name} · ${safe(employee.role)} · ${active ? safe(employee.currentTask || "Working") : "Available"}</title>
  </g>`;
}

function renderIsoDesk(employee, cx, cy, mode, task, scale = 1) {
  const width = 180 * scale;
  const depth = 36 * scale;
  const height = 20 * scale;
  const left = cx - width / 2;
  const right = cx + width / 2;
  const statusColor = mode === "working" ? "#58d6a4" : mode === "reviewing" ? "#ffc567" : "#a9b5bb";
  const screenGlow = mode === "working" ? "#70e0c3" : mode === "reviewing" ? "#ffda91" : "#92b9d6";
  const title = task ? shortText(task.title, 18) : shortText(employee.focus || "Ready for work", 18);
  const id = safe(employee.id);
  const legs = `<path d="M${cx - 58 * scale} ${cy + 9 * scale}l-5 ${55 * scale}m${116 * scale} ${-55 * scale}l5 ${55 * scale}" stroke="#65717b" stroke-width="${5 * scale}"/><path d="M${cx - 68 * scale} ${cy + 64 * scale}h20m86 0h20" stroke="#8e9698" stroke-width="${4 * scale}"/>`;
  const monitors = [-27, 20].map((offset, i) => `<g transform="translate(${cx + offset * scale} ${cy - 28 * scale}) scale(${scale})"><rect x="-19" y="-22" width="39" height="28" rx="2" fill="#253344" stroke="#121c2a" stroke-width="2"/><rect x="-15" y="-18" width="31" height="19" fill="${screenGlow}"/><path d="M-12-12h19m-19 4h23m-23 4h13" stroke="#477f94" stroke-width="1.6"/><rect x="-3" y="6" width="7" height="7" fill="#596979"/><rect x="-12" y="13" width="25" height="3" fill="#414f5d"/><circle cx="13" cy="-15" r="1.5" fill="${statusColor}"/>${mode === "working" ? `<path d="M-11-1h11" stroke="#f4ffff" stroke-width="1" class="screen-cursor"/>` : ""}</g>`).join("");
  const feature = employee.id === "research" ? `<g transform="translate(${right - 17} ${cy - 5})"><path d="M0 0v14" stroke="#78937e" stroke-width="3"/><path d="M0-2c-11-12-13-1-2 4M1-6c4-12 14-5 2 3M-2-9c-1-10-11-7-4 2" fill="#76a582"/><rect x="-7" y="13" width="14" height="8" fill="#c48256"/></g>` : employee.id === "video" ? `<g transform="translate(${right - 19} ${cy - 5})"><path d="M-10-5h20v15h-20z" fill="#4f6072" stroke="#24313d" stroke-width="2"/><path d="M-4-2l8 5-8 5z" fill="#d8e9fb"/></g>` : employee.id === "manager" ? `<g transform="translate(${right - 20} ${cy - 5})"><path d="M0 10v-19" stroke="#876543" stroke-width="3"/><path d="M-9-13h18l-4 8h-10z" fill="#ffd27e"/><circle cy="-8" r="12" fill="#ffd27e" opacity=".18"/></g>` : `<g transform="translate(${right - 17} ${cy + 1})"><path d="M-7 0h14l-2 7H-5z" fill="#e5e5df" stroke="#838b8d"/><rect x="-4" y="-4" width="8" height="4" fill="#536273"/></g>`;
  return `<g class="desk-group pixel-desk ${mode === "working" ? "desk-working" : mode === "reviewing" ? "desk-review" : "desk-idle"}" data-employee="${id}" tabindex="0" role="button" aria-label="Open ${safe(employee.name)}'s desk and current work">
    <ellipse cx="${cx}" cy="${cy + 52 * scale}" rx="${114 * scale}" ry="${27 * scale}" fill="#0a1421" opacity=".21"/>
    <g class="chair"><path d="M${cx - 21 * scale} ${cy + 16 * scale}h42v33h-42z" fill="#60718a" stroke="#263548" stroke-width="3"/><path d="M${cx - 25 * scale} ${cy + 20 * scale}h50v7h-50z" fill="#8594a3"/><path d="M${cx} ${cy + 48 * scale}v17m-15 0h30" stroke="#53616e" stroke-width="4"/></g>
    ${pixelAvatar(employee, cx, cy + 7 * scale, mode, 1 * scale)}
    ${legs}
    <polygon points="${left},${cy} ${cx},${cy - depth} ${right},${cy} ${cx},${cy + depth}" fill="#f4ebd9" stroke="#f8f4e8" stroke-width="2"/>
    <polygon points="${left},${cy} ${cx},${cy + depth} ${cx},${cy + depth + height} ${left},${cy + height}" fill="#a77d60" stroke="#775d4d" stroke-width="1"/>
    <polygon points="${cx},${cy + depth} ${right},${cy} ${right},${cy + height} ${cx},${cy + depth + height}" fill="#89664f" stroke="#694f42" stroke-width="1"/>
    ${monitors}
    <path d="M${left + 42 * scale} ${cy - 1 * scale}l32 -13m35 13 28 -11" stroke="#9b8c76" stroke-width="3" opacity=".75"/>
    <g transform="translate(${cx - 54 * scale} ${cy + 2 * scale}) scale(${scale})"><path d="M-12-1h24l-2 7h-20z" fill="#455463"/><path d="M-9 1h18M-8 4h16" stroke="#8d9ba3" stroke-width="1"/></g>
    ${feature}
    <rect x="${cx - 48 * scale}" y="${cy - 8 * scale}" width="96" height="22" rx="4" fill="#101a2d" stroke="${statusColor}" stroke-width="1.5" opacity=".95"/>
    <circle cx="${cx - 38 * scale}" cy="${cy + 3 * scale}" r="3.4" fill="${statusColor}" class="status-pixel"/>
    <text x="${cx - 30 * scale}" y="${cy + 6 * scale}" class="pixel-label">${safe(employee.name)} · ${mode === "working" ? "WORKING" : mode === "reviewing" ? "REVIEW" : "READY"}</text>
    <text x="${cx}" y="${cy + depth + height + 17 * scale}" text-anchor="middle" class="pixel-task">${safe(title)}</text>
    <rect x="${left - 8}" y="${cy - 120 * scale}" width="${width + 16}" height="${depth * 2 + 142 * scale}" fill="transparent"/>
  </g>`;
}

function renderOffice() {
  if (!ui.team.length) return;
  const svg = $("#officeScene");
  const sceneSignature = JSON.stringify({
    team: ui.team.map((employee) => [employee.id, employee.name, employee.status, employee.currentTaskId]),
    tasks: ui.tasks.map((task) => [task.id, task.assignedTo, task.title, task.status, task.progress, task.mode]),
    emails: (ui.verifiedBusinessEmails || []).map((entry) => [entry.email, entry.status]),
  });
  if (svg.dataset.sceneSignature === sceneSignature) return;
  svg.dataset.sceneSignature = sceneSignature;
  const positions = {
    research: [270, 535, .84], designer: [515, 492, .84], builder: [765, 492, .84], video: [1010, 535, .84],
    manager: [390, 570, 1], copy: [640, 630, 1], outreach: [890, 570, 1],
  };
  const employeeMarkup = ui.team.map((employee) => {
    const [x, y, scale] = positions[employee.id] || [640, 610, .8];
    return { y, markup: renderIsoDesk(employee, x, y, employeeMode(employee), latestTaskFor(employee.id), scale) };
  }).sort((a, b) => a.y - b.y).map((item) => item.markup).join("");
  const verifiedCount = ui.verifiedBusinessEmails?.filter((entry) => entry.status === "available" || entry.status === "in-progress").length || 0;
  const activeCount = ui.tasks.filter((task) => ["planning", "working", "manager-review", "needs-review"].includes(task.status)).length;
  const doneCount = ui.tasks.filter((task) => ["done", "approved"].includes(task.status)).length;
  const activeTask = ui.tasks.find((task) => ["planning", "working", "manager-review"].includes(task.status));
  const handoffPaths = {
    research: ["M390 540Q310 505 270 522", "M270 522Q310 505 390 540"],
    designer: ["M270 522Q381 449 515 475", "M515 475Q381 449 270 522"],
    builder: ["M515 475Q640 442 765 475", "M765 475Q640 442 515 475"],
    video: ["M765 475Q905 450 1010 522", "M1010 522Q905 450 765 475"],
    copy: ["M1010 545Q820 578 640 600", "M640 600Q820 578 1010 545"],
    outreach: ["M640 611Q765 570 890 545", "M890 545Q765 570 640 611"],
  };
  const activePath = activeTask ? (handoffPaths[activeTask.assignedTo]?.[activeTask.status === "manager-review" ? 1 : 0] || handoffPaths.research[0]) : handoffPaths.research[0];
  const activeColor = activeTask?.status === "manager-review" ? "#ffc567" : "#65e1b2";
  const workflow = `<g class="iso-links" aria-label="Team handoff connections">
    <path d="M390 540Q310 505 270 522M270 522Q381 449 515 475M515 475Q640 442 765 475M765 475Q905 450 1010 522M1010 545Q820 578 640 600M640 611Q765 570 890 545" class="iso-link-path"/>
    <path d="${activePath}" class="iso-link-active" style="stroke:${activeColor}"/>
    <circle r="5" class="handoff-bead"><animateMotion dur="3.8s" repeatCount="indefinite" path="${activePath}"/></circle>
    <g class="iso-flow-tag" transform="translate(104 468)"><rect width="154" height="23" rx="6"/><text x="77" y="15" text-anchor="middle">MIRA → NORA · EMAIL GATE</text></g>
    <g class="iso-flow-tag" transform="translate(326 435)"><rect width="134" height="23" rx="6"/><text x="67" y="15" text-anchor="middle">NORA → SANA · DESIGN</text></g>
    <g class="iso-flow-tag" transform="translate(575 424)"><rect width="134" height="23" rx="6"/><text x="67" y="15" text-anchor="middle">SANA → ADAM · SITE</text></g>
    <g class="iso-flow-tag" transform="translate(817 435)"><rect width="146" height="23" rx="6"/><text x="73" y="15" text-anchor="middle">ADAM → FARAH · VIDEO</text></g>
    <g class="iso-flow-tag" transform="translate(808 542)"><rect width="134" height="23" rx="6"/><text x="67" y="15" text-anchor="middle">FARAH → YARA · COPY</text></g>
    <g class="iso-flow-tag" transform="translate(698 574)"><rect width="124" height="23" rx="6"/><text x="62" y="15" text-anchor="middle">YARA → OMAR · MAIL</text></g>
  </g>`;
  const windowPanels = Array.from({ length: 4 }, (_, i) => {
    const x = 96 + i * 130;
    const topY = 381 - (x - 80) * .42;
    return `<g><polygon points="${x},${topY + 12} ${x + 112},${topY - 34} ${x + 112},${topY + 103} ${x},${topY + 151}" fill="#b8e8f0" stroke="#f4eadb" stroke-width="7"/><path d="M${x + 55} ${topY - 10}v135M${x + 4} ${topY + 81}l105 -43" stroke="#f1e9dc" stroke-width="6"/><path d="M${x + 7} ${topY + 124}l29 -34 19 16 28 -43 26 25v35z" fill="#9bc7d1" opacity=".62"/><path d="M${x + 11} ${topY + 25}l52 -23 40 -16" stroke="#fff" stroke-width="9" opacity=".19"/></g>`;
  }).join("");
  const floorRows = Array.from({ length: 11 }, (_, i) => {
    const y = 340 + i * 34;
    return `<path d="M80 ${y}L640 ${y + 132}L1200 ${y}"/>`;
  }).join("");
  const floorSlats = Array.from({ length: 9 }, (_, i) => {
    const x = 80 + i * 140;
    return `<path d="M${x} 535L${x + 140} 482L${x + 140} 746"/>`;
  }).join("");
  const boardState = `${verifiedCount} VERIFIED · ${activeCount} ACTIVE · ${doneCount} FINISHED`;
  svg.innerHTML = `<defs>
    <linearGradient id="isoSky" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#18223d"/><stop offset="1" stop-color="#26334a"/></linearGradient>
    <linearGradient id="isoWindow" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#8bd7ec"/><stop offset="1" stop-color="#e3f4ed"/></linearGradient>
    <linearGradient id="isoLeftWall" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#e5f4f4"/><stop offset="1" stop-color="#a9ced1"/></linearGradient>
    <linearGradient id="isoRightWall" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#e4e9e7"/><stop offset="1" stop-color="#afbbc0"/></linearGradient>
    <linearGradient id="isoFloor" x1="0" y1="0" x2="0.9" y2="1"><stop stop-color="#e9c994"/><stop offset="1" stop-color="#a97b57"/></linearGradient>
    <linearGradient id="isoDesk" x1="0" y1="0" x2=".6" y2="1"><stop stop-color="#fffdf4"/><stop offset="1" stop-color="#dfd3bb"/></linearGradient>
    <pattern id="wallSpeckle" width="13" height="13" patternUnits="userSpaceOnUse"><circle cx="2" cy="3" r=".7" fill="#719194" opacity=".25"/><circle cx="9" cy="9" r=".7" fill="#719194" opacity=".2"/></pattern>
    <clipPath id="floorClip"><polygon points="80,535 640,300 1200,535 640,735"/></clipPath>
    <filter id="roomShadow" x="-20%" y="-20%" width="140%" height="150%"><feDropShadow dx="0" dy="15" stdDeviation="12" flood-color="#060c18" flood-opacity=".5"/></filter>
  </defs>
  <rect width="1280" height="760" fill="url(#isoSky)"/>
  <g opacity=".25"><circle cx="74" cy="91" r="2" fill="#f5e5be"/><circle cx="1203" cy="112" r="2" fill="#f5e5be"/><circle cx="1100" cy="71" r="1.5" fill="#f5e5be"/><circle cx="185" cy="158" r="1.5" fill="#f5e5be"/><path d="M0 166h1280M0 194h1280" stroke="#607088" stroke-width="1"/></g>
  <g class="room-sign"><rect x="295" y="27" width="690" height="58" rx="10" fill="#171522" stroke="#a97b55" stroke-width="3"/><path d="M315 37h650v38H315z" fill="#382820"/><text x="640" y="60" text-anchor="middle">MIRA’S OFFICE · DOCTOR CREATIVE STUDIO</text><circle cx="330" cy="56" r="5" fill="#e1ae67"/><circle cx="950" cy="56" r="5" fill="#e1ae67"/></g>
  <g class="room-shell" filter="url(#roomShadow)">
    <polygon points="80,381 640,146 640,168 80,403" fill="#718c98"/>
    <polygon points="640,146 1200,381 1200,403 640,168" fill="#687f8b"/>
    <polygon points="80,381 640,146 640,300 80,535" fill="url(#isoLeftWall)"/>
    <polygon points="640,146 1200,381 1200,535 640,300" fill="url(#isoRightWall)"/>
    <polygon points="80,381 640,146 640,300 80,535" fill="url(#wallSpeckle)" opacity=".35"/>
    <polygon points="640,146 1200,381 1200,535 640,300" fill="url(#wallSpeckle)" opacity=".3"/>
    <polygon points="80,535 640,300 1200,535 640,735" fill="url(#isoFloor)" stroke="#dfc49c" stroke-width="5"/>
    <g clip-path="url(#floorClip)" class="floor-planks"><path d="${floorRows}"/><path d="${floorSlats}"/><path d="M80 535L640 300L1200 535"/><path d="M80 535L640 735M1200 535L640 735"/></g>
    <polygon points="80,535 640,735 640,759 80,560" fill="#734e3b"/><polygon points="640,735 1200,535 1200,560 640,759" fill="#563d35"/>
    <path d="M80 535L640 735L1200 535" fill="none" stroke="#e8c894" stroke-width="7"/>
    ${windowPanels}
    <path d="M80 381L640 146L640 300L80 535M640 146L1200 381L1200 535L640 300" fill="none" stroke="#f7ede0" stroke-width="8"/>
    <path d="M637 147v155" stroke="#778b91" stroke-width="5"/>
  </g>
  <g class="sunbeam"><polygon points="88,520 253,485 480,685 345,702" fill="#fff5c9" opacity=".18"/><polygon points="255,481 399,442 605,644 497,678" fill="#fff5c9" opacity=".12"/></g>
  <g class="wall-feature wall-feature-left"><rect x="104" y="420" width="54" height="82" rx="5" fill="#e8dfce" stroke="#9b8a73" stroke-width="4"/><path d="M115 438h32M115 453h32M115 468h32M115 483h32" stroke="#a79a86" stroke-width="5"/><path d="M111 505l21 13 19-13" fill="#bc8b55"/><circle cx="130" cy="431" r="5" fill="#f2be69"/></g>
  <g class="wall-feature task-board" data-scene-action="tasks" tabindex="0" role="button" aria-label="Open work dashboard and task board">
    <polygon points="797,276 1037,375 1037,458 797,358" fill="#5b5148" stroke="#eadfcf" stroke-width="7"/><polygon points="807,283 1027,374 1027,445 807,354" fill="#f4efd9"/>
    <path d="M828 305l56 23m-56-9 37 15" stroke="#657a70" stroke-width="4"/><rect x="899" y="326" width="35" height="22" fill="#f47e78" transform="rotate(22 899 326)"/><rect x="951" y="350" width="37" height="22" fill="#e9b963" transform="rotate(22 951 350)"/><rect x="838" y="342" width="37" height="22" fill="#81b9a1" transform="rotate(22 838 342)"/>
    <text x="917" y="398" text-anchor="middle" class="board-state" transform="rotate(22 917 398)">${safe(boardState)}</text>
    <title>Tap to open tasks and work dashboard</title>
  </g>
  <g class="wall-feature manager-door"><polygon points="1045,390 1145,432 1145,560 1045,520" fill="#745346" stroke="#4e3932" stroke-width="6"/><polygon points="1054,399 1135,433 1135,548 1054,515" fill="#94684d"/><path d="M1070 421h52v14h-52z" fill="#d8c39d"/><text x="1096" y="432" text-anchor="middle" class="door-sign">MIRA</text><circle cx="1120" cy="489" r="5" fill="#f2cc76"/><path d="M1059 514l70 29" stroke="#b3845d" stroke-width="3" opacity=".7"/></g>
  <g class="water-cooler"><path d="M663 402h36v70h-36z" fill="#efeee7" stroke="#84979b" stroke-width="3"/><path d="M670 391q0-19 11-19t11 19v22h-22z" fill="#65bfdf" stroke="#4b8fa8" stroke-width="3"/><path d="M674 390h14v25h-14z" fill="#a5e8f0" opacity=".8"/><path d="M679 423v16m-6-5h12" stroke="#72959b" stroke-width="2"/><path d="M658 473h47v8h-47z" fill="#536c76"/></g>
  <g class="coffee-counter"><polygon points="1090,558 1190,521 1190,578 1090,617" fill="#70513e"/><polygon points="1086,550 1188,513 1200,520 1097,561" fill="#e1d4bd"/><rect x="1127" y="523" width="30" height="24" fill="#323b43" transform="rotate(-20 1127 523)"/><path d="M1131 524h21m-18 5h18m-14 5h10" stroke="#83b5c7" stroke-width="2"/></g>
  <g class="iso-links">${workflow}</g>
  ${employeeMarkup}
  <g class="room-floor-label"><rect x="475" y="716" width="330" height="27" rx="8"/><text x="640" y="734" text-anchor="middle">${safe(activeCount)} ACTIVE HANDOFFS · ${safe(verifiedCount)} EMAILS CLEARED</text></g>
  <g class="pixel-ambient"><circle cx="119" cy="617" r="18" fill="#5e8d64"/><circle cx="130" cy="599" r="16" fill="#77a176"/><circle cx="139" cy="614" r="13" fill="#668d66"/><path d="M119 623h23l-3 21h-17z" fill="#bf8757"/><circle cx="1163" cy="620" r="17" fill="#5e8d64"/><circle cx="1153" cy="601" r="15" fill="#77a176"/><circle cx="1145" cy="616" r="13" fill="#668d66"/><path d="M1142 625h23l-3 20h-17z" fill="#bf8757"/></g>`;
}

function setSceneZoom() {
  const svg = $("#officeScene");
  if (svg) svg.style.transform = `scale(${ui.zoom})`;
  $("#zoomReset").textContent = `${Math.round(ui.zoom * 100)}%`;
}

function activeTaskLabel(task) {
  const employee = getEmployee(task.assignedTo);
  const mode = task.source === "conversation-agent" ? " Codex Agent" : task.mode === "live" ? " Codex Live" : task.sample ? " Sample" : " Simulation";
  return `${employee ? employee.name : "Mira"}${mode}`;
}

function renderTeamList() {
  const list = $("#teamList");
  list.innerHTML = ui.team.map((employee) => {
    const task = latestTaskFor(employee.id);
    const state = employeeMode(employee);
    const stateText = task ? (task.sample ? "Preview · simulated" : task.mode === "live" ? statusLabel[task.status] || "Working" : "Simulated · working") : "Available";
    return `<div class="team-row" data-employee-row="${safe(employee.id)}" tabindex="0" role="button">
      ${avatarPortrait(employee, "team-avatar")}
      <span class="team-row-copy"><b>${safe(employee.name)}</b><small>${safe(employee.role)}</small></span>
      <span class="team-row-state ${state === "working" ? "busy" : state === "reviewing" ? "review" : ""}">${safe(stateText)}</span>
    </div>`;
  }).join("");
  const peek = $("#teamPeekButton");
  const specialists = ui.team.filter((employee) => employee.kind !== "manager");
  if (peek) {
    peek.innerHTML = `${specialists.slice(0, 3).map((employee, index) => `<span class="stack-avatar stack-${["one", "two", "three"][index]}" style="background:${safe(employee.avatarBg)};color:${safe(employee.avatarInk)}">${safe(employee.initials)}</span>`).join("")}${specialists.length > 3 ? `<span class="stack-more">+${specialists.length - 3}</span>` : ""}`;
  }
  $$("[data-employee-row]").forEach((row) => {
    row.addEventListener("click", () => openEmployee(row.dataset.employeeRow));
    row.addEventListener("keydown", (event) => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); openEmployee(row.dataset.employeeRow); } });
  });
}

function renderTeamView() {
  $("#teamGrid").innerHTML = ui.team.map((employee) => {
    const task = latestTaskFor(employee.id);
    const state = employeeMode(employee);
    const stateText = task ? (task.sample ? "Preview activity · simulated" : task.mode === "live" ? statusLabel[task.status] : "Simulated preview") : "Available for a task";
    return `<article class="employee-card" data-employee-card="${safe(employee.id)}">
      <span class="employee-capability">${safe(employee.kind === "manager" ? "COORDINATION" : employee.specialty)}</span>
      <div class="employee-card-top">${avatarPortrait(employee, "employee-large-avatar")}<span><div class="employee-card-name">${safe(employee.name)}</div><div class="employee-card-role">${safe(employee.role)}</div></span></div>
      <div class="employee-card-status"><i class="${state === "working" ? "busy" : state === "reviewing" ? "review" : ""}"></i>${safe(stateText)}</div>
      <div class="employee-card-task">${safe(task ? task.title : employee.focus)}</div>
    </article>`;
  }).join("");
  $$("[data-employee-card]").forEach((card) => card.addEventListener("click", () => openEmployee(card.dataset.employeeCard)));
}

function statusPill(task) {
  const review = task.status === "needs-review";
  const running = ["planning", "working", "manager-review"].includes(task.status);
  const className = review ? "review" : running ? "" : "";
  return `<span class="task-state-label ${className}">${safe(statusLabel[task.status] || task.status.toUpperCase())}</span>`;
}

function modePill(task) {
  const label = task.sample ? "PREVIEW" : task.source === "conversation-agent" ? "CODEX AGENT" : task.mode === "live" ? "CODEX LIVE" : "SIMULATED";
  return `<span class="task-mode-tag ${(task.mode === "live" || task.source === "conversation-agent") && !task.sample ? "live" : ""}">${label}</span>`;
}

function hasIndeterminateLiveProgress(task) {
  return task.status === "working" && task.mode === "live" && !task.sample;
}

function progressBar(task) {
  const indeterminate = hasIndeterminateLiveProgress(task);
  const percent = Math.max(4, Math.min(100, task.progress || 0));
  return `<span class="task-progress${indeterminate ? " indeterminate" : ""}" aria-label="${indeterminate ? "Live work in progress" : `${Math.round(percent)}% complete`}"><i style="width:${indeterminate ? 34 : percent}%"></i></span>`;
}

function renderTaskStrip() {
  const running = ui.tasks.filter((task) => ["planning", "working", "manager-review"].includes(task.status));
  const items = running.slice(0, 3);
  $("#inProgressCount").textContent = String(running.length);
  $("#taskStrip").innerHTML = items.length ? items.map((task) => `<button class="mini-task" data-task-open="${safe(task.id)}">
    <span class="mini-task-top">${statusPill(task)}${modePill(task)}</span><span class="mini-task-title">${safe(task.title)}</span>
    <span class="mini-task-foot">${safe(activeTaskLabel(task))}</span>${progressBar(task)}
  </button>`).join("") : `<div class="loading-state">Nothing is in motion. Give Mira a task to get started.</div>`;
  $$("[data-task-open]").forEach((item) => item.addEventListener("click", () => openTask(item.dataset.taskOpen)));
}

function renderReviewCard() {
  const reviews = ui.tasks.filter((task) => task.status === "needs-review").slice(0, 2);
  $("#reviewCount").textContent = String(ui.tasks.filter((task) => task.status === "needs-review" && !task.sample).length);
  if (!reviews.length) {
    $("#reviewContent").innerHTML = `<div class="empty-review"><b>All caught up</b>Mira’s approvals and any blocked items will appear here.</div>`;
    return;
  }
  $("#reviewContent").innerHTML = reviews.map((task) => {
    const employee = getEmployee(task.assignedTo);
    const sample = task.sample;
    const reviewActions = sample ? `<div class="sample-warning">Preview only. No model ran and no file was created.</div><div class="review-actions"><button class="revise-button" data-task-open="${safe(task.id)}">View sample</button></div>` : task.mode === "live" ? `<div class="sample-warning">Mira is reviewing this live work automatically. No approval is needed from you.</div><div class="review-actions"><button class="revise-button" data-task-open="${safe(task.id)}">View progress</button></div>` : `<div class="review-actions"><button class="approve-button" data-review-action="approve" data-task-id="${safe(task.id)}">Mark reviewed</button><button class="revise-button" data-task-open="${safe(task.id)}">View sample</button></div>`;
    const summary = task.managerReview || task.summary || "Mira has reviewed the result.";
    return `<article class="review-item"><div class="review-item-top"><div class="review-item-title">${safe(task.title)}</div>${modePill(task)}</div>
      <div class="review-by"><span class="tiny-person" style="background:${safe(employee?.avatarBg || "#e9ebe6")}">${safe(employee?.initials || "M")}</span>${safe(employee?.name || "Mira")} · ${task.mode === "live" && !sample ? "real Codex work" : sample ? "sample preview" : "simulated work"}</div>
      <p>${safe(shortText(summary, 118))}</p>
      ${reviewActions}
    </article>`;
  }).join("");
  $$('[data-review-action="approve"]').forEach((button) => button.addEventListener("click", () => reviewTask(button.dataset.taskId, "approve")));
  $$("[data-task-open]").forEach((button) => button.addEventListener("click", () => openTask(button.dataset.taskOpen)));
}

function boardCard(task) {
  const employee = getEmployee(task.assignedTo);
  const safeTaskId = safe(task.id);
  return `<article class="board-task" data-task-open="${safeTaskId}"><div class="board-task-title">${safe(task.title)}</div><p class="board-task-desc">${safe(shortText(task.summary || task.description || "Waiting for the next step.", 97))}</p><div class="board-task-meta"><span>${safe(employee?.name || "Mira")}</span><span>·</span>${modePill(task)}<span style="margin-left:auto">${safe(timeAgo(task.updatedAt || task.createdAt))}</span></div></article>`;
}

function renderTasksView() {
  const active = ui.tasks.filter((task) => ["planning", "working", "manager-review"].includes(task.status));
  const review = ui.tasks.filter((task) => task.status === "needs-review");
  const done = ui.tasks.filter((task) => ["approved", "done"].includes(task.status));
  const failed = ui.tasks.filter((task) => ["failed", "cancelled"].includes(task.status));
  $("#boardActiveCount").textContent = String(active.length);
  $("#boardReviewCount").textContent = String(review.length);
  $("#boardDoneCount").textContent = String(done.length);
  $("#boardActive").innerHTML = active.length ? active.map(boardCard).join("") : `<div class="board-empty">No active work yet.</div>`;
  $("#boardReview").innerHTML = review.length ? review.map(boardCard).join("") : `<div class="board-empty">No manager decisions need attention.</div>`;
  $("#boardDone").innerHTML = done.length ? done.map(boardCard).join("") : failed.length ? failed.map(boardCard).join("") : `<div class="board-empty">Completed work will live here.</div>`;
  $$("[data-task-open]").forEach((card) => card.addEventListener("click", () => openTask(card.dataset.taskOpen)));
}

function renderTeamChat() {
  const container = $("#teamChat");
  if (!container) return;
  const messages = [];
  for (const task of ui.tasks) {
    if (task.sample || (task.mode !== "live" && task.source !== "conversation-agent")) continue;
    const employee = getEmployee(task.assignedTo);
    const who = employee?.name || "Mira";
    const events = task.events || [];
    for (const item of events) messages.push({ at: item.at || task.updatedAt || task.createdAt, task, from: item.kind === "delegation" ? "Mira" : item.kind === "review" || item.kind === "approval" ? "Mira" : who, to: item.kind === "delegation" ? who : "Mira", text: item.message, kind: item.kind });
    if (task.delegatedPrompt) messages.push({ at: task.createdAt, task, from: "Mira", to: who, text: task.delegatedPrompt, kind: "handoff" });
    if (task.summary) messages.push({ at: task.updatedAt, task, from: who, to: "Mira", text: task.summary, kind: "update" });
    if (task.managerReview) messages.push({ at: task.updatedAt, task, from: "Mira", to: task.managerApproved ? "Owner · approved" : "Owner · review", text: task.managerReview, kind: task.managerApproved ? "approval" : "review" });
  }
  messages.sort((a, b) => new Date(b.at || 0) - new Date(a.at || 0));
  const latest = messages.slice(0, 8);
  container.innerHTML = latest.length ? latest.map((message) => `<article class="team-chat-message ${message.from === "Mira" ? "from-manager" : "from-agent"}" data-chat-task="${safe(message.task.id)}"><div class="chat-message-top"><b>${safe(message.from)} <span>→</span> ${safe(message.to)}</b><small>${safe(timeAgo(message.at))}</small></div><p>${safe(shortText(message.text, 220))}</p><footer>${safe(message.task.title)}</footer></article>`).join("") : `<div class="team-chat-empty">No agent handoffs yet. When Mira delegates work, the conversation will appear here.</div>`;
  $$('[data-chat-task]').forEach((item) => item.addEventListener("click", () => openTask(item.dataset.chatTask)));
}

function renderWorkDashboard() {
  const realTasks = ui.tasks.filter((task) => !task.sample && (task.mode === "live" || task.source === "conversation-agent"));
  const completed = realTasks.filter((task) => ["approved", "done", "needs-review"].includes(task.status));
  const approved = realTasks.filter((task) => task.managerApproved || task.status === "approved");
  const active = realTasks.filter((task) => ["planning", "working", "manager-review"].includes(task.status));
  const attention = realTasks.filter((task) => ["needs-review", "failed"].includes(task.status));
  $("#metricCompleted").textContent = String(completed.length);
  $("#metricApproved").textContent = String(approved.length);
  $("#metricActive").textContent = String(active.length);
  $("#metricAttention").textContent = String(attention.length);
  $("#dashboardUpdated").textContent = "Updated " + new Date().toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
  const queue = ui.autopilot || {};
  const labels = { working: "WORKING NOW", "preparing-email-list": "NORA VERIFYING EMAILS", "waiting-live": "WAITING FOR CODEX LIVE", "waiting-codex": "WAITING FOR CODEX SIGN-IN", "waiting-other-work": "WAITING FOR CURRENT TASK", "waiting-gmail": "WAITING FOR GMAIL CONNECTION", "waiting-consent": "WAITING FOR OPTED-IN CONTACT", "blocked-email": "STOPPED · NO VERIFIED EMAIL", blocked: "PAUSED · NEEDS ATTENTION", "daily-limit": "DAILY LIMIT REACHED", paused: "PAUSED" };
  const status = $("#queueStatus");
  const detail = $("#queueDetail");
  const count = $("#queueCount");
  if (status) status.textContent = labels[queue.status] || "READY WHEN LIVE";
  if (detail) detail.textContent = queue.message || "Continuous queue is ready. Turn on Codex Live to begin.";
  if (count) count.textContent = (Number(queue.prospectsToday) || 0) + " / 100 prospect packages today";
}

function timeAgo(value) {
  if (!value) return "just now";
  const minutes = Math.max(0, Math.floor((Date.now() - new Date(value).getTime()) / 60000));
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  return `${hours}h ago`;
}

function renderActivity() {
  const container = $("#activityTimeline");
  if (!ui.activity.length) {
    container.innerHTML = `<div class="board-empty">Your team’s work history will show up here.</div>`;
    return;
  }
  container.innerHTML = ui.activity.map((item) => `<div class="activity-row"><span class="activity-symbol">${item.kind === "review" ? "✓" : item.kind === "delegation" ? "↗" : item.kind === "approval" ? "✓" : "✳"}</span><div class="activity-copy"><p>${safe(item.message)}</p><small>${safe(timeAgo(item.at))}</small></div><span class="activity-mode ${item.mode === "live" ? "live" : ""}">${item.source === "conversation-agent" ? "CODEX AGENT" : item.mode === "live" ? "CODEX LIVE" : "SIMULATED"}</span></div>`).join("");
}

function renderManager() {
  const active = ui.tasks.find((task) => ["planning", "manager-review"].includes(task.status));
  const managerDot = $("#managerStatusDot");
  if (active) {
    managerDot.className = "busy";
    $("#managerStatusText").textContent = active.status === "planning" ? "Choosing a specialist" : "Reviewing a result";
  } else {
    managerDot.className = "";
    $("#managerStatusText").textContent = ui.tasks.some((task) => task.status === "needs-review") ? "Result ready for you" : "Ready to coordinate";
  }
  const isLive = ui.mode === "live";
  $("#managerModeIndicator").className = `mode-indicator ${isLive ? "live" : ""}`;
  $("#managerModeText").textContent = isLive ? "Codex Live · real agents" : "Simulation · preview only";
}

function renderIntegration() {
  const card = $("#integrationCard");
  const title = $("#integrationTitle");
  const copy = $("#integrationText");
  const action = $("#integrationAction");
  if (ui.connection.ready) {
    card.classList.add("ready");
    title.textContent = "Codex is connected";
    copy.textContent = `Real agent runs are ready${ui.connection.version ? ` · ${ui.connection.version}` : ""}.`;
    action.textContent = "Ready";
    action.disabled = true;
  } else if (ui.connection.installed && !ui.connection.signedIn) {
    card.classList.remove("ready");
    title.textContent = "Sign in to Codex";
    copy.textContent = "Simulation works now. Live mode needs a Codex CLI sign-in on this Mac.";
    action.textContent = "How to";
    action.disabled = false;
  } else {
    card.classList.remove("ready");
    title.textContent = ui.connection.checked ? "Simulation is ready" : "Codex not checked yet";
    copy.textContent = ui.connection.checked ? "Install Codex CLI and sign in to use real agents here." : "Live mode uses your existing Codex CLI sign-in.";
    action.textContent = ui.connection.checked ? "Details" : "Check";
    action.disabled = false;
  }
  $("#modeLabel").textContent = ui.mode === "live" ? "CODEX LIVE" : "SIMULATION";
  $("#modeToggle").classList.toggle("live", ui.mode === "live");
  const liveTaskCount = ui.tasks.filter((task) => task.mode === "live" && ["planning", "working", "manager-review", "needs-review"].includes(task.status)).length;
  $("#sceneModeNote").textContent = ui.mode === "live" ? `${liveTaskCount} live task${liveTaskCount === 1 ? "" : "s"} · character motion is visual` : "Character motion is visual; no live Codex task is running.";
  $("#sceneModeNote").classList.toggle("live", ui.mode === "live");
  $("#sceneModeNote").classList.toggle("simulated", ui.mode !== "live");
}

function renderCounters() {
  $("#teamCount").textContent = String(ui.team.length).padStart(2, "0");
  $("#teamOnlineCount").textContent = String(ui.team.length).padStart(2, "0");
  $("#occupancyLabel").textContent = `${ui.team.length} people`;
  $("#taskCount").textContent = String(ui.tasks.filter((task) => !task.sample && !["approved", "done", "cancelled"].includes(task.status)).length);
}

function render() {
  renderOffice();
  renderTeamList();
  renderTeamView();
  renderTaskStrip();
  renderReviewCard();
  renderTasksView();
  renderTeamChat();
  renderWorkDashboard();
  renderActivity();
  renderManager();
  renderIntegration();
  renderGmailIntegration();
  renderVerifiedBusinessEmails();
  renderCounters();
  syncOpenDrawer();
  setSceneZoom();
}

function renderGmailIntegration() {
  const status = ui.gmail || {};
  const title = $("#gmailStatusTitle");
  const email = $("#gmailStatusEmail");
  const details = $("#gmailDetails");
  const dot = $("#gmailStatusDot");
  const connect = $("#gmailConnectButton");
  const disconnect = $("#gmailDisconnectButton");
  const contactCount = $("#consentedContactCount");
  const mailCount = $("#gmailMailCount");
  if (!title || !connect || !disconnect) return;
  const activeContacts = (ui.emailContacts || []).filter((contact) => !contact.unsubscribedAt);
  if (contactCount) contactCount.textContent = activeContacts.length ? `${activeContacts.length} opted-in contact${activeContacts.length === 1 ? "" : "s"} saved. Mira sends only after reviewing the package.` : "No opted-in contacts saved. Client packages can be prepared, but marketing email stays unsent.";
  const sentCount = (ui.emailLog || []).filter((item) => item.type === "marketing").length;
  if (mailCount) mailCount.textContent = `${sentCount} office email${sentCount === 1 ? "" : "s"} sent. Replies are routed to Omar and sent after Mira reviews them.`;
  dot?.classList.toggle("connected", !!status.connected);
  if (status.connected) {
    title.textContent = "Gmail connected to the office";
    email.textContent = status.email || "No account connected";
    details.textContent = "Mira can send through the office without per-email approval. Direct marketing sends are limited to contacts with recorded prior consent.";
    connect.classList.add("hidden");
    disconnect.classList.remove("hidden");
  } else if (status.configured) {
    title.textContent = "Ready for one-time Gmail connection";
    email.textContent = "No account connected";
    details.textContent = "Connect the mailbox once. The office stores its refresh token in your Mac’s Keychain.";
    connect.textContent = "Connect Gmail";
    connect.classList.remove("hidden");
    disconnect.classList.add("hidden");
  } else {
    title.textContent = "One-time Gmail setup needed";
    email.textContent = "No account connected";
    details.textContent = "First add Google’s OAuth Desktop client file at data/google-oauth-client.json. Open GMAIL_SETUP.md for the short setup steps.";
    connect.textContent = "Connect Gmail";
    connect.classList.remove("hidden");
    disconnect.classList.add("hidden");
  }
}

function renderVerifiedBusinessEmails() {
  const count = $("#verifiedEmailCount");
  const list = $("#verifiedEmailList");
  if (!count || !list) return;
  const entries = ui.verifiedBusinessEmails || [];
  count.textContent = String(entries.length);
  list.innerHTML = entries.length ? entries.slice(0, 60).map((entry) => `<article class="verified-email-row"><div class="verified-email-heading"><b>${safe(entry.name)}</b><span>${safe(entry.status === "sent" ? "SENT" : entry.status === "package-ready-unsent" ? "READY · UNSENT" : entry.status === "in-progress" ? "IN WORK" : "AVAILABLE")}</span></div><a href="mailto:${safe(entry.email)}">${safe(entry.email)}</a><small>${safe(entry.specialty || "Specialty not confirmed")}${entry.location ? ` · ${safe(entry.location)}` : ""}</small><small>${safe(entry.emailStatus || "Public listing and domain routing checked; inbox not probed.")}</small><small class="verified-email-evidence">${safe(entry.emailEvidence || "")}</small><a class="verified-email-source" href="${safe(entry.emailSourceUrl)}" target="_blank" rel="noreferrer">Open source ↗</a></article>`).join("") : `<div class="verified-email-empty">Nora has not approved a public business email yet. A client cannot move to design or production without passing the email gate.</div>`;
}

function setView(view) {
  ui.view = view;
  $$(".view-panel").forEach((panel) => panel.classList.toggle("active", panel.id === `${view}View`));
  $$(".nav-item").forEach((button) => button.classList.toggle("active", button.dataset.view === view));
  $("#pageCrumb").textContent = ({ office: "The floor", team: "My team", tasks: "Task board", activity: "Activity" })[view] || "The floor";
  if (view !== "office") window.scrollTo({ top: 0, behavior: "smooth" });
}

function openDrawer(markup) {
  const drawer = $("#detailDrawer");
  drawer.innerHTML = markup;
  drawer.classList.add("open");
  $("#drawerBackdrop").classList.add("open");
  $("#drawerBackdrop").onclick = closeDrawer;
  const closeButton = $(".drawer-close", drawer);
  if (closeButton) closeButton.onclick = closeDrawer;
}

function closeDrawer() {
  $("#detailDrawer").classList.remove("open");
  $("#drawerBackdrop").classList.remove("open");
  ui.selectedTask = null;
  ui.selectedEmployee = null;
  ui.drawerSignature = "";
}

function openEmployee(employeeId) {
  const employee = getEmployee(employeeId);
  if (!employee) return;
  ui.selectedEmployee = employeeId;
  ui.selectedTask = null;
  const task = latestTaskFor(employee.id);
  const state = employeeMode(employee);
  const taskMarkup = task ? `<div class="drawer-task"><b>${safe(task.title)}</b><small>${safe(task.description || task.summary || "A task is currently in this employee’s queue.")}</small><div class="drawer-actions"><button class="drawer-open-task" data-drawer-task="${safe(task.id)}">Open task</button>${["planning", "working"].includes(task.status) && !task.sample ? `<button class="drawer-cancel" data-cancel-task="${safe(task.id)}">Stop task</button>` : ""}</div></div>` : `<p>${safe(employee.focus)}</p>`;
  openDrawer(`<button class="drawer-close" aria-label="Close">×</button><div class="drawer-kicker">TEAM MEMBER</div><div class="drawer-person-head"><span class="drawer-avatar" style="background:${safe(employee.avatarBg)};color:${safe(employee.avatarInk)}">${safe(employee.initials)}</span><div><h2>${safe(employee.name)}</h2><p>${safe(employee.role)}</p></div></div><span class="drawer-status"><i class="${state === "working" ? "busy" : state === "reviewing" ? "review" : ""}"></i>${safe(task ? task.sample ? "Preview · simulated" : task.mode === "live" ? statusLabel[task.status] : "Simulated work" : "Available")}</span><div class="drawer-section"><h3>Specialty</h3><p>${safe(employee.about || employee.focus)}</p></div><div class="drawer-section"><h3>Current focus</h3>${taskMarkup}</div>${task?.managerReview ? `<div class="drawer-section"><h3>Mira’s review</h3><p class="drawer-review">${safe(task.managerReview)}</p></div>` : ""}`);
  ui.drawerSignature = `employee:${employee.id}:${state}:${task?.id || ""}:${task?.status || ""}:${task?.progress || 0}:${task?.summary || ""}:${task?.managerReview || ""}:${task?.events?.length || 0}`;
  const openTaskButton = $("[data-drawer-task]");
  if (openTaskButton) openTaskButton.onclick = () => openTask(openTaskButton.dataset.drawerTask);
  const cancelButton = $("[data-cancel-task]");
  if (cancelButton) cancelButton.onclick = () => cancelTask(cancelButton.dataset.cancelTask);
}

function openTask(taskId) {
  const task = ui.tasks.find((item) => item.id === taskId);
  if (!task) return;
  ui.selectedTask = taskId;
  ui.selectedEmployee = null;
  const employee = getEmployee(task.assignedTo);
  const live = task.mode === "live" && !task.sample;
  const isRunning = ["planning", "working", "manager-review"].includes(task.status);
  const files = (task.files || []).map((file) => `<a href="${safe(file.url)}" download>${safe(file.name)}</a>`).join("");
  const timeline = (task.events || []).map((event) => `<div class="activity-row"><span class="activity-symbol">${event.kind === "review" ? "✓" : "↗"}</span><div class="activity-copy"><p>${safe(event.message)}</p><small>${safe(timeAgo(event.at))}</small></div></div>`).join("");
  let taskActions = "";
  if (task.status === "needs-review" && !task.sample) {
    taskActions = `<div class="drawer-section"><h3>Your decision</h3><label class="drawer-kicker" for="reviewFeedback">Feedback for Mira</label><textarea id="reviewFeedback" rows="3" maxlength="1800" placeholder="Optional: what should change? Leave blank to approve."></textarea><div class="drawer-actions"><button class="drawer-open-task" id="approveFromDrawer">${live ? "Approve work" : "Mark reviewed"}</button><button class="revise-button" id="reviseFromDrawer">Send back</button></div></div>`;
  } else if (isRunning && !task.sample) {
    taskActions = `<div class="drawer-actions"><button class="drawer-cancel" id="cancelFromDrawer">Stop task</button></div>`;
  }
  const sourceLabel = task.source === "conversation-agent" ? "CODEX AGENT · REAL WORK" : live ? "CODEX LIVE · REAL AGENT" : "SIMULATED TASK";
  const liveProgress = hasIndeterminateLiveProgress(task);
  const progressNote = liveProgress ? "Live work in progress · percentage is not measured" : `${Math.round(task.progress || 0)}%`;
  openDrawer(`<button class="drawer-close" aria-label="Close">×</button><div class="drawer-kicker">${task.sample ? "SAMPLE PREVIEW" : sourceLabel}</div><div class="drawer-person-head"><span class="drawer-avatar" style="background:${safe(employee?.avatarBg || "#dce9df")};color:${safe(employee?.avatarInk || "#4f7e68")}">${safe(employee?.initials || "M")}</span><div><h2>${safe(task.title)}</h2><p>${safe(employee?.name || "Mira")} · ${safe(employee?.role || "AI manager")}</p></div></div><span class="drawer-status"><i class="${task.status === "working" ? "busy" : task.status === "needs-review" ? "review" : ""}"></i>${safe(statusLabel[task.status] || task.status)}</span><div class="drawer-section"><h3>Your request</h3><p>${safe(task.description || task.title)}</p></div><div class="drawer-section"><h3>Progress</h3>${progressBar(task)}<p style="margin-top:8px">${safe(task.stageLabel || statusLabel[task.status] || task.status)} · ${safe(progressNote)}</p></div>${task.summary ? `<div class="drawer-section"><h3>Result</h3><p>${safe(task.summary)}</p></div>` : ""}${task.managerReview ? `<div class="drawer-section"><h3>Mira’s review</h3><p class="drawer-review">${safe(task.managerReview)}</p></div>` : ""}${files ? `<div class="drawer-section"><h3>Files from this task</h3><div class="drawer-files">${files}</div></div>` : ""}${task.sample ? `<div class="sample-warning">This is sample activity to demonstrate the interface. No model ran and no deliverable was created.</div>` : ""}${task.error ? `<div class="sample-warning">${safe(task.error)}</div>` : ""}${timeline ? `<div class="drawer-section"><h3>Handoffs</h3>${timeline}</div>` : ""}${taskActions}`);
  ui.drawerSignature = `task:${task.id}:${task.status}:${task.progress}:${task.stageLabel || ""}:${task.summary || ""}:${task.managerReview || ""}:${task.error || ""}:${task.files?.length || 0}:${task.events?.length || 0}`;
  const approveButton = $("#approveFromDrawer");
  if (approveButton) approveButton.onclick = () => reviewTask(task.id, "approve");
  const reviseButton = $("#reviseFromDrawer");
  if (reviseButton) reviseButton.onclick = () => reviewTask(task.id, "revise", $("#reviewFeedback").value);
  const cancelButton = $("#cancelFromDrawer");
  if (cancelButton) cancelButton.onclick = () => cancelTask(task.id);
}

function syncOpenDrawer() {
  if (!$("#detailDrawer").classList.contains("open")) return;
  if (document.activeElement?.id === "reviewFeedback") return;
  if (ui.selectedTask) {
    const task = ui.tasks.find((item) => item.id === ui.selectedTask);
    if (!task) return closeDrawer();
    const signature = `task:${task.id}:${task.status}:${task.progress}:${task.stageLabel || ""}:${task.summary || ""}:${task.managerReview || ""}:${task.error || ""}:${task.files?.length || 0}:${task.events?.length || 0}`;
    if (signature !== ui.drawerSignature) openTask(task.id);
  } else if (ui.selectedEmployee) {
    const employee = getEmployee(ui.selectedEmployee);
    if (!employee) return closeDrawer();
    const task = latestTaskFor(employee.id);
    const state = employeeMode(employee);
    const signature = `employee:${employee.id}:${state}:${task?.id || ""}:${task?.status || ""}:${task?.progress || 0}:${task?.summary || ""}:${task?.managerReview || ""}:${task?.events?.length || 0}`;
    if (signature !== ui.drawerSignature) openEmployee(employee.id);
  }
}

function notify(message, error = false) {
  const toast = $("#toast");
  toast.textContent = message;
  toast.classList.toggle("error", error);
  toast.classList.add("show");
  clearTimeout(ui.toastTimer);
  ui.toastTimer = setTimeout(() => toast.classList.remove("show"), 2800);
}

async function request(path, options = {}) {
  const response = await fetch(path, { headers: { "Content-Type": "application/json", ...(options.headers || {}) }, ...options });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || `Request failed (${response.status})`);
  return data;
}

async function refreshState(showToast = false) {
  try {
    const data = await request("/api/state", { cache: "no-store" });
    ui.mode = data.mode;
    ui.connection = data.connection || ui.connection;
    ui.team = data.team || [];
    ui.tasks = data.tasks || [];
    ui.activity = data.activity || [];
    ui.autopilot = data.autopilot || {};
    ui.gmail = data.gmail || ui.gmail;
    ui.emailContacts = data.emailContacts || [];
    ui.verifiedBusinessEmails = data.verifiedBusinessEmails || [];
    ui.emailLog = data.emailLog || [];
    render();
    if (showToast) notify("Office is up to date.");
  } catch (error) {
    if (showToast) notify(error.message, true);
  }
}

async function refreshPhoneAccess() {
  const card = $("#phoneAccessCard");
  if (!card || phoneOfficeView) return;
  try {
    const data = await request("/api/phone/info", { cache: "no-store" });
    $("#phoneAccessDetails").textContent = data.enabled
      ? "Your iPhone can open and control this office. Use the local link on the same Wi-Fi, or the private Tailscale HTTPS link from anywhere. Keep the Mac online and awake."
      : "Phone access is off. Restart with OFFICE_PHONE_ACCESS=1 on a trusted network only.";
    const link = $("#phoneAccessUrl");
    link.hidden = !data.url;
    link.href = data.url || "#";
    link.textContent = data.url ? `Same Wi-Fi: ${data.url}` : "Connect this Mac to Wi-Fi to get a local phone link.";
    const remoteLink = $("#phoneRemoteAccessUrl");
    remoteLink.hidden = !data.remoteUrl;
    remoteLink.href = data.remoteUrl || "#";
    remoteLink.textContent = data.remoteUrl ? `Anywhere · private Tailscale: ${data.remoteUrl}` : "";
    const remoteHint = $("#phoneRemoteAccessHint");
    remoteHint.hidden = Boolean(data.remoteUrl) || !data.enabled;
    remoteHint.textContent = data.enabled && !data.remoteUrl ? "Keep this service on a trusted network." : "";
    $("#phoneAccessCode").textContent = data.enabled ? data.pairingCode : "Off";
  } catch {
    $("#phoneAccessDetails").textContent = "Phone access details are available only on this Mac.";
    $("#phoneAccessUrl").hidden = true;
    $("#phoneRemoteAccessHint").hidden = true;
    $("#phoneRemoteAccessUrl").hidden = true;
    $("#phoneAccessCode").textContent = "—";
  }
}

function fillAssigneeOptions() {
  const select = $("#assigneeSelect");
  const specialists = ui.team.filter((employee) => employee.kind !== "manager");
  select.innerHTML = `<option value="auto">Let Mira decide</option>${specialists.map((employee) => `<option value="${safe(employee.id)}">${safe(employee.name)} · ${safe(employee.specialty)}</option>`).join("")}`;
}

async function checkConnection() {
  try {
    const data = await request("/api/connection", { cache: "no-store" });
    ui.connection = data.connection;
    renderIntegration();
    if (ui.connection.ready) notify("Codex is signed in and ready for live tasks.");
    else notify(ui.connection.installed ? "Sign in to Codex CLI to enable live tasks." : "Codex CLI was not found. Simulation remains available.");
  } catch (error) {
    notify(error.message, true);
  }
}

async function connectGmail() {
  const popup = window.open("about:blank", "officeGmailAuthorization");
  try {
    const data = await request("/api/gmail/connect", { method: "POST", body: "{}" });
    if (popup) popup.location.href = data.authUrl;
    else window.location.href = data.authUrl;
    notify("Finish the one-time Google authorization. The office will update when it returns.");
  } catch (error) {
    popup?.close();
    notify(error.message, true);
  }
}

async function disconnectGmail() {
  try {
    const data = await request("/api/gmail/disconnect", { method: "POST", body: "{}" });
    ui.gmail = data.gmail || { configured: true, connected: false };
    renderGmailIntegration();
    notify("Gmail was disconnected from the office.");
  } catch (error) {
    notify(error.message, true);
  }
}

async function addConsentedContact(event) {
  event.preventDefault();
  const button = event.currentTarget.querySelector("button[type=submit]");
  button.disabled = true;
  try {
    const data = await request("/api/gmail/contacts", { method: "POST", body: JSON.stringify({ name: $("#consentName").value.trim(), email: $("#consentEmail").value.trim(), recordedAt: $("#consentDate").value, source: $("#consentSource").value.trim(), evidence: $("#consentEvidence").value.trim(), marketingEmail: $("#consentConfirmed").checked }) });
    ui.emailContacts = data.emailContacts || ui.emailContacts;
    $("#gmailConsentForm").reset();
    renderGmailIntegration();
    notify("Opted-in contact saved. Mira can include them in the automatic queue.");
  } catch (error) {
    notify(error.message, true);
  } finally {
    button.disabled = false;
  }
}

async function switchMode() {
  const next = ui.mode === "live" ? "simulation" : "live";
  if (next === "live" && !ui.connection.ready) {
    await checkConnection();
    if (!ui.connection.ready) {
      notify(ui.connection.installed ? "Codex CLI is installed but needs a sign-in." : "Install and sign in to Codex CLI to use live agents.", true);
      return;
    }
  }
  try {
    const data = await request("/api/mode", { method: "POST", body: JSON.stringify({ mode: next }) });
    ui.mode = data.mode;
    render();
    notify(next === "live" ? "Codex Live is on. New tasks will use real agents." : "Simulation is on. No model calls will run.");
  } catch (error) {
    notify(error.message, true);
  }
}

async function submitTask(event) {
  event.preventDefault();
  const prompt = $("#taskPrompt").value.trim();
  if (!prompt) return;
  const button = $("#delegateButton");
  button.disabled = true;
  button.querySelector("span:nth-child(2)").textContent = "Handing to Mira…";
  try {
    const data = await request("/api/tasks", { method: "POST", body: JSON.stringify({ description: prompt, assignee: $("#assigneeSelect").value }) });
    $("#taskPrompt").value = "";
    ui.tasks = data.tasks || ui.tasks;
    ui.activity = data.activity || ui.activity;
    render();
    notify(ui.mode === "live" ? "Mira is delegating to a real Codex agent." : "Mira has started a simulated handoff.");
    if (data.task?.id) openTask(data.task.id);
  } catch (error) {
    notify(error.message, true);
  } finally {
    button.disabled = false;
    button.querySelector("span:nth-child(2)").textContent = "Delegate task";
  }
}

async function reviewTask(taskId, decision, feedback = "") {
  if (decision === "revise" && !feedback.trim()) {
    notify("Add a short note for Mira before sending this back.", true);
    return;
  }
  try {
    const data = await request(`/api/tasks/${encodeURIComponent(taskId)}/review`, { method: "POST", body: JSON.stringify({ decision, feedback }) });
    ui.tasks = data.tasks || ui.tasks;
    ui.activity = data.activity || ui.activity;
    render();
    closeDrawer();
    notify(decision === "approve" ? "Marked as reviewed." : "Mira sent it back with your feedback.");
  } catch (error) {
    notify(error.message, true);
  }
}

async function cancelTask(taskId) {
  try {
    const data = await request(`/api/tasks/${encodeURIComponent(taskId)}/cancel`, { method: "POST", body: "{}" });
    ui.tasks = data.tasks || ui.tasks;
    ui.activity = data.activity || ui.activity;
    render();
    closeDrawer();
    notify("Task stopped.");
  } catch (error) {
    notify(error.message, true);
  }
}

function updateClock() {
  const now = new Date();
  $("#localClock").textContent = now.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  $("#todayLabel").textContent = now.toLocaleDateString("en-US", { weekday: "long", month: "short", day: "numeric" }).toUpperCase();
}

function bindEvents() {
  $$(".nav-item").forEach((button) => button.addEventListener("click", () => setView(button.dataset.view)));
  $$('[data-open-view]').forEach((button) => button.addEventListener("click", () => setView(button.dataset.openView)));
  $("#teamPeekButton").addEventListener("click", () => setView("team"));
  $("#askManagerLink").addEventListener("click", () => { setView("office"); $("#taskPrompt").focus(); });
  $("#taskForm").addEventListener("submit", submitTask);
  $("#modeToggle").addEventListener("click", switchMode);
  $("#integrationAction").addEventListener("click", () => ui.connection.signedIn ? $("#helpDialog").showModal() : checkConnection());
  $("#gmailConnectButton").addEventListener("click", connectGmail);
  $("#gmailDisconnectButton").addEventListener("click", disconnectGmail);
  $("#copyPhoneCode").addEventListener("click", async () => {
    const code = $("#phoneAccessCode").textContent.trim();
    if (!/^\d{6}$/.test(code)) return notify("Phone access is not ready yet.", true);
    try { await navigator.clipboard.writeText(code); notify("Phone pairing code copied."); }
    catch { notify("Copy the six-digit code shown here.", true); }
  });
  $("#gmailConsentForm").addEventListener("submit", addConsentedContact);
  $("#modeInfo").addEventListener("click", () => $("#helpDialog").showModal());
  $("#helpButton").addEventListener("click", () => $("#helpDialog").showModal());
  $("#notificationsButton").addEventListener("click", () => setView("activity"));
  $("#refreshButton").addEventListener("click", () => refreshState(true));
  $("#zoomIn").addEventListener("click", () => { ui.zoom = Math.min(1.2, +(ui.zoom + .1).toFixed(1)); setSceneZoom(); });
  $("#zoomOut").addEventListener("click", () => { ui.zoom = Math.max(.8, +(ui.zoom - .1).toFixed(1)); setSceneZoom(); });
  $("#zoomReset").addEventListener("click", () => { ui.zoom = 1; setSceneZoom(); });
  $("#centerViewButton").addEventListener("click", () => { ui.zoom = 1; setSceneZoom(); notify("Office view centered."); });
  $("#expandScene").addEventListener("click", () => $("#sceneViewport").classList.toggle("expanded"));
  $("#officeScene").addEventListener("click", (event) => {
    const taskBoard = event.target.closest('[data-scene-action="tasks"]');
    if (taskBoard) { setView("tasks"); return; }
    const target = event.target.closest("[data-employee]");
    if (target) openEmployee(target.dataset.employee);
  });
  $("#officeScene").addEventListener("keydown", (event) => {
    const taskBoard = event.target.closest('[data-scene-action="tasks"]');
    if (taskBoard && (event.key === "Enter" || event.key === " ")) { event.preventDefault(); setView("tasks"); return; }
    const target = event.target.closest("[data-employee]");
    if (target && (event.key === "Enter" || event.key === " ")) { event.preventDefault(); openEmployee(target.dataset.employee); }
  });
  document.addEventListener("keydown", (event) => { if (event.key === "Escape") closeDrawer(); });
}

bindEvents();
updateClock();
setInterval(updateClock, 30000);
refreshState().then(fillAssigneeOptions);
refreshPhoneAccess();
setInterval(refreshPhoneAccess, 30000);
setInterval(refreshState, 1600);

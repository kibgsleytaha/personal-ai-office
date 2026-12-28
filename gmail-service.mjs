import { createServer } from "node:http";
import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = dirname(fileURLToPath(import.meta.url));
const clientFile = join(root, "data", "google-oauth-client.json");
const keychainService = "CommunityOffice.Gmail." + (process.env.OFFICE_GMAIL_ADDRESS || "");
const keychainAccount = process.env.USER || "office";
const expectedEmail = String(process.env.OFFICE_GMAIL_ADDRESS || "").toLowerCase();
const scopes = ["openid", "email", "profile", "https://www.googleapis.com/auth/gmail.send", "https://www.googleapis.com/auth/gmail.readonly"];
const oauthFlows = new Map();

let refreshToken = expectedEmail ? readKeychainToken() : "";
let accessToken = "";
let accessTokenExpiresAt = 0;
let accountEmail = "";
let accountName = "";

function readKeychainToken() {
  try {
    return execFileSync("security", ["find-generic-password", "-s", keychainService, "-a", keychainAccount, "-w"], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim();
  } catch {
    return "";
  }
}

function writeKeychainToken(token) {
  execFileSync("security", ["add-generic-password", "-U", "-s", keychainService, "-a", keychainAccount, "-w", token], { stdio: ["ignore", "ignore", "pipe"] });
}

function deleteKeychainToken() {
  try { execFileSync("security", ["delete-generic-password", "-s", keychainService, "-a", keychainAccount], { stdio: ["ignore", "ignore", "ignore"] }); } catch {}
  refreshToken = "";
  accessToken = "";
  accessTokenExpiresAt = 0;
  accountEmail = "";
  accountName = "";
}

function oauthClient() {
  if (!existsSync(clientFile)) return null;
  try {
    const parsed = JSON.parse(readFileSync(clientFile, "utf8"));
    const client = parsed.installed;
    if (!client?.client_id || !client?.client_secret) return null;
    return { clientId: client.client_id, clientSecret: client.client_secret };
  } catch {
    return null;
  }
}

export function gmailStatus() {
  const configured = !!oauthClient();
  return {
    configured,
    connected: configured && !!refreshToken,
    email: accountEmail || (refreshToken ? expectedEmail : ""),
    name: accountName,
    setupFile: "data/google-oauth-client.json",
    message: !configured ? "Add a Google OAuth desktop client file, then connect Gmail once." : refreshToken ? "Gmail is connected to the office worker." : "Connect Gmail once to enable office mail.",
  };
}

function finishPage(res, ok, message) {
  const title = ok ? "Gmail connected" : "Gmail connection not completed";
  const color = ok ? "#286b50" : "#92533d";
  const safeMessage = String(message || "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  res.writeHead(ok ? 200 : 400, { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff", "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'" });
  res.end(`<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${title}</title><main style="font:16px system-ui;max-width:560px;margin:12vh auto;padding:24px;color:#26372e"><h1 style="color:${color}">${title}</h1><p>${safeMessage}</p><p>You can close this window and return to Your AI Office.</p></main>`);
}

function base64url(bytes) {
  return Buffer.from(bytes).toString("base64").replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export async function beginGmailOAuth() {
  if (!expectedEmail) throw new Error("Set OFFICE_GMAIL_ADDRESS before connecting Gmail.");
  const client = oauthClient();
  if (!client) throw new Error("Place the downloaded Google OAuth Desktop app JSON at data/google-oauth-client.json first.");
  if (oauthFlows.size) throw new Error("A Gmail connection window is already waiting for authorization.");

  const state = base64url(randomBytes(24));
  const verifier = base64url(randomBytes(48));
  const challenge = base64url(createHash("sha256").update(verifier).digest());
  const callbackServer = createServer((req, res) => {
    void completeGmailOAuth(req, res, state);
  });
  await new Promise((resolve, reject) => {
    callbackServer.once("error", reject);
    callbackServer.listen(0, "127.0.0.1", resolve);
  });
  const address = callbackServer.address();
  const redirectUri = `http://127.0.0.1:${address.port}/`;
  const flow = { state, verifier, redirectUri, client, callbackServer, timeout: null };
  oauthFlows.set(state, flow);
  flow.timeout = setTimeout(() => closeFlow(flow), 5 * 60 * 1000);
  const auth = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  auth.searchParams.set("client_id", client.clientId);
  auth.searchParams.set("redirect_uri", redirectUri);
  auth.searchParams.set("response_type", "code");
  auth.searchParams.set("scope", scopes.join(" "));
  auth.searchParams.set("access_type", "offline");
  auth.searchParams.set("prompt", "consent");
  auth.searchParams.set("state", state);
  auth.searchParams.set("code_challenge", challenge);
  auth.searchParams.set("code_challenge_method", "S256");
  return { authUrl: auth.toString() };
}

function closeFlow(flow) {
  clearTimeout(flow.timeout);
  oauthFlows.delete(flow.state);
  flow.callbackServer.close();
}

async function completeGmailOAuth(req, res, expectedState) {
  const flow = oauthFlows.get(expectedState);
  if (!flow) return finishPage(res, false, "This connection request expired. Start again from the office.");
  try {
    const callback = new URL(req.url, flow.redirectUri);
    const receivedState = callback.searchParams.get("state") || "";
    const supplied = Buffer.from(receivedState);
    const expected = Buffer.from(expectedState);
    if (supplied.length !== expected.length || !timingSafeEqual(supplied, expected)) throw new Error("The Google authorization state did not match. Start again from the office.");
    const code = callback.searchParams.get("code");
    if (callback.searchParams.get("error")) throw new Error("Google authorization was canceled or denied.");
    if (!code) throw new Error("Google did not return an authorization code.");

    const tokenResponse = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ code, client_id: flow.client.clientId, client_secret: flow.client.clientSecret, redirect_uri: flow.redirectUri, grant_type: "authorization_code", code_verifier: flow.verifier }),
    });
    const tokens = await tokenResponse.json();
    if (!tokenResponse.ok) throw new Error(tokens.error_description || tokens.error || "Google could not complete the Gmail connection.");
    const profileResponse = await fetch("https://www.googleapis.com/oauth2/v2/userinfo", { headers: { Authorization: `Bearer ${tokens.access_token}` } });
    const profile = await profileResponse.json();
    if (!profileResponse.ok || !profile.email) throw new Error("Google authorized the app, but the mailbox address could not be verified.");
    if (String(profile.email).toLowerCase() !== expectedEmail) throw new Error(`The connected account is ${profile.email}. The office is set up for ${expectedEmail}.`);
    if (!tokens.refresh_token && !refreshToken) throw new Error("Google did not return an offline refresh token. Start again and choose the full Gmail access option.");
    if (tokens.refresh_token) writeKeychainToken(tokens.refresh_token);
    refreshToken = tokens.refresh_token || refreshToken;
    accessToken = tokens.access_token;
    accessTokenExpiresAt = Date.now() + Math.max(0, Number(tokens.expires_in || 3600) - 60) * 1000;
    accountEmail = profile.email;
    accountName = profile.name || "";
    finishPage(res, true, `The office can now use ${profile.email}. Marketing sends remain blocked unless an opt-in consent record is attached.`);
  } catch (error) {
    finishPage(res, false, error.message || "Gmail could not be connected.");
  } finally {
    closeFlow(flow);
  }
}

async function getAccessToken() {
  if (accessToken && Date.now() < accessTokenExpiresAt) return accessToken;
  refreshToken ||= readKeychainToken();
  const client = oauthClient();
  if (!refreshToken || !client) throw new Error("Gmail is not connected to the office yet.");
  const response = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ client_id: client.clientId, client_secret: client.clientSecret, refresh_token: refreshToken, grant_type: "refresh_token" }),
  });
  const result = await response.json();
  if (!response.ok || !result.access_token) {
    if (result.error === "invalid_grant") deleteKeychainToken();
    throw new Error(result.error_description || result.error || "Gmail authorization expired. Connect Gmail again.");
  }
  accessToken = result.access_token;
  accessTokenExpiresAt = Date.now() + Math.max(0, Number(result.expires_in || 3600) - 60) * 1000;
  return accessToken;
}

function validateConsent(consent) {
  const recordedAt = Date.parse(consent?.recordedAt || "");
  const source = String(consent?.source || "").trim();
  const evidence = String(consent?.evidence || "").trim();
  if (consent?.marketingEmail !== true || !Number.isFinite(recordedAt) || recordedAt > Date.now() || !source || !evidence) {
    throw new Error("Not sent: explicit prior consent to marketing email, its date, source, and evidence are required.");
  }
  return { marketingEmail: true, recordedAt: new Date(recordedAt).toISOString(), source, evidence };
}

function encodeHeader(value) {
  const text = String(value || "").replace(/[\r\n]+/g, " ").trim();
  return /^[\x20-\x7E]*$/.test(text) ? text : `=?UTF-8?B?${Buffer.from(text, "utf8").toString("base64")}?=`;
}

function rawMessage({ to, subject, text, attachments = [], inReplyTo = "", references = "", fromName = accountName || "Mido" }) {
  const recipient = String(to || "").trim();
  const cleanSubject = String(subject || "").trim();
  const body = String(text || "").trim();
  if (!/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(recipient)) throw new Error("Add a valid recipient email address.");
  if (!cleanSubject || !body) throw new Error("An email subject and message are required.");
  if (/[\r\n]/.test(recipient)) throw new Error("Invalid recipient email address.");
  const totalBytes = attachments.reduce((sum, item) => sum + (Buffer.isBuffer(item.content) ? item.content.length : 0), 0);
  if (totalBytes > 17 * 1024 * 1024) throw new Error("The attached files are too large after email encoding. Keep the total below 17 MB.");

  const headers = [
    `From: ${encodeHeader(fromName)} <${accountEmail || expectedEmail}>`,
    `To: ${recipient}`,
    `Subject: ${encodeHeader(cleanSubject)}`,
    `Date: ${new Date().toUTCString()}`,
    "MIME-Version: 1.0",
  ];
  if (inReplyTo) headers.push(`In-Reply-To: ${String(inReplyTo).replace(/[\r\n]/g, "")}`);
  if (references) headers.push(`References: ${String(references).replace(/[\r\n]/g, "")}`);
  if (attachments.length) {
    const boundary = `office_${base64url(randomBytes(18))}`;
    headers.push(`Content-Type: multipart/mixed; boundary="${boundary}"`, "", `--${boundary}`, "Content-Type: text/plain; charset=UTF-8", "Content-Transfer-Encoding: base64", "", Buffer.from(body, "utf8").toString("base64").replace(/.{1,76}/g, "$&\r\n").trim());
    for (const item of attachments) {
      if (!Buffer.isBuffer(item.content)) throw new Error("An email attachment was not available as a file.");
      const filename = String(item.filename || "attachment.bin").replace(/[\r\n"\\]/g, "_").slice(0, 120);
      const contentType = /^[\w.+-]+\/[\w.+-]+$/.test(item.contentType || "") ? item.contentType : "application/octet-stream";
      headers.push(`--${boundary}`, `Content-Type: ${contentType}; name="${filename}"`, "Content-Transfer-Encoding: base64", `Content-Disposition: attachment; filename="${filename}"`, "", item.content.toString("base64").replace(/.{1,76}/g, "$&\r\n").trim());
    }
    headers.push(`--${boundary}--`, "");
  } else {
    headers.push("Content-Type: text/plain; charset=UTF-8", "Content-Transfer-Encoding: base64", "", Buffer.from(body, "utf8").toString("base64").replace(/.{1,76}/g, "$&\r\n").trim());
  }
  return { recipient, cleanSubject, raw: Buffer.from(headers.join("\r\n"), "utf8").toString("base64url") };
}

async function sendRawMessage({ recipient, cleanSubject, raw, threadId = "" }) {
  const token = await getAccessToken();
  const response = await fetch("https://gmail.googleapis.com/gmail/v1/users/me/messages/send", {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify({ raw, ...(threadId ? { threadId } : {}) }),
  });
  const result = await response.json();
  if (!response.ok) throw new Error(result.error?.message || "Gmail could not send the message.");
  return { messageId: result.id, threadId: result.threadId, to: recipient, subject: cleanSubject, sentAt: new Date().toISOString() };
}

export async function sendGmailMarketingMessage({ to, subject, text, consent, attachments = [] }) {
  const consentRecord = validateConsent(consent);
  const outgoingText = `${String(text || "").trim()}\n\nThis is a marketing message about website services. If you do not want further marketing email, reply STOP and you will be removed from future outreach.`;
  const message = rawMessage({ to, subject, text: outgoingText, attachments });
  return { ...await sendRawMessage(message), consent: consentRecord };
}

export async function sendGmailReply({ to, subject, text, threadId, inReplyTo, references }) {
  if (!threadId) throw new Error("A Gmail thread ID is required to send a reply.");
  const message = rawMessage({ to, subject, text, threadId, inReplyTo, references });
  return sendRawMessage({ ...message, threadId });
}

function mimeText(payload) {
  if (!payload) return "";
  if (payload.mimeType === "text/plain" && payload.body?.data) return Buffer.from(payload.body.data, "base64url").toString("utf8");
  for (const part of payload.parts || []) {
    const found = mimeText(part);
    if (found) return found;
  }
  return "";
}

export async function readGmailThread(threadId) {
  const token = await getAccessToken();
  const response = await fetch(`https://gmail.googleapis.com/gmail/v1/users/me/threads/${encodeURIComponent(threadId)}?format=full`, { headers: { Authorization: `Bearer ${token}` } });
  const result = await response.json();
  if (!response.ok) throw new Error(result.error?.message || "Gmail could not read this thread.");
  return (result.messages || []).map((message) => {
    const headers = Object.fromEntries((message.payload?.headers || []).map((header) => [String(header.name).toLowerCase(), header.value]));
    return { id: message.id, threadId: message.threadId, internalDate: Number(message.internalDate) || 0, from: headers.from || "", to: headers.to || "", subject: headers.subject || "", messageId: headers["message-id"] || "", references: headers.references || "", text: mimeText(message.payload) || message.snippet || "" };
  });
}

export function disconnectGmail() {
  deleteKeychainToken();
}

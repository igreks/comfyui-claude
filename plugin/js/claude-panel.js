import { app } from "../../scripts/app.js";

const CSS = `
#claude-sidebar {
    position: fixed;
    top: 0;
    right: -440px;
    width: 420px;
    height: 100vh;
    background: var(--comfy-menu-bg, #1a1a1a);
    border-left: 1px solid var(--border-color, #444);
    z-index: 9999;
    display: flex;
    flex-direction: column;
    transition: right 0.25s ease;
    font-family: sans-serif;
    color: var(--input-text, #ddd);
    font-size: 13px;
}
#claude-sidebar.open { right: 0; }

#claude-header {
    padding: 10px 14px;
    background: var(--comfy-input-bg, #252525);
    border-bottom: 1px solid var(--border-color, #444);
    display: flex;
    justify-content: space-between;
    align-items: center;
    font-weight: bold;
    font-size: 14px;
    flex-shrink: 0;
}
#claude-header-title { display: flex; align-items: center; gap: 8px; }
#claude-model-input {
    background: var(--comfy-menu-bg, #1a1a1a);
    color: var(--input-text, #ddd);
    border: 1px solid var(--border-color, #555);
    border-radius: 4px;
    padding: 2px 6px;
    font-size: 11px;
    width: 160px;
}
#claude-close-btn {
    background: none; border: none; color: inherit;
    cursor: pointer; font-size: 20px; line-height: 1; padding: 0 4px;
}
#claude-close-btn:hover { color: #fff; }

#claude-quick-actions {
    padding: 8px 10px;
    display: flex;
    gap: 6px;
    flex-wrap: wrap;
    border-bottom: 1px solid var(--border-color, #444);
    background: var(--comfy-input-bg, #252525);
    flex-shrink: 0;
}
.claude-quick-btn {
    padding: 4px 10px;
    border-radius: 4px;
    border: 1px solid var(--border-color, #555);
    background: var(--comfy-menu-bg, #333);
    color: var(--input-text, #ddd);
    cursor: pointer;
    font-size: 12px;
    white-space: nowrap;
}
.claude-quick-btn:hover { background: #444; border-color: #666; }
.claude-quick-btn:active { background: #555; }

#claude-messages {
    flex: 1;
    overflow-y: auto;
    padding: 12px 10px;
    display: flex;
    flex-direction: column;
    gap: 10px;
}
.claude-msg {
    padding: 9px 12px;
    border-radius: 8px;
    line-height: 1.55;
    white-space: pre-wrap;
    word-wrap: break-word;
}
.claude-msg.user {
    background: var(--comfy-input-bg, #2a2a2a);
    border: 1px solid var(--border-color, #444);
    margin-left: 30px;
    align-self: flex-end;
}
.claude-msg.assistant {
    background: #17344f;
    border: 1px solid #1e4a70;
    margin-right: 30px;
}
.claude-msg.system {
    background: transparent;
    color: #666;
    font-size: 11px;
    text-align: center;
    padding: 2px;
}
.claude-msg.error {
    background: #3d1a1a;
    border: 1px solid #6e2a2a;
    color: #ffaaaa;
}

#claude-input-area {
    padding: 10px;
    border-top: 1px solid var(--border-color, #444);
    display: flex;
    gap: 6px;
    flex-shrink: 0;
    align-items: flex-end;
}
#claude-textarea {
    flex: 1;
    min-height: 60px;
    max-height: 160px;
    background: var(--comfy-input-bg, #2a2a2a);
    color: var(--input-text, #ddd);
    border: 1px solid var(--border-color, #555);
    border-radius: 6px;
    padding: 8px;
    font-size: 13px;
    resize: vertical;
    font-family: inherit;
    box-sizing: border-box;
}
#claude-textarea:focus { outline: none; border-color: #2a6aaf; }
#claude-send-btn {
    padding: 8px 14px;
    background: #1e5a9f;
    color: white;
    border: none;
    border-radius: 6px;
    cursor: pointer;
    font-size: 13px;
    align-self: flex-end;
    white-space: nowrap;
}
#claude-send-btn:hover { background: #2a7abf; }
#claude-send-btn:disabled { background: #444; color: #888; cursor: not-allowed; }

.claude-spinner {
    display: inline-block;
    width: 12px; height: 12px;
    border: 2px solid #444;
    border-top-color: #7af;
    border-radius: 50%;
    animation: claude-spin 0.7s linear infinite;
    vertical-align: middle;
    margin-right: 6px;
}
@keyframes claude-spin { to { transform: rotate(360deg); } }

#claude-toggle {
    position: fixed;
    top: 50%;
    right: 0;
    transform: translateY(-50%);
    z-index: 10000;
    writing-mode: vertical-rl;
    text-orientation: mixed;
    padding: 14px 5px;
    background: #1e5a9f;
    color: white;
    border: none;
    border-radius: 6px 0 0 6px;
    cursor: pointer;
    font-size: 12px;
    letter-spacing: 1px;
    transition: right 0.25s ease;
}
#claude-toggle.shifted { right: 420px; }
#claude-toggle:hover { background: #2a7abf; }

#claude-amend-row {
    padding: 7px 10px;
    display: flex;
    gap: 6px;
    align-items: center;
    border-bottom: 1px solid var(--border-color, #444);
    background: #1a2a1a;
    flex-shrink: 0;
}
#claude-amend-label {
    font-size: 11px;
    color: #7abf7a;
    white-space: nowrap;
    font-weight: bold;
    flex-shrink: 0;
}
#claude-amend-input {
    flex: 1;
    background: #0f1f0f;
    color: #ccffcc;
    border: 1px solid #2a5a2a;
    border-radius: 4px;
    padding: 5px 8px;
    font-size: 12px;
    font-family: inherit;
}
#claude-amend-input:focus { outline: none; border-color: #4a9a4a; }
#claude-amend-input::placeholder { color: #4a7a4a; }
#claude-amend-btn {
    padding: 5px 12px;
    background: #1a5a1a;
    color: #ccffcc;
    border: 1px solid #2a7a2a;
    border-radius: 4px;
    cursor: pointer;
    font-size: 12px;
    white-space: nowrap;
    flex-shrink: 0;
}
#claude-amend-btn:hover { background: #2a7a2a; }
#claude-amend-btn:disabled { background: #1a2a1a; color: #4a6a4a; cursor: not-allowed; }

#claude-settings {
    display: none;
    flex-direction: column;
    gap: 8px;
    padding: 12px 14px;
    background: var(--comfy-input-bg, #252525);
    border-bottom: 2px solid #2a6aaf;
    flex-shrink: 0;
}
#claude-settings.visible { display: flex; }
.claude-setting-row { display: flex; align-items: center; gap: 8px; }
.claude-setting-label { font-size: 12px; color: #aaa; width: 130px; flex-shrink: 0; }
.claude-setting-input {
    flex: 1;
    background: var(--comfy-menu-bg, #1a1a1a);
    color: var(--input-text, #ddd);
    border: 1px solid var(--border-color, #555);
    border-radius: 4px;
    padding: 4px 8px;
    font-size: 12px;
    font-family: inherit;
}
.claude-setting-input:focus { outline: none; border-color: #2a6aaf; }
.claude-setting-hint { font-size: 10px; color: #555; margin-top: -4px; margin-left: 138px; }
#claude-settings-actions { display: flex; gap: 8px; justify-content: flex-end; margin-top: 4px; }
.claude-settings-btn { padding: 4px 14px; border-radius: 4px; border: 1px solid #555; cursor: pointer; font-size: 12px; }
#claude-settings-save { background: #1e5a9f; color: white; border-color: #2a6aaf; }
#claude-settings-save:hover { background: #2a7abf; }
#claude-settings-cancel { background: var(--comfy-menu-bg, #333); color: #ddd; }
#claude-settings-cancel:hover { background: #444; }
#claude-gear-btn { background: none; border: none; color: #888; cursor: pointer; font-size: 15px; padding: 0 2px; }
#claude-gear-btn:hover { color: #fff; }
#claude-gear-btn.active { color: #7af; }
`;

function looksLikeWorkflow(obj) {
    if (!obj || typeof obj !== "object" || Array.isArray(obj)) return false;
    return Array.isArray(obj.nodes) ||
           obj.last_node_id != null ||
           obj.last_link_id != null ||
           Object.keys(obj).some(k => !isNaN(k) && typeof obj[k] === "object");
}

function extractWorkflowJson(text) {
    // Try ```json first, then any ``` block, then bare JSON object in text
    const patterns = [
        /```json\s*([\s\S]*?)\s*```/g,
        /```\s*(\{[\s\S]*?\})\s*```/g,
    ];
    for (const re of patterns) {
        let m;
        re.lastIndex = 0;
        while ((m = re.exec(text)) !== null) {
            try {
                const parsed = JSON.parse(m[1]);
                if (looksLikeWorkflow(parsed)) return parsed;
            } catch {}
        }
    }
    // Last resort: find the largest {...} block in the raw text
    const raw = text.match(/\{[\s\S]{200,}\}/);
    if (raw) {
        try {
            const parsed = JSON.parse(raw[0]);
            if (looksLikeWorkflow(parsed)) return parsed;
        } catch {}
    }
    return null;
}

function makeLoadButton(json, label) {
    const btn = document.createElement("button");
    btn.className = "claude-quick-btn";
    btn.style.cssText = "margin-top:10px;display:block;width:100%;background:#1a3d2a;border-color:#2a6a3a;color:#aaffbb;font-size:13px;padding:7px;";
    btn.textContent = label;
    btn.addEventListener("click", () => {
        if (confirm("Replace the current workflow with Claude's version?")) {
            app.loadGraphData(json);
            btn.textContent = "✓ Loaded!";
            btn.disabled = true;
            btn.style.background = "#0a2a1a";
            btn.style.color = "#66cc88";
        }
    });
    return btn;
}

function finalizeAssistantMessage(el, text, messagesEl, isAmend) {
    el.innerHTML = "";
    const textSpan = document.createElement("span");
    textSpan.style.cssText = "white-space:pre-wrap;word-wrap:break-word;";
    textSpan.textContent = text;
    el.appendChild(textSpan);

    const json = extractWorkflowJson(text);
    if (json) {
        el.appendChild(makeLoadButton(json, "⬆ Load this workflow into ComfyUI"));
    } else if (isAmend) {
        // Amend always returns a workflow — if we couldn't parse it, show a warning
        const warn = document.createElement("div");
        warn.style.cssText = "margin-top:8px;font-size:11px;color:#aa8844;";
        warn.textContent = "⚠ Could not detect a workflow JSON in this response. Try asking Claude to wrap the workflow in a ```json block.";
        el.appendChild(warn);
    }
    messagesEl.scrollTop = messagesEl.scrollHeight;
}

function addMessage(messagesEl, role, text) {
    const div = document.createElement("div");
    div.className = `claude-msg ${role}`;
    if (role === "assistant" && text === "") {
        div.innerHTML = '<span class="claude-spinner"></span>Thinking…';
    } else {
        div.textContent = text;
    }
    messagesEl.appendChild(div);
    messagesEl.scrollTop = messagesEl.scrollHeight;
    return div;
}

async function sendMessage(message, workflow, messagesEl, sendBtn, modelInput) {
    if (!message) return;

    addMessage(messagesEl, "user", message);
    sendBtn.disabled = true;
    const thinking = addMessage(messagesEl, "assistant", "");

    try {
        const body = { message };
        if (workflow) body.workflow = workflow;
        const model = modelInput.value.trim();
        if (model) body.model = model;

        const resp = await fetch("/claude/chat", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(body),
        });
        const data = await resp.json();

        if (data.error) {
            thinking.className = "claude-msg error";
            thinking.textContent = `Error: ${data.error}`;
        } else {
            finalizeAssistantMessage(thinking, data.response, messagesEl, false);
        }
    } catch (e) {
        thinking.className = "claude-msg error";
        thinking.textContent = `Network error: ${e.message}`;
    } finally {
        sendBtn.disabled = false;
        messagesEl.scrollTop = messagesEl.scrollHeight;
    }
}

async function amendWorkflow(command, messagesEl, sendBtn, amendBtn, modelInput) {
    if (!command) return;

    addMessage(messagesEl, "user", `[Amend] ${command}`);
    sendBtn.disabled = true;
    amendBtn.disabled = true;
    const thinking = addMessage(messagesEl, "assistant", "");

    try {
        const workflow = app.graph.serialize();
        const body = { command, workflow };
        const model = modelInput.value.trim();
        if (model) body.model = model;

        const resp = await fetch("/claude/amend", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(body),
        });
        const data = await resp.json();

        if (data.error) {
            thinking.className = "claude-msg error";
            thinking.textContent = `Error: ${data.error}`;
        } else {
            finalizeAssistantMessage(thinking, data.response, messagesEl, true);
        }
    } catch (e) {
        thinking.className = "claude-msg error";
        thinking.textContent = `Network error: ${e.message}`;
    } finally {
        sendBtn.disabled = false;
        amendBtn.disabled = false;
        messagesEl.scrollTop = messagesEl.scrollHeight;
    }
}

function makeApplyAmendButton(critique, messagesEl, sendBtn, amendBtn, modelInput) {
    const btn = document.createElement("button");
    btn.className = "claude-quick-btn";
    btn.style.cssText = "margin-top:10px;display:block;width:100%;background:#1a3d2a;border-color:#2a6a3a;color:#aaffbb;font-size:13px;padding:7px;";
    btn.textContent = "✏ Fix these issues in the workflow";
    btn.addEventListener("click", () => {
        if (sendBtn.disabled) return;
        btn.disabled = true;
        btn.textContent = "✓ Sent to Amend";
        btn.style.background = "#0a2a1a";
        const command =
            "The latest render has these quality problems:\n" +
            critique +
            "\n\nAdjust the workflow's node parameters to fix these specific issues and improve photorealism " +
            "(e.g. sampler/scheduler, steps, CFG, the correct VAE, add a hires/second pass or a face/detail pass " +
            "where needed, strengthen the negative prompt). Keep any fixed seed unchanged so I can compare before and after.";
        amendWorkflow(command, messagesEl, sendBtn, amendBtn, modelInput);
    });
    return btn;
}

async function critiqueLastRender(messagesEl, sendBtn, amendBtn, modelInput) {
    addMessage(messagesEl, "user", "[Critique] Review my last render for quality & artifacts");
    sendBtn.disabled = true;
    amendBtn.disabled = true;
    const thinking = addMessage(messagesEl, "assistant", "");

    try {
        const body = {};
        const model = modelInput.value.trim();
        if (model) body.model = model;

        const resp = await fetch("/claude/critique-last", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(body),
        });
        const data = await resp.json();

        if (data.error) {
            thinking.className = "claude-msg error";
            thinking.textContent = `Error: ${data.error}`;
        } else {
            thinking.innerHTML = "";
            const textSpan = document.createElement("span");
            textSpan.style.cssText = "white-space:pre-wrap;word-wrap:break-word;";
            textSpan.textContent = data.response;
            thinking.appendChild(textSpan);

            if (data.image_path) {
                const meta = document.createElement("div");
                meta.style.cssText = "margin-top:6px;font-size:10px;color:#666;word-break:break-all;";
                meta.textContent = data.image_path;
                thinking.appendChild(meta);
            }
            thinking.appendChild(makeApplyAmendButton(data.response, messagesEl, sendBtn, amendBtn, modelInput));
        }
    } catch (e) {
        thinking.className = "claude-msg error";
        thinking.textContent = `Network error: ${e.message}`;
    } finally {
        sendBtn.disabled = false;
        amendBtn.disabled = false;
        messagesEl.scrollTop = messagesEl.scrollHeight;
    }
}

app.registerExtension({
    name: "Claude.Assistant",

    async setup() {
        // Inject styles
        const styleEl = document.createElement("style");
        styleEl.textContent = CSS;
        document.head.appendChild(styleEl);

        // ── Sidebar ──────────────────────────────────────────────
        const sidebar = document.createElement("div");
        sidebar.id = "claude-sidebar";

        // Header
        const header = document.createElement("div");
        header.id = "claude-header";
        header.innerHTML = `
            <div id="claude-header-title">
                <span>Claude Assistant</span>
                <input id="claude-model-input" type="text" placeholder="model (default)" title="Override model, e.g. claude-opus-4-7" />
            </div>
            <div style="display:flex;gap:4px;align-items:center;">
                <button id="claude-gear-btn" title="Settings">⚙</button>
                <button id="claude-close-btn" title="Close">×</button>
            </div>
        `;

        // Settings panel
        const settingsPanel = document.createElement("div");
        settingsPanel.id = "claude-settings";
        settingsPanel.innerHTML = `
            <div style="font-size:11px;font-weight:bold;color:#7af;text-transform:uppercase;letter-spacing:0.5px;margin-bottom:2px;">Settings</div>
            <div class="claude-setting-row">
                <label class="claude-setting-label">Claude binary</label>
                <input class="claude-setting-input" id="cfg-claude-bin" type="text" placeholder="auto-detect (~/.local/bin/claude)" />
            </div>
            <div class="claude-setting-hint">Leave blank to auto-detect. Full path overrides auto-detection.</div>
            <div class="claude-setting-row">
                <label class="claude-setting-label">Default model</label>
                <input class="claude-setting-input" id="cfg-default-model" type="text" placeholder="leave blank for Claude Code default" />
            </div>
            <div class="claude-setting-hint">e.g. claude-opus-4-7 — overridden by the model field in the header.</div>
            <div class="claude-setting-row">
                <label class="claude-setting-label">Chat timeout (s)</label>
                <input class="claude-setting-input" id="cfg-timeout-chat" type="number" min="10" max="600" />
            </div>
            <div class="claude-setting-hint">Timeout for chat, analyze, and explain requests.</div>
            <div class="claude-setting-row">
                <label class="claude-setting-label">Amend timeout (s)</label>
                <input class="claude-setting-input" id="cfg-timeout-amend" type="number" min="10" max="900" />
            </div>
            <div class="claude-setting-hint">Timeout for amend requests — large workflows need more time.</div>
            <div id="claude-settings-actions">
                <button class="claude-settings-btn" id="claude-settings-cancel">Cancel</button>
                <button class="claude-settings-btn" id="claude-settings-save">Save</button>
            </div>
        `;

        // Quick actions
        const quickActions = document.createElement("div");
        quickActions.id = "claude-quick-actions";
        const btnDefs = [
            { id: "qa-analyze", label: "Analyze Workflow", msg: "Analyze this ComfyUI workflow. Explain what each node does and describe the overall image generation pipeline." },
            { id: "qa-issues", label: "Find Issues", msg: "Review this ComfyUI workflow for potential issues, misconnected nodes, wrong data types, or inefficiencies. List any problems you find and suggest fixes." },
            { id: "qa-fix", label: "Fix Workflow", msg: "Fix all errors and issues in this ComfyUI workflow. Return the corrected workflow as a JSON code block (```json ... ```) followed by a concise list of what was changed." },
            { id: "qa-optimize", label: "Make Faster / Simpler", msg: "Optimize this ComfyUI workflow to make it faster and simpler. Remove redundant nodes, suggest more efficient alternatives, and reduce unnecessary steps. Return the improved workflow as a JSON code block (```json ... ```) followed by a summary of the changes made." },
            { id: "qa-explain", label: "Explain Nodes", msg: "List each node in this workflow and explain its purpose in plain language." },
        ];
        const critiqueBtn = document.createElement("button");
        critiqueBtn.id = "qa-critique";
        critiqueBtn.className = "claude-quick-btn";
        critiqueBtn.textContent = "🔍 Critique Last Render";
        critiqueBtn.title = "Have Claude inspect your most recent render for artifacts, then push a fix to Amend";
        critiqueBtn.style.cssText = "background:#3d2a1a;border-color:#6a4a2a;color:#ffcc99;";

        const clearBtn = document.createElement("button");
        clearBtn.className = "claude-quick-btn";
        clearBtn.textContent = "Clear";

        for (const def of btnDefs) {
            const btn = document.createElement("button");
            btn.id = def.id;
            btn.className = "claude-quick-btn";
            btn.textContent = def.label;
            quickActions.appendChild(btn);
        }
        quickActions.appendChild(critiqueBtn);
        quickActions.appendChild(clearBtn);

        // Amendment row
        const amendRow = document.createElement("div");
        amendRow.id = "claude-amend-row";
        amendRow.innerHTML = `
            <span id="claude-amend-label">✏ Amend:</span>
            <input id="claude-amend-input" type="text" placeholder="e.g. add controlnet, remove upscaler, add face restore…" />
            <button id="claude-amend-btn">Amend →</button>
        `;

        // Messages
        const messages = document.createElement("div");
        messages.id = "claude-messages";
        addMessage(messages, "system", "Claude is ready. Ask anything or use Amend to modify the workflow.");

        // Input area
        const inputArea = document.createElement("div");
        inputArea.id = "claude-input-area";
        const textarea = document.createElement("textarea");
        textarea.id = "claude-textarea";
        textarea.placeholder = "Ask Claude… (Enter to send, Shift+Enter for newline)";
        const sendBtn = document.createElement("button");
        sendBtn.id = "claude-send-btn";
        sendBtn.textContent = "Send";
        inputArea.append(textarea, sendBtn);

        sidebar.append(header, settingsPanel, quickActions, amendRow, messages, inputArea);
        document.body.appendChild(sidebar);

        // ── Edge toggle button ───────────────────────────────────
        const toggle = document.createElement("button");
        toggle.id = "claude-toggle";
        toggle.textContent = "Claude";
        document.body.appendChild(toggle);

        // ── State & helpers ──────────────────────────────────────
        const modelInput = sidebar.querySelector("#claude-model-input");
        let isOpen = false;

        const openPanel = () => { isOpen = true;  sidebar.classList.add("open");    toggle.classList.add("shifted"); };
        const closePanel = () => { isOpen = false; sidebar.classList.remove("open"); toggle.classList.remove("shifted"); };
        const togglePanel = () => isOpen ? closePanel() : openPanel();

        toggle.addEventListener("click", togglePanel);
        header.querySelector("#claude-close-btn").addEventListener("click", closePanel);

        // ── Settings panel ───────────────────────────────────────
        const gearBtn = header.querySelector("#claude-gear-btn");

        const populateSettings = (cfg) => {
            settingsPanel.querySelector("#cfg-claude-bin").value      = cfg.claude_bin      ?? "";
            settingsPanel.querySelector("#cfg-default-model").value   = cfg.default_model   ?? "";
            settingsPanel.querySelector("#cfg-timeout-chat").value    = cfg.timeout_chat    ?? 120;
            settingsPanel.querySelector("#cfg-timeout-amend").value   = cfg.timeout_amend   ?? 300;
        };

        const openSettings = async () => {
            try {
                const resp = await fetch("/claude/config");
                populateSettings(await resp.json());
            } catch (e) {
                populateSettings({});
            }
            settingsPanel.classList.add("visible");
            gearBtn.classList.add("active");
        };

        const closeSettings = () => {
            settingsPanel.classList.remove("visible");
            gearBtn.classList.remove("active");
        };

        gearBtn.addEventListener("click", () =>
            settingsPanel.classList.contains("visible") ? closeSettings() : openSettings()
        );

        settingsPanel.querySelector("#claude-settings-cancel").addEventListener("click", closeSettings);

        settingsPanel.querySelector("#claude-settings-save").addEventListener("click", async () => {
            const cfg = {
                claude_bin:     settingsPanel.querySelector("#cfg-claude-bin").value.trim(),
                default_model:  settingsPanel.querySelector("#cfg-default-model").value.trim(),
                timeout_chat:   parseInt(settingsPanel.querySelector("#cfg-timeout-chat").value) || 120,
                timeout_amend:  parseInt(settingsPanel.querySelector("#cfg-timeout-amend").value) || 300,
            };
            try {
                const resp = await fetch("/claude/config", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify(cfg),
                });
                if (resp.ok) {
                    const saved = await resp.json();
                    populateSettings(saved);
                    // Sync model input in header with new default
                    if (!modelInput.value && saved.default_model) modelInput.placeholder = saved.default_model;
                    closeSettings();
                    addMessage(messages, "system", "Settings saved.");
                } else {
                    addMessage(messages, "system", "Failed to save settings.");
                }
            } catch (e) {
                addMessage(messages, "system", `Error saving settings: ${e.message}`);
            }
        });

        const doSend = async () => {
            const text = textarea.value.trim();
            if (!text || sendBtn.disabled) return;
            textarea.value = "";
            await sendMessage(text, null, messages, sendBtn, modelInput);
        };

        sendBtn.addEventListener("click", doSend);
        textarea.addEventListener("keydown", (e) => {
            if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); doSend(); }
        });

        // Amendment row wiring
        const amendInput = sidebar.querySelector("#claude-amend-input");
        const amendBtn   = sidebar.querySelector("#claude-amend-btn");

        const doAmend = async () => {
            const cmd = amendInput.value.trim();
            if (!cmd || sendBtn.disabled) return;
            amendInput.value = "";
            openPanel();
            await amendWorkflow(cmd, messages, sendBtn, amendBtn, modelInput);
        };

        amendBtn.addEventListener("click", doAmend);
        amendInput.addEventListener("keydown", (e) => {
            if (e.key === "Enter") { e.preventDefault(); doAmend(); }
        });

        // Critique-last-render → amend loop
        critiqueBtn.addEventListener("click", async () => {
            if (sendBtn.disabled) return;
            openPanel();
            await critiqueLastRender(messages, sendBtn, amendBtn, modelInput);
        });

        clearBtn.addEventListener("click", () => {
            messages.innerHTML = "";
            addMessage(messages, "system", "Chat cleared.");
        });

        // Quick action buttons — send with current workflow attached
        for (const def of btnDefs) {
            sidebar.querySelector(`#${def.id}`).addEventListener("click", async () => {
                if (sendBtn.disabled) return;
                openPanel();
                const workflow = app.graph.serialize();
                await sendMessage(def.msg, workflow, messages, sendBtn, modelInput);
            });
        }

        // ── Menu bar button ──────────────────────────────────────
        try {
            const { ComfyButton } = await import("../../scripts/ui/components/button.js");
            const { ComfyButtonGroup } = await import("../../scripts/ui/components/buttonGroup.js");
            const group = new ComfyButtonGroup(
                new ComfyButton({
                    icon: "comment-account",
                    content: "Claude",
                    tooltip: "Open Claude AI Assistant",
                    classList: "comfyui-button comfyui-menu-mobile-collapse",
                    action: togglePanel,
                }).element
            );
            app.menu?.settingsGroup.element.before(group.element);
        } catch (_) {
            // Fallback for older ComfyUI versions
            const menu = document.querySelector(".comfy-menu");
            if (menu) {
                const btn = document.createElement("button");
                btn.textContent = "Claude AI";
                btn.style.cssText = "margin:4px 2px;padding:4px 10px;cursor:pointer;";
                btn.addEventListener("click", togglePanel);
                menu.appendChild(btn);
            }
        }
    },
});

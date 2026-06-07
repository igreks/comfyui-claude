# comfyui-claude

A ComfyUI custom node that embeds a Claude AI assistant directly into the ComfyUI web interface. It uses the [Claude Code CLI](https://docs.anthropic.com/en/docs/claude-code) as its backend, so no API key configuration is needed — just a working `claude` binary.

## Features

- **Sidebar chat panel** — ask Claude anything, optionally with the current workflow attached as context
- **Quick actions** — one-click buttons to analyze, find issues, fix, optimize, or explain the active workflow
- **Amend** — describe a change in plain language and get back a modified workflow you can load in one click. The amend prompt carries photorealism/artifact tuning knowledge (sampler, CFG, steps, hires pass, VAE, detailers, negative prompt)
- **Critique → Amend loop** — one click critiques your most recent render for artifacts and AI tells, then pushes a targeted fix straight into Amend
- **Claude Image Critic node** — a graph node (`Add Node → Claude → Claude Image Critic`) that takes an `IMAGE`, asks Claude about quality/artifacts, and outputs the critique as a `STRING` you can wire onward
- **Image analysis** — send a generated image path to Claude for description or critique
- **In-UI settings** — configure the Claude binary path, default model, and timeouts without restarting ComfyUI

## Requirements

- [ComfyUI](https://github.com/comfyanonymous/ComfyUI) installed locally
- [Claude Code CLI](https://docs.anthropic.com/en/docs/claude-code) installed and authenticated (`~/.local/bin/claude` or on `$PATH`)

## Installation

```bash
git clone https://github.com/igreks/comfyui-claude
cd comfyui-claude
./install.sh                        # auto-detects ComfyUI
# or
./install.sh /path/to/ComfyUI       # explicit path
```

The script creates a symlink from `ComfyUI/custom_nodes/comfyui-claude` → the `plugin/` directory, so any update to this repo is reflected immediately without reinstalling.

Restart ComfyUI after installing.

**Auto-detected ComfyUI locations** (searched in order):
```
~/ai/ComfyUI
~/ComfyUI
~/stable-diffusion/ComfyUI
~/Desktop/ComfyUI
/opt/ComfyUI
```

## Uninstall

```bash
./uninstall.sh
# or
./uninstall.sh /path/to/ComfyUI
```

## Usage

After ComfyUI starts, a **"Claude"** button appears in the menu bar and as a vertical tab on the right edge of the canvas. Click either to open the assistant panel.

### Chat

Type a message and press **Enter** (or click **Send**). Toggle **"attach workflow"** by including your question naturally — the current workflow JSON is sent automatically when you use a quick-action button.

### Quick actions

| Button | What it does |
|---|---|
| Analyze Workflow | Explains every node and the overall pipeline |
| Find Issues | Reviews for misconnected nodes, type mismatches, inefficiencies |
| Fix Workflow | Returns a corrected workflow as a loadable JSON block |
| Make Faster / Simpler | Removes redundant nodes, suggests efficient alternatives |
| Explain Nodes | Describes each node in plain language |
| 🔍 Critique Last Render | Inspects your newest output image for artifacts/AI tells, then offers a one-click **Fix these issues** button that feeds the critique into Amend |

### Quality loop (photorealism / artifact removal)

To iteratively improve an image:

1. Queue a generation as usual.
2. Click **🔍 Critique Last Render** — Claude views the newest image in your output folder and lists concrete defects (waxy skin, banding, bad hands, soft detail, …).
3. Click **✏ Fix these issues in the workflow** — the critique is sent to Amend, which adjusts samplers/CFG/steps/VAE and adds a hires or detail pass as needed.
4. Load the returned workflow and re-queue. Repeat.

Prefer it in-graph? Drop a **Claude Image Critic** node after your `VAE Decode` (`Add Node → Claude`). It outputs the critique as a `STRING` and shows it on the node after each run.

### Amend

Use the green **Amend** bar to modify the workflow with a natural-language command:

```
add controlnet openpose
remove upscaler
add face restore after VAE decode
switch to SDXL
```

Claude returns the full modified workflow. A **"Load this workflow"** button appears in the response — click it to replace the current graph.

### Model override

Enter a model name in the header field (e.g. `claude-opus-4-7`) to override the default for that session.

## Configuration

Open **Settings** (⚙ icon in the panel header) to adjust:

| Setting | Default | Description |
|---|---|---|
| Claude binary | *(auto)* | Full path to the `claude` executable. Leave blank to use `~/.local/bin/claude` or `claude` from `$PATH`. |
| Default model | *(CLI default)* | Model to use for all requests, e.g. `claude-opus-4-7`. Overridden by the per-session model field. |
| Chat timeout | 120 s | Timeout for chat, analyze, and explain requests. |
| Amend timeout | 500 s | Timeout for amend requests — large workflows need more time. |

Settings are saved to `plugin/config.json` and take effect immediately without a restart.

## API endpoints

The plugin exposes these routes on the ComfyUI server:

| Method | Path | Description |
|---|---|---|
| `GET` | `/claude/config` | Read current configuration |
| `POST` | `/claude/config` | Save configuration |
| `POST` | `/claude/chat` | Send a chat message, optionally with workflow JSON |
| `POST` | `/claude/amend` | Amend the workflow with a natural-language command |
| `POST` | `/claude/analyze-image` | Analyze an image file by path |
| `POST` | `/claude/critique-last` | Critique the newest image in the output folder for quality/artifacts |

## Troubleshooting

**"'claude' not found"** — Install Claude Code (`npm install -g @anthropic-ai/claude-code`) or set the full binary path in Settings.

**Timeout errors on Amend** — Large workflows take longer. Increase the Amend timeout in Settings (up to 900 s).

**Workflow JSON not detected in response** — Claude occasionally forgets to wrap the output in a ` ```json ``` ` block. Add "wrap the workflow in a \`\`\`json block" to your prompt and try again.

## License

MIT

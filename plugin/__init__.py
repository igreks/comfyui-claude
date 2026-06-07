import asyncio
import json
import logging
import os
import subprocess
import time

from aiohttp import web
from server import PromptServer

WEB_DIRECTORY = "./js"
# NODE_CLASS_MAPPINGS / NODE_DISPLAY_NAME_MAPPINGS are defined at the bottom of this file.

log = logging.getLogger("comfyui-claude")
logging.basicConfig(level=logging.DEBUG, format="[%(name)s] %(levelname)s %(message)s")

# ── Configuration ─────────────────────────────────────────────────────────────

_CONFIG_PATH = os.path.join(os.path.dirname(__file__), "config.json")
_DEFAULTS = {
    "claude_bin": "",        # leave blank to auto-detect ~/.local/bin/claude
    "default_model": "",     # leave blank to use Claude Code's default
    "timeout_chat": 120,     # seconds for chat / analyze requests
    "timeout_amend": 300,    # seconds for amend requests (large prompts)
}
_config_cache = None

DEFAULT_CRITIQUE_QUESTION = (
    "You are a critical photography and image-quality reviewer. Examine this AI-generated image "
    "and report concrete defects only. Check for: anatomy errors (hands, fingers, eyes, teeth, ears), "
    "unnatural/plastic or waxy skin, lighting and shadow inconsistencies, color banding or oversaturation, "
    "blur or lack of fine detail, warped backgrounds, duplicated objects, text/watermark artifacts, and "
    "any other 'AI tell'. Be specific and concise: a short bulleted list of the problems you actually see. "
    "If the image already looks photorealistic and clean, say so."
)


def _load_config():
    global _config_cache
    if _config_cache is not None:
        return _config_cache
    try:
        with open(_CONFIG_PATH) as f:
            _config_cache = {**_DEFAULTS, **json.load(f)}
    except (FileNotFoundError, json.JSONDecodeError):
        _config_cache = dict(_DEFAULTS)
    log.debug(f"config loaded: {_config_cache}")
    return _config_cache


def _save_config(data):
    global _config_cache
    merged = {k: data.get(k, v) for k, v in _DEFAULTS.items()}
    merged["timeout_chat"]  = max(10, int(merged["timeout_chat"]))
    merged["timeout_amend"] = max(10, int(merged["timeout_amend"]))
    with open(_CONFIG_PATH, "w") as f:
        json.dump(merged, f, indent=2)
    _config_cache = merged
    log.info(f"config saved: {merged}")
    return merged


def _get_claude_bin():
    cfg = _load_config()
    if cfg["claude_bin"]:
        return cfg["claude_bin"]
    path = os.path.expanduser("~/.local/bin/claude")
    return path if os.path.isfile(path) else "claude"


# Log resolved binary at startup
log.info(f"claude binary: {_get_claude_bin()} (exists={os.path.isfile(_get_claude_bin())})")


# ── Claude subprocess helpers ─────────────────────────────────────────────────

def _build_cmd(model=""):
    cfg = _load_config()
    cmd = [_get_claude_bin(), "--print"]
    effective_model = model or cfg["default_model"]
    if effective_model:
        cmd += ["--model", effective_model]
    return cmd


def _run_sync(cmd, prompt, timeout):
    log.debug(f"subprocess start: {cmd} | prompt size: {len(prompt)} chars | timeout: {timeout}s")
    t0 = time.monotonic()
    result = subprocess.run(
        cmd,
        input=prompt,
        capture_output=True,
        text=True,
        timeout=timeout,
        stdin=None,
    )
    elapsed = time.monotonic() - t0
    log.debug(f"subprocess done in {elapsed:.1f}s | rc={result.returncode} | stdout={len(result.stdout)} chars | stderr={result.stderr[:200]!r}")
    return result


async def _run_claude(prompt, model="", timeout=None):
    cfg = _load_config()
    if timeout is None:
        timeout = cfg["timeout_chat"]
    cmd = _build_cmd(model)
    log.info(f"_run_claude: model={model!r} prompt_size={len(prompt)} timeout={timeout}s")
    loop = asyncio.get_running_loop()
    try:
        result = await loop.run_in_executor(None, _run_sync, cmd, prompt, timeout)
        if result.returncode == 0:
            log.info(f"_run_claude: success, response={len(result.stdout)} chars")
            return {"response": result.stdout.strip()}
        log.error(f"_run_claude: failed rc={result.returncode} stderr={result.stderr[:300]!r}")
        return {"error": result.stderr.strip() or f"exit code {result.returncode}"}
    except subprocess.TimeoutExpired:
        log.error(f"_run_claude: TimeoutExpired after {timeout}s")
        return {"error": f"Claude Code timed out after {timeout}s. Increase 'timeout_amend' in settings."}
    except FileNotFoundError:
        log.error(f"_run_claude: FileNotFoundError for {_get_claude_bin()}")
        return {"error": f"'claude' not found at '{_get_claude_bin()}'. Check 'claude_bin' in settings."}
    except Exception as e:
        log.exception(f"_run_claude: unexpected error: {e}")
        return {"error": str(e)}


# ── System info ───────────────────────────────────────────────────────────────

def _get_system_info():
    info = {}
    try:
        r = subprocess.run(
            ["nvidia-smi", "--query-gpu=name,memory.total", "--format=csv,noheader,nounits"],
            capture_output=True, text=True, timeout=5, stdin=subprocess.DEVNULL,
        )
        if r.returncode == 0:
            gpus = []
            for line in r.stdout.strip().splitlines():
                parts = [p.strip() for p in line.split(",")]
                if len(parts) == 2:
                    try:
                        gpus.append(f"{parts[0]} ({int(parts[1]) // 1024} GB VRAM)")
                    except ValueError:
                        gpus.append(parts[0])
            if gpus:
                info["gpus"] = gpus
    except Exception:
        pass

    try:
        import folder_paths
        models = {}
        for cat in ["checkpoints", "loras", "controlnet", "vae", "unet", "clip", "upscale_models", "embeddings"]:
            try:
                files = folder_paths.get_filename_list(cat)
                if files:
                    models[cat] = files
            except Exception:
                pass
        if models:
            info["models"] = models
    except ImportError:
        log.warning("folder_paths not available — model list unavailable")

    log.debug(f"system_info: gpus={info.get('gpus')} model_cats={list(info.get('models', {}).keys())}")
    return info


# ── API endpoints ─────────────────────────────────────────────────────────────

@PromptServer.instance.routes.get("/claude/config")
async def get_config(request):
    log.info("GET /claude/config")
    return web.json_response(_load_config())


@PromptServer.instance.routes.post("/claude/config")
async def save_config(request):
    log.info("POST /claude/config")
    data = await request.json()
    saved = _save_config(data)
    return web.json_response(saved)


@PromptServer.instance.routes.post("/claude/chat")
async def claude_chat(request):
    log.info("POST /claude/chat received")
    data = await request.json()
    message = data.get("message", "").strip()
    workflow = data.get("workflow")
    model = data.get("model", "")
    log.debug(f"  message={message[:120]!r} has_workflow={workflow is not None} model={model!r}")

    if not message:
        log.warning("  rejected: empty message")
        return web.json_response({"error": "message is required"}, status=400)

    if workflow:
        wf_json = json.dumps(workflow, indent=2)
        log.debug(f"  workflow JSON size: {len(wf_json)} chars")
        prompt = (
            "You are an expert on ComfyUI workflows.\n\n"
            f"Current workflow JSON:\n```json\n{wf_json}\n```\n\n"
            f"User request: {message}"
        )
    else:
        prompt = message

    result = await _run_claude(prompt, model)
    status = 500 if "error" in result else 200
    log.info(f"POST /claude/chat -> {status}")
    return web.json_response(result, status=status)


@PromptServer.instance.routes.post("/claude/amend")
async def claude_amend(request):
    log.info("POST /claude/amend received")
    data = await request.json()
    command = data.get("command", "").strip()
    workflow = data.get("workflow")
    model = data.get("model", "")
    log.debug(f"  command={command!r} model={model!r}")

    if not command:
        return web.json_response({"error": "command is required"}, status=400)
    if not workflow:
        return web.json_response({"error": "workflow is required"}, status=400)

    sys_info = _get_system_info()

    sys_lines = []
    for gpu in sys_info.get("gpus", []):
        sys_lines.append(f"GPU: {gpu}")
    if not sys_lines:
        sys_lines.append("GPU: unknown (nvidia-smi unavailable)")
    for cat, files in sys_info.get("models", {}).items():
        sys_lines.append(f"Installed {cat}: {', '.join(files)}")

    wf_json = json.dumps(workflow, indent=2)
    log.debug(f"  workflow JSON size: {len(wf_json)} chars")

    prompt = f"""You are an expert ComfyUI workflow editor. Amend the provided workflow to fulfill the user's command.

SYSTEM INFORMATION:
{chr(10).join(sys_lines)}

CURRENT WORKFLOW (litegraph UI format):
```json
{wf_json}
```

AMENDMENT COMMAND: {command}

TASK:
1. Analyse the workflow — identify its architecture (SD1.5 / SDXL / Flux / other), existing nodes, and data flow.
2. Make the minimum changes needed to fulfil the command: add, remove, or rewire nodes as required.
3. Return the COMPLETE modified workflow as a single ```json ... ``` code block — not a diff, the full workflow.
4. After the JSON block, briefly list what you added/changed and why.

LITEGRAPH FORMAT RULES (follow exactly):
- "nodes": array of node objects. Each node: id (int), type (string), pos ([x,y]), size ([w,h]), inputs (array of {{name,type,link}}), outputs (array of {{name,type,links:[]}}), widgets_values (array).
- "links": array of link tuples — [link_id, from_node_id, from_output_slot, to_node_id, to_input_slot, type_string].
- "last_node_id": set to the highest node id in use.
- "last_link_id": set to the highest link id in use.
- New nodes must have id > current last_node_id; increment for each new node.
- New links must have id > current last_link_id; increment for each new link.
- Each input's "link" field = the link_id wired to it, or null.
- Each output's "links" field = array of link_ids leaving from it.
- Data types must match: LATENT↔LATENT, IMAGE↔IMAGE, CONDITIONING↔CONDITIONING, MODEL↔MODEL, VAE↔VAE, CLIP↔CLIP, INT↔INT, FLOAT↔FLOAT, STRING↔STRING.
- Place new nodes to the right of or below related nodes; avoid overlapping.
- Preserve all existing node IDs and connections unless the command explicitly requires changes.

QUALITY & PHOTOREALISM TUNING KNOWLEDGE (apply when the command is about image quality, realism, sharpness, detail, or removing artifacts):
- Sampler/scheduler: for photorealism prefer dpmpp_2m, dpmpp_2m_sde, or dpmpp_3m_sde with the karras or sgm_uniform scheduler. euler_a is fine but softer. Very low step counts cause noise/artifacts.
- Steps: 25-40 for SD1.5/SDXL is a good photoreal range; under ~20 often leaves residual noise. Flux looks clean around 20-30 steps.
- CFG: keep moderate to avoid the "burnt"/oversaturated look that reads as fake. SD1.5/SDXL: ~4-7. Flux: use the FluxGuidance node (~3.5), not high CFG. Excessive CFG creates halos, oversaturation, and edge artifacts.
- Native resolution: generate at the model's native size to avoid duplicated limbs/faces. SD1.5 ~512-768, SDXL ~1024, Flux ~1024. Avoid extreme aspect ratios in a single pass.
- Hires / second pass: the single biggest realism gain. Add a latent upscale (1.5-2x, e.g. LatentUpscaleBy or an ESRGAN-style ImageUpscaleWithModel) followed by a second KSampler at denoise ~0.35-0.5. This adds fine texture and removes low-res artifacts.
- VAE: a correct VAE fixes washed-out colors and blocky artifacts. SD1.5 -> vae-ft-mse-840000; SDXL -> sdxl_vae (or the baked-in VAE). Use one from the installed list when available.
- Detailers: for faces/eyes/hands add a detail pass (FaceDetailer / ADetailer-style, or a cropped second sampler) — this resolves the most common "AI tell" artifacts. Only suggest detailer nodes if such custom nodes appear installed; otherwise recommend a manual second-pass crop or note the dependency.
- Negative prompt (SD1.5/SDXL only — Flux does not use a classic negative without special nodes): strengthen with terms like "deformed, extra fingers, mutated hands, bad anatomy, lowres, jpeg artifacts, blurry, plastic skin, oversaturated, watermark".
- Positive prompt: nudge toward realism with concrete photographic terms (e.g. "natural skin texture, soft natural lighting, shot on 85mm, shallow depth of field") rather than vague boosters.
- Determinism: do not randomize a fixed seed the user set; preserve seed/control_after_generate so they can compare before/after.
- When the user pastes an image critique, map each named defect to the specific parameter/node change that fixes it (e.g. "waxy skin" -> add hires second pass + skin texture prompt; "banding" -> correct VAE; "extra fingers" -> hand detailer + negative terms).

MODEL CONSTRAINTS:
- Use only nodes and architectures compatible with the detected model type.
- If the command requires a model not present in the installed list: recommend the best specific model filename to download given the GPU VRAM, state which subfolder of ComfyUI/models/ to place it in, and explain why it is the best choice for this hardware."""

    cfg = _load_config()
    result = await _run_claude(prompt, model, timeout=cfg["timeout_amend"])
    status = 500 if "error" in result else 200
    log.info(f"POST /claude/amend -> {status}")
    return web.json_response(result, status=status)


@PromptServer.instance.routes.post("/claude/analyze-image")
async def claude_analyze_image(request):
    log.info("POST /claude/analyze-image received")
    data = await request.json()
    question = data.get("question", "Describe this image.").strip()
    image_path = data.get("image_path", "")
    model = data.get("model", "")
    log.debug(f"  question={question!r} image_path={image_path!r} model={model!r}")

    if not image_path or not os.path.exists(image_path):
        log.warning(f"  rejected: image_path not found: {image_path!r}")
        return web.json_response({"error": "valid image_path is required"}, status=400)

    prompt = f"{question}\n\nImage file: {image_path}"
    result = await _run_claude(prompt, model)
    status = 500 if "error" in result else 200
    log.info(f"POST /claude/analyze-image -> {status}")
    return web.json_response(result, status=status)


def _find_newest_output_image():
    """Return the path to the most recently modified image in ComfyUI's output dir, or None."""
    try:
        import folder_paths
        out_dir = folder_paths.get_output_directory()
    except Exception:
        log.warning("folder_paths unavailable — cannot locate output images")
        return None
    exts = (".png", ".jpg", ".jpeg", ".webp")
    newest, newest_mtime = None, -1.0
    for root, _dirs, files in os.walk(out_dir):
        for name in files:
            if name.lower().endswith(exts):
                p = os.path.join(root, name)
                try:
                    m = os.path.getmtime(p)
                except OSError:
                    continue
                if m > newest_mtime:
                    newest, newest_mtime = p, m
    return newest


@PromptServer.instance.routes.post("/claude/critique-last")
async def claude_critique_last(request):
    """Critique the most recent render in the output directory (sidebar quality loop)."""
    log.info("POST /claude/critique-last received")
    data = await request.json()
    question = (data.get("question") or "").strip() or DEFAULT_CRITIQUE_QUESTION
    model = data.get("model", "")

    image_path = _find_newest_output_image()
    if not image_path:
        log.warning("  no output image found")
        return web.json_response(
            {"error": "No rendered image found in the output folder. Queue a generation first."},
            status=404,
        )
    log.info(f"  critiquing newest render: {image_path}")

    prompt = f"{question}\n\nImage file: {image_path}"
    result = await _run_claude(prompt, model)
    if "response" in result:
        result["image_path"] = image_path
    status = 500 if "error" in result else 200
    log.info(f"POST /claude/critique-last -> {status}")
    return web.json_response(result, status=status)


# ── Graph node: Claude Image Critic ───────────────────────────────────────────

def _tensor_to_tempfile(image):
    """Save the first image of a ComfyUI IMAGE batch to a temp PNG and return its path."""
    import numpy as np
    from PIL import Image as PILImage

    frame = image[0]
    arr = frame.cpu().numpy() if hasattr(frame, "cpu") else np.asarray(frame)
    arr = (np.clip(arr, 0.0, 1.0) * 255.0).round().astype(np.uint8)
    if arr.ndim == 3 and arr.shape[2] == 1:
        arr = arr[:, :, 0]

    try:
        import folder_paths
        temp_dir = folder_paths.get_temp_directory()
    except Exception:
        temp_dir = os.path.join(os.path.dirname(__file__), "_tmp")
    os.makedirs(temp_dir, exist_ok=True)

    path = os.path.join(temp_dir, f"claude_critic_{int(time.time() * 1000)}.png")
    PILImage.fromarray(arr).save(path)
    return path


class ClaudeImageCritic:
    """Sends an image to Claude (vision) and outputs a text critique usable in the graph."""

    @classmethod
    def INPUT_TYPES(cls):
        return {
            "required": {
                "image": ("IMAGE",),
                "question": ("STRING", {"multiline": True, "default": DEFAULT_CRITIQUE_QUESTION}),
            },
            "optional": {
                "model": ("STRING", {"multiline": False, "default": ""}),
            },
        }

    RETURN_TYPES = ("STRING",)
    RETURN_NAMES = ("critique",)
    FUNCTION = "critique"
    CATEGORY = "Claude"
    OUTPUT_NODE = True

    def critique(self, image, question, model=""):
        cfg = _load_config()
        path = None
        try:
            path = _tensor_to_tempfile(image)
            prompt = f"{question}\n\nImage file: {path}"
            cmd = _build_cmd(model)
            log.info(f"ClaudeImageCritic: image={path} model={model!r}")
            result = _run_sync(cmd, prompt, cfg["timeout_chat"])
            if result.returncode == 0:
                text = result.stdout.strip()
            else:
                text = f"[Claude error] {result.stderr.strip() or f'exit code {result.returncode}'}"
        except subprocess.TimeoutExpired:
            text = f"[Claude error] timed out after {cfg['timeout_chat']}s (increase Chat timeout in settings)"
        except FileNotFoundError:
            text = f"[Claude error] 'claude' not found at '{_get_claude_bin()}'"
        except Exception as e:
            log.exception("ClaudeImageCritic failed")
            text = f"[Claude error] {e}"
        finally:
            if path and os.path.isfile(path):
                try:
                    os.remove(path)
                except OSError:
                    pass
        return {"ui": {"text": [text]}, "result": (text,)}


NODE_CLASS_MAPPINGS = {"ClaudeImageCritic": ClaudeImageCritic}
NODE_DISPLAY_NAME_MAPPINGS = {"ClaudeImageCritic": "Claude Image Critic"}

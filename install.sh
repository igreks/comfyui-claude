#!/usr/bin/env bash
set -euo pipefail

PLUGIN_SRC="$(cd "$(dirname "$0")/plugin" && pwd)"
TARGET_NAME="comfyui-claude"

# ── Find ComfyUI ─────────────────────────────────────────────────────────────
if [ "${1:-}" != "" ]; then
    COMFYUI_PATH="$1"
else
    COMFYUI_PATH=""
    for candidate in \
        "$HOME/ai/ComfyUI" \
        "$HOME/ComfyUI" \
        "$HOME/stable-diffusion/ComfyUI" \
        "$HOME/Desktop/ComfyUI" \
        "/opt/ComfyUI"
    do
        if [ -d "$candidate/custom_nodes" ]; then
            COMFYUI_PATH="$candidate"
            break
        fi
    done
fi

if [ -z "$COMFYUI_PATH" ] || [ ! -d "$COMFYUI_PATH/custom_nodes" ]; then
    echo "ERROR: ComfyUI not found."
    echo "Usage: ./install.sh [/path/to/ComfyUI]"
    echo ""
    echo "Searched:"
    echo "  ~/ai/ComfyUI  ~/ComfyUI  ~/stable-diffusion/ComfyUI  ~/Desktop/ComfyUI  /opt/ComfyUI"
    exit 1
fi

TARGET="$COMFYUI_PATH/custom_nodes/$TARGET_NAME"

# ── Install (symlink so updates to this repo are reflected immediately) ───────
if [ -L "$TARGET" ]; then
    echo "Removing existing symlink: $TARGET"
    rm "$TARGET"
elif [ -d "$TARGET" ]; then
    echo "Removing existing directory: $TARGET"
    rm -rf "$TARGET"
fi

ln -s "$PLUGIN_SRC" "$TARGET"
echo "Installed: $TARGET -> $PLUGIN_SRC"
echo ""
echo "Restart ComfyUI to activate the plugin."

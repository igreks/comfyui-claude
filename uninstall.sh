#!/usr/bin/env bash
set -euo pipefail

TARGET_NAME="comfyui-claude"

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

TARGET="$COMFYUI_PATH/custom_nodes/$TARGET_NAME"

if [ -L "$TARGET" ]; then
    rm "$TARGET"
    echo "Removed symlink: $TARGET"
elif [ -d "$TARGET" ]; then
    rm -rf "$TARGET"
    echo "Removed directory: $TARGET"
else
    echo "Not installed at: $TARGET"
fi

import { app } from "../../scripts/app.js";
import { ComfyWidgets } from "../../scripts/widgets.js";

// Displays the Claude Image Critic's text output directly on the node after execution.
app.registerExtension({
    name: "Claude.ImageCritic",

    async beforeRegisterNodeDef(nodeType, nodeData) {
        if (nodeData.name !== "ClaudeImageCritic") return;

        const onExecuted = nodeType.prototype.onExecuted;
        nodeType.prototype.onExecuted = function (message) {
            onExecuted?.apply(this, arguments);

            const text = Array.isArray(message?.text)
                ? message.text.join("")
                : (message?.text ?? "");

            let widget = this.widgets?.find((w) => w.name === "critique_display");
            if (!widget) {
                widget = ComfyWidgets["STRING"](
                    this,
                    "critique_display",
                    ["STRING", { multiline: true }],
                    app,
                ).widget;
                widget.inputEl.readOnly = true;
                widget.inputEl.style.opacity = "0.85";
            }
            widget.value = text;

            // Grow the node so the critique is readable.
            requestAnimationFrame(() => {
                const sz = this.computeSize();
                this.size[0] = Math.max(this.size[0], sz[0]);
                this.size[1] = Math.max(this.size[1], sz[1]);
                app.graph.setDirtyCanvas(true, false);
            });
        };
    },
});

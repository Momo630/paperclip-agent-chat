import test from "node:test";
import assert from "node:assert/strict";
import { createTestHarness } from "@paperclipai/plugin-sdk/testing";
import plugin, { buildBoardChatPrompt, extractErrorText, extractResponseText } from "../src/worker.js";
import manifest from "../src/manifest.js";

test("Board Chat handles a Codex response and requires confirmation before task creation", async () => {
  const prompt = buildBoardChatPrompt([
    { role: "user", text: "Plan the release", timestamp: "2026-07-11T00:00:00Z" },
  ]);
  assert.match(prompt, /create Paperclip tasks only when the latest board message explicitly asks/i);
  assert.match(prompt, /do not start implementation/i);

  const codex = '{"type":"item.completed","item":{"type":"agent_message","text":"Proposed two tasks."}}\n';
  assert.equal(extractResponseText(codex), "Proposed two tasks.");
  assert.equal(
    extractErrorText('{"type":"turn.failed","error":{"message":"Usage limit reached"}}\n'),
    "Usage limit reached",
  );

  const harness = createTestHarness({ manifest });
  harness.seed({ agents: [{ id: "agent-1", companyId: "company-1" }] });
  await plugin.definition.setup(harness.ctx);

  await harness.performAction("send-message", {
    agentId: "agent-1",
    companyId: "company-1",
    message: "Plan the release",
  });
  await new Promise(setImmediate);

  const [session] = await harness.ctx.agents.sessions.list("agent-1", "company-1");
  harness.simulateSessionEvent(session.sessionId, {
    runId: "run-1",
    seq: 1,
    eventType: "chunk",
    stream: "stdout",
    message: codex,
    payload: null,
  });
  harness.simulateSessionEvent(session.sessionId, {
    runId: "run-1",
    seq: 2,
    eventType: "done",
    stream: "system",
    message: "Run completed",
    payload: null,
  });
  await new Promise(setImmediate);
  await harness.getData("chat-history", { agentId: "agent-1", companyId: "company-1" });

  assert.deepEqual(harness.getState({
    scopeKind: "agent",
    scopeId: "agent-1",
    namespace: "agent-chat",
    stateKey: "history",
  }).map(({ role, text }) => ({ role, text })), [
    { role: "user", text: "Plan the release" },
    { role: "agent", text: "Proposed two tasks." },
  ]);
});

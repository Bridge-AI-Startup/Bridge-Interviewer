import request from "supertest";
import { describe, expect, it } from "vitest";
import { tidyBoard } from "@interviewer/shared";
import { createVoiceLlmApp, untilMarker } from "../src/services/voiceLlm";
import { as, coding, FakeLlm, FakeVoice, makeApp, makeContext, useTestDatabase } from "./helpers";

useTestDatabase();

const SECRET = "voice-llm-test-secret";
type App = ReturnType<typeof makeApp>;

async function begin(app: App, engine: "agent" | "server") {
  const id = (await request(app).post("/api/sessions").set(as("alice")).send(coding)).body.session.id as string;
  await request(app).post(`/api/sessions/${id}/start`).set(as("alice")).send({ channel: "voice", recording: false, engine });
  return id;
}
const live = async (app: App, id: string) => (await request(app).get(`/api/sessions/${id}/live`).set(as("alice"))).body.live;
const work = async (app: App, id: string) => (await request(app).get(`/api/sessions/${id}/work`).set(as("alice"))).body.work as string;

async function* pieces(...parts: string[]) {
  for (const p of parts) yield p;
}
async function read(stream: (onBoard: (text: string) => void) => AsyncIterable<string>) {
  const boards: string[] = [];
  let said = "";
  for await (const piece of stream((text) => void boards.push(text))) said += piece;
  return { said, boards };
}

describe("the board", () => {
  it("tidies what the interviewer writes", () => {
    expect(tidyBoard("\n```\n{ [ ] }   \n      ^\n```\n\n")).toBe("{ [ ] }\n      ^");
    expect(tidyBoard(Array.from({ length: 30 }, (_, i) => `line ${i}`).join("\n")).split("\n")).toHaveLength(12);
    expect(tidyBoard("  \n ")).toBe("");
  });

  it("keeps board text out of the spoken words, even when the markers arrive in pieces", async () => {
    const seen = { marker: false, said: "" };
    const out = await read((onBoard) => untilMarker(pieces("[[bo", "ard]]\n{ [ ", "] }\n[[/bo", "ard]]\nI've put an example on the board. ", "What closes last?"), seen, onBoard));
    expect(out.boards).toEqual(["\n{ [ ] }\n"]);
    expect(out.said).toBe("I've put an example on the board. What closes last?");
    // A blank line before the board is not spoken either.
    const lead = await read((onBoard) => untilMarker(pieces("\n[[board]]1 2[[/board]]\nLook at the board."), { marker: false, said: "" }, onBoard));
    expect(lead.said).toBe("Look at the board.");
    expect(seen.said).toBe(out.said);

    // In the middle of a reply, and followed by the signal to move on.
    const mid = { marker: false, said: "" };
    const both = await read((onBoard) => untilMarker(pieces("Look here. [[board]]1 2 3[[/board]] Good. [[next_part]] never said"), mid, onBoard));
    expect(both.boards).toEqual(["1 2 3"]);
    expect(both.said).toBe("Look here. Good.");
    expect(mid.marker).toBe(true);

    // A reply cut off inside the board is still never spoken.
    const cut = await read((onBoard) => untilMarker(pieces("Here. [[board]]( ( )"), { marker: false, said: "" }, onBoard));
    expect(cut.said).toBe("Here. ");
    expect(cut.boards).toEqual(["( ( )"]);
  });

  it("agent-led: the tool puts text on the screen, in the record and in the log", async () => {
    const app = makeApp(makeContext({ voice: new FakeVoice() }));
    const id = await begin(app, "agent");
    expect((await live(app, id)).board).toEqual({ shown: "", version: 0 });
    expect(await work(app, id)).toContain("You have written nothing on it.");

    const shown = await request(app).post(`/api/sessions/${id}/board`).set(as("alice")).send({ text: "```\n{ [ ] }\n```" });
    expect(shown.body.result.shown).toBe(true);
    expect((await live(app, id)).board).toEqual({ shown: "{ [ ] }", version: 1 });

    // The same text again changes nothing; new text replaces it.
    await request(app).post(`/api/sessions/${id}/board`).set(as("alice")).send({ text: "{ [ ] }" });
    expect((await live(app, id)).board.version).toBe(1);
    await request(app).post(`/api/sessions/${id}/board`).set(as("alice")).send({ text: "( ]" });
    expect((await live(app, id)).board).toEqual({ shown: "( ]", version: 2 });
    expect((await request(app).post(`/api/sessions/${id}/board`).set(as("alice")).send({ text: "  " })).body.result.shown).toBe(false);

    // The candidate's notes reach the interviewer too.
    await request(app).post(`/api/sessions/${id}/board/notes`).set(as("alice")).send({ notes: "still open: {" }).expect(200);
    const record = await work(app, id);
    expect(record).toContain("<board>");
    expect(record).toContain("( ]");
    expect(record).toContain("The candidate's own notes:\nstill open: {");

    const session = (await request(app).get(`/api/sessions/${id}`).set(as("alice"))).body.session;
    expect(session.board).toEqual({ shown: "( ]", version: 2, notes: "still open: {" });
    const events = (await request(app).get(`/api/sessions/${id}/events`).set(as("alice"))).body.events as { type: string; data: { text: string } }[];
    expect(events.filter((e) => e.type === "board").map((e) => e.data.text)).toEqual(["{ [ ] }", "( ]"]);

    // Someone else's interview can't be written to.
    await request(app).post(`/api/sessions/${id}/board`).set(as("bob")).send({ text: "x" }).expect(404);
  });

  it("server-led: board text in a reply is shown, not spoken", async () => {
    const llm = new FakeLlm(() => "[[board]]\n{ [ ] }\n[[/board]]\nI've put an example on the board. Which bracket closes last?");
    const ctx = makeContext({ voice: new FakeVoice(), llm });
    const app = makeApp(ctx);
    const replies = createVoiceLlmApp(ctx, SECRET);
    const id = await begin(app, "server");
    const token = await request(app).post(`/api/sessions/${id}/voice/token`).set(as("alice")).send({});
    const reply = await request(replies)
      .post("/chat/completions")
      .set("Authorization", `Bearer ${SECRET}`)
      .send({ messages: [{ role: "user", content: "I have no clue." }], elevenlabs_extra_body: token.body.extraBody });

    expect(reply.text).toContain("I've put an example on the board.");
    expect(reply.text).not.toContain("board]]");
    expect(reply.text).not.toContain("{ [ ] }");
    expect((await live(app, id)).board).toEqual({ shown: "{ [ ] }", version: 1 });
    expect(llm.calls.at(-1)!.system).toContain("[[board]]");

    // The next reply's record shows what is on the board.
    await request(replies)
      .post("/chat/completions")
      .set("Authorization", `Bearer ${SECRET}`)
      .send({ messages: [{ role: "user", content: "The curly one." }], elevenlabs_extra_body: token.body.extraBody });
    expect(llm.calls.at(-1)!.input).toContain("<board>\nYou wrote this");
  });

  it("agent-led: the instructions name the tool", async () => {
    const app = makeApp(makeContext({ voice: new FakeVoice() }));
    const id = await begin(app, "agent");
    const token = await request(app).post(`/api/sessions/${id}/voice/token`).set(as("alice")).send({});
    expect(token.body.prompt).toContain("show_on_board");
    expect(token.body.prompt).not.toContain("[[board]]");
  });
});

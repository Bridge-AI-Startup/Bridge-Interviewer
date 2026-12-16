# Plan: system design interviews

**State:** scaffolded only. Start after coding milestone 6.

**Experience:** a voice conversation beside an Excalidraw whiteboard in the app.
The interviewer sees the board and asks about what is drawn.

**Phases:** requirements, estimates, high-level design, deep dive, tradeoffs,
wrap up.

**Seeing the board:** convert the drawing to a compact list of labeled shapes and
connections, and send it to the voice agent after meaningful changes. Save
snapshots to the event log, with periodic images for the report.

**Director:** compares the board and conversation with the problem's key
tradeoffs, then picks one area to explore. There is no single right design.

**Report:** requirements, structure, depth, scaling, tradeoffs and communication,
each citing a quote or a board snapshot.

**Reuses:** voice, event log, director, report and replay from coding.
**New:** whiteboard, board summaries, design problems with notes on tradeoffs.

**Done when:** the interviewer asks about a component that was just drawn, and
two different sound designs can both score well.

**Open:** how well do summaries work for messy drawings without labels?

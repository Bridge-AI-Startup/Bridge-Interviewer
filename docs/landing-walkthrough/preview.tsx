import * as React from "react"
import { createRoot } from "react-dom/client"
import Walkthrough from "./Walkthrough"

createRoot(document.getElementById("root")!).render(
    <main>
        <h2>One interview, start to finish.</h2>
        <p className="sub">A short one you can click through. Say your approach, fix the bug, read what comes back.</p>
        <Walkthrough />
    </main>
)

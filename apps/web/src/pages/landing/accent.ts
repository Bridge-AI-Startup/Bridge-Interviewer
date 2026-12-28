import { useEffect, useState } from "react"

/* Try-out, 2026-12-27: lets Saaz compare the acid lime accent with the indigo on the landing page and
   the launch video. The lime rules are the ones under :where(.lime) in each stylesheet. When one
   palette is chosen, delete this file, the switch buttons and the losing rules. */
const KEY = "bridge-accent-tryout"

function saved() {
    try {
        return localStorage.getItem(KEY) !== "indigo"
    } catch {
        return true
    }
}

export function useAccent() {
    const [lime, setLime] = useState(saved)
    useEffect(() => {
        document.documentElement.classList.toggle("lime", lime)
        try {
            localStorage.setItem(KEY, lime ? "lime" : "indigo")
        } catch {
            // Private windows can refuse storage; the switch still works for this visit.
        }
        return () => document.documentElement.classList.remove("lime")
    }, [lime])
    return [lime, () => setLime((v) => !v)] as const
}

import { useEffect } from "react"

/* Lime is the accent (decided 2026-12-28; indigo is dropped). The landing page and the launch video still
   carry their lime colours as rules under .lime, so these pages put that class on <html> while they are
   open. When those rules are folded into the base styles, delete this file. */
export function useAccent() {
    useEffect(() => {
        document.documentElement.classList.add("lime")
        return () => document.documentElement.classList.remove("lime")
    }, [])
}

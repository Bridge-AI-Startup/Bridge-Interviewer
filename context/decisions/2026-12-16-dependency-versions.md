# Stay on React 18 and TypeScript 6 for now

By: Aditya. Replaces: none.

**Why:** React 18 lets old Bridge components port without changes, and the
voice SDK supports it. React Router 8 needs React 19, so we use React Router 7.
typescript-eslint supports TypeScript only below 6.1, so TypeScript is pinned
to 6.0. Everything else is on its latest major.
**Rejected:** moving to React 19 now. Worth doing after the old components are
ported, as its own PR.

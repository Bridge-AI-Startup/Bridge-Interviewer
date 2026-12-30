// The two founders, shown on the landing page's closing screen and on the About page.
// The offers named here are the ones behind the hero's "Used to get offers from" line
// (Stripe is Saaz's, Amazon and Microsoft are Aditya's), so the two must stay in step.
// The school sits on a line of its own (the \n; both places show it with `white-space:pre-line`).
// \u00a0 and \u2011 are a non-breaking space and hyphen, so "DS @ UCSD" and "ex-JPMorgan" never split.
// `linkedin` empty means the name is shown without a link.
export const FOUNDERS = [
    { name: "Saaz Mahadkar", role: "Co-founder & CEO", line: "Incoming at Stripe, ex\u2011JPMorgan.\nDS\u00a0@\u00a0UCSD.", photo: "/landing/founders/saaz.jpg", linkedin: "https://www.linkedin.com/in/saaz-m-52b6791a3/" },
    { name: "Aditya Mittal", role: "Co-founder & CTO", line: "Incoming at Microsoft and Amazon.\nDS\u00a0@\u00a0UCSD.", photo: "/landing/founders/aditya.jpg", linkedin: "https://www.linkedin.com/in/adityamittal1207/" },
]

export const FOUNDERS_LINE = "We built Bridge to practice for our own interviews."

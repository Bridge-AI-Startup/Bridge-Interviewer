# Local development uses the Firebase sign-in emulator

By: Aditya. Replaces: none.

**Why:** either of us can run and test everything without a Firebase account or
shared secrets, and tests never create real users. The real project is only
needed to deploy.
**Rejected:** a shared dev Firebase project, which needs keys passed around, and
a fake sign-in bypass, which could leak into production.

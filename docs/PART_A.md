# Part A — two core feature proposals

## Review scope and limits

The assignment asks the candidate to sign up at https://app.getcoy.com and inspect phone OTP login, adding a crush, email verification, an invite link, and the extra-slots screen without purchasing.

On 27 November 2026, the live URL was opened through a web fetch, which returned only the JavaScript app's loading shell. The available interactive browser tool failed to start due to the local execution sandbox. The user explicitly chose: **finish the build and document any review limits**.

Therefore, this is a proposal based on the assignment's product description and privacy promise, rather than a claim that these features are absent from the live app. No live account was created, no OTP or email was requested, no crush was added, no invite was sent, and no payment was attempted.

| Requested live journey | Status                                                         |
| ---------------------- | -------------------------------------------------------------- |
| Phone OTP login        | Not completed; requires the candidate's phone and OTP          |
| Adding a crush         | Not completed; authenticated access was unavailable            |
| Email verification     | Not completed; requires the candidate's email and verification |
| Invite link            | Not completed; its contents and behavior were not verified     |
| Extra-slots screen     | Not completed; no purchase attempted                           |

Before submitting a first-hand product review, the candidate should complete these journeys and revise these proposals if the functionality already exists.

## 1. Mutual-only conversations with shared-interest starters

**Proposal:** Open a conversation only after both users like each other. Offer optional icebreakers from shared interests, such as “You both like indie music — what is the last gig you loved?” Let either person decline, mute, unmatch, or report.

**Why it is required:** A mutual reveal is an exciting moment, but people may still hesitate to send a first message. A gentle, relevant starter helps turn that moment into a conversation while preserving consent. Without an in-app next step, users may leave immediately or feel pressured to share a personal phone number.

**Privacy edge cases:** Do not open a chat, show read receipts, or send a notification that identifies a one-sided admirer before mutuality. If a connection is removed, revoke sending rights immediately. Notification previews should be discreet by default. Blocking should prevent rediscovery across discovery and the crush journey without notifying the blocked person.

**Success measure:** The share of new mutual matches with a consensual first exchange within 24 hours, monitored alongside blocks and reports. Message volume alone should not be the goal.

**Scope in this assignment:** Proposed only. The prototype includes mutual-match details, not a simulated chat or a nonfunctional message button.

## 2. A privacy and safety center with pause, block, and report

**Proposal:** Put visibility controls and safety actions in one clear place: pause Discover, control notification previews, block or report a profile, remove a connection, and review what is revealed at each step. Explain invite privacy before sharing.

**Why it is required:** Coy's value depends on people trusting that a private crush remains private. Users need control over unwanted attention, accidental disclosure through notifications or invitations, and whether they are currently discoverable. Clear controls help them understand and manage the risk of participating.

**Privacy edge cases:** Blocking must remove a person from feeds and connections in both directions, including on refresh and previously loaded pages. Report receipts should never identify an admirer. Pausing must be enforced on the server. An invite URL must not expose a crush's name, phone number, email, or who added whom. Generic share previews should reveal no relationship information.

**Success measure:** Whether users can correctly explain the reveal policy and successfully complete a pause/block task, plus safety-report resolution time. A low report count alone does not prove safety.

**Scope in this assignment:** Proposed only. The prototype enforces mutual-only disclosure and server-side persistence but does not claim to implement these broader account controls.

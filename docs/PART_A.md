# Part A — live Coy review and feature recommendations

**Reviewed:** 27 November 2026

**Product:** [Coy](https://app.getcoy.com/)

**Scope:** Phone OTP login, adding a crush, email verification, the invite link, and the extra-slots screen.

All five requested journeys were reviewed in the live app. The account owner completed the phone OTP and email verification steps directly. The remaining screens and outcomes were inspected in the authenticated browser.

## 1. What I observed

| Journey            | Actions and observed outcome                                                                                                                                                                                  |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Phone OTP login    | Inspected the phone entry screen, country-code selector, optional invite-code input, and age/terms confirmation. The account owner completed OTP sign-in; the authenticated home screen was then confirmed.   |
| Adding a crush     | Opened the add form, inspected phone and email options, and submitted an explicitly approved synthetic test entry. The saved card appeared and the slot counter changed from 0/3 to 1/3.                      |
| Email verification | Inspected the Profile email section and its explanation of email-based discovery. The account owner completed verification; the email then appeared in Profile with a Remove option replacing Add.            |
| Invite link        | Copied the account's invite link and opened it in a separate signed-out browser session. The login screen expanded the invite-code field automatically and explained that the code applies only to new users. |
| Extra slots        | Inspected the paid packs and referral alternative. Did not start checkout or make a purchase.                                                                                                                 |

### Phone OTP and identity

The login screen explains that a phone number serves both as a sign-in identifier and as a way for crushes to find the user. The default country code in this session was +91. The age declaration and agreement to terms/privacy were presented together before requesting a code.

This makes the privacy meaning of an identifier important: supplying a phone number is also participating in contact-based discovery.

### Adding a crush

The home screen explains the sequence: add a person, Coy sends an anonymous notification, and a match happens if that person adds the user back. A new account had three free slots.

The add form:

- Provides a private label/name for the person.
- Starts with a phone input and offers an email option.
- Allows phone, email, or both while consuming one slot.
- Shows an anonymous-email preview after an email is entered.
- Reassures the sender that their identity will not be disclosed.

After the account owner explicitly approved the exact test submission, **Assignment Test** was added with a synthetic address on the reserved `example.com` domain. The card was saved and one slot was consumed. No random real person's contact was selected.

The displayed notification preview did not identify the sender. Because the destination was synthetic, delivery to an inbox was not tested; the observed result was the successful saved entry and updated slot count. No live mutual match was created as part of this review.

### Email verification

Profile explains that adding an email helps people who only know that email find the user. The account owner completed this flow. The resulting Profile screen displayed the added email and a removal action, rather than the initial Add action.

The published report intentionally excludes the account's actual phone number, email, and personal referral code.

### Invite link

The link uses an account referral route under `/i/<referral-code>`. Opening the copied URL while signed out led to the phone-login screen with the invite code already filled in.

The app states that the referral applies only to a new user. The reward screen further explains that three invited friends must join **and add a crush** to earn one free slot. The progress indicator showed 0 of 3. No invitations were distributed, and no referral conversion or reward was claimed.

### Extra-slots screen

The launch-offer prices displayed during this review were:

| Pack                    | Displayed total |
| ----------------------- | --------------- |
| One extra crush slot    | ₹49             |
| Three extra crush slots | ₹129            |
| Five extra crush slots  | ₹199            |

The three-slot pack was initially selected, with a Pay ₹129 action. The screen states that prices include GST and lists UPI, cards, and wallets through Cashfree. It also presents the referral route for earning a free slot. These are observations of the screen on the review date, not a purchase recommendation.

No payment button was selected and no payment details were entered.

### Existing features considered

Coy already exposes a Chats tab, an alerts toggle, a blocked-list entry, and a help/safety entry in Profile. Therefore, simply recommending chat, blocking, or a general settings page would risk duplicating existing functionality. The two recommendations below build on the specific flows inspected.

## 2. Feature recommendation: a short undo window before notification

**Feature:** After Add crush, provide a clearly visible 30-second undo window. Keep the entry pending and delay the anonymous notification until that window ends.

**Why it is required:** A mistyped phone number, wrong email, or accidental submission can notify an unintended person. Even though the sender is anonymous, the recipient still receives an unsolicited personal notification and the sender consumes a slot. Removing the entry later cannot recall an already delivered notification.

**Evidence from this review:** The form preview helps users understand the outgoing message, but the inspected submission and immediate saved-card state did not expose a pre-dispatch undo window. The approved test was saved directly and the counter advanced to 1/3.

**Expected behavior:**

- Show the pending entry, a countdown, and an Undo action.
- Undo cancels the pending notification and releases the reserved slot.
- Once dispatched, show an accurate sent state rather than implying the notification can be recalled.
- Keep pending entries out of matching until finalized; cancellation must win safely against notification dispatch.
- Keep retries idempotent so a slow connection cannot produce duplicate entries or notifications.

**Why this fits Coy:** It adds control at the exact point where a private intention becomes an external notification, supporting the product's trust promise.

**Success measure:** Successful cancellation before dispatch, fewer wrong-recipient support reports, and fewer immediate deletion attempts after adding a crush.

## 3. Feature recommendation: independent discoverability and notification controls

**Feature:** Let users choose whether they can be found through their verified phone, email, or both, and separate notifications for anonymous additions, mutual matches, and chat messages. Include a temporary pause for incoming anonymous notifications without disabling wanted match/chat alerts.

**Why it is required:** A phone number and email may belong to different social contexts. Someone may want friends to find them through a personal phone while avoiding discovery through a widely shared email address. They may also want to retain useful match or conversation alerts while suppressing lock-screen notifications about anonymous admirers.

**Evidence from this review:** Phone and email both support finding a person. Profile offers one grouped Alerts control covering new additions, matches, and messages. Separate per-identifier discovery preferences and per-event notification controls were not exposed on the inspected screens.

**Expected behavior:**

- Explain the effect of each verified identifier and allow independent discovery preferences.
- Separate anonymous-addition, match, and message notifications.
- Offer discreet previews and a timed pause without removing existing connections.
- Enforce preferences on the server.
- Never reveal a recipient's visibility preferences, verification status, or blocked state to someone adding them; use generic acknowledgements to avoid account enumeration.
- Preserve existing block/report controls rather than replacing them.

**Why this fits Coy:** It makes contact-based matching an explicit, understandable choice and lets people manage privacy without abandoning the product.

**Success measure:** Whether users can correctly explain who can find them, successful preference-setting tasks, and fewer unwanted-notification complaints while preserving opted-in match engagement.

## Review boundaries

This was a product walkthrough, not a security audit. The notification preview and UI states were observed; actual notification delivery, live reciprocal matching, referral conversion, and payment processing were not tested.

The two items above are recommendations, not features implemented in the Part B prototype. One explicitly approved synthetic test crush remains in the live account and occupies one of its three free slots. No live account details, browser profile, cookies, verification codes, or private screenshots are included in the repository.

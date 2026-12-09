# Manual QA checklist (run on the live URL, in a normal and a private window)

## Agent: rahul.shinde (phone width, 390 px)
- [ ] Wrong password shows a generic error; correct login lands on /agent
- [ ] Worklist shows only own cases; count equals the workload number; sorted by risk; filters work
- [ ] Case detail: risk reasons add up to the score; timeline reads clearly
- [ ] Check-in: denying location shows a clear message; success adds a visit and "x of 3 today" updates
- [ ] At the daily cap the buttons disable with the reason; outside 08:00-19:00 IST they disable with the reason
- [ ] Call log, typed note, voice note (shows demo badge if mock), promise (bad amount refused), dispute
- [ ] Collect payment: QR and link appear; pay with Razorpay test UPI; the case flips to Paid live; receipt number shown
- [ ] Airplane mode: log a visit and a note, see "pending"; reconnect, each syncs exactly once
- [ ] Sign out: offline data is gone (DevTools > Application > IndexedDB is empty)
- [ ] Another agent's case URL shows not found; /manager and /executive redirect away

## L2 manager: neha.patil
- [ ] Sees only the Pune branch; real borrower names and phones are visible for their own cases
- [ ] Reassign within the branch works; a full agent is refused with the message; a reason is required
- [ ] Dispute inbox: resolve needs a note; the case leaves "dispute"
- [ ] Escalated cases listed; leaderboard is the branch's three agents (or an honest empty state)

## L1 manager: vikram.joshi
- [ ] Sees only Maharashtra; names, phones and accounts are masked everywhere (list, detail, notes)
- [ ] Learning loop: proposal shows evidence; approve needs a note; scores recompute
- [ ] No access to the audit page

## Executive: anita.kulkarni
- [ ] KPI numbers match a spot check in the SQL editor
- [ ] Sentiment: states and cities; "insufficient data" shown honestly; labelled keyword-based
- [ ] Audit page: Verify shows intact; the tamper demo from the demo script shows broken, rollback restores
- [ ] Demo data badge visible while demo_data is on

## Failure rehearsal (do each once, then restore)
| Scenario | How | Expected |
|---|---|---|
| Gateway down | Local only: put a wrong RAZORPAY_KEY_SECRET in .env.local, restart, Collect payment | Friendly error; the payment row shows failed (gateway_error); the case is unchanged; nothing marked paid |
| Webhook delayed | Pay, then wait before the webhook arrives | "Waiting for payment confirmation" stays; it flips when confirmed |
| SMS down | SMS_PROVIDER=textbee with a wrong key, npm run nudges:run | Nudge shows failed (sms_auth_error) on the case; the cycle does not crash |
| Email refused | Resend sandbox to a non-owner address | Nudge failed (email_rejected); no retry storm |
| Speech down | SPEECH_PROVIDER=sarvam with a wrong key | UI offers "Type instead"; nothing is lost |
| No network | Turn Wi-Fi off on the agent device | Offline banner; queue works; no blank or crashed screens |
| Slow network | DevTools > Slow 3G | Skeletons appear; layout does not jump; actions show pending state |
| Session expiry | Delete cookies and click an action | Sent to /login, no data shown |
| Two screens | Agent and manager open on the same case | Status stays consistent (Realtime) |
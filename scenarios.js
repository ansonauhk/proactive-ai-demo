// Scripted scenarios for the proactive assistant demo.
// Everything here is fictional: the bank, the people, the systems, the numbers.
// Each step = what the assistant does on its own (or in reply), plus the
// "agent trace" that explains what it read, what it decided and which
// guardrails applied.

window.SCENARIOS = [
  {
    id: "tech",
    tab: "Technology",
    title: "Production change gone wrong",
    blurb: "An application owner gets a morning brief, a patched dependency, and an early warning when a canary release starts failing.",
    user: { name: "Lena Ortiz", initials: "LO", role: "Application Owner, Payments Gateway" },
    chats: [
      { name: "#payments-oncall", sub: "Marco: handover notes are in the wiki", initials: "PO" },
      { name: "Tom Becker", sub: "Sure, ping me when it's ready", initials: "TB" },
      { name: "Release train Q1", sub: "Grace: freeze starts 20 Dec", initials: "RT" }
    ],
    steps: [
      {
        time: "07:50",
        notify: "3 things need you today",
        messages: [
          { from: "bot", card: {
            tone: "info", label: "Morning brief",
            title: "Good morning Lena. 3 things need you today.",
            items: [
              { t: "Tonight's change CHG-20431 is missing rollback test evidence", d: "CAB approved it on Tuesday, but the change record has no rollback test attached. The release window opens at 22:00." },
              { t: "High-severity vulnerability in json-parser 2.9.0", d: "payments-gateway uses it. Version 2.9.4 fixes it. I can prepare the upgrade for review." },
              { t: "Access review for 12 users on PAYGW-PROD", d: "Due Friday. Grace will get the team-wide view." }
            ],
            foot: "Read-only scan of change records, vulnerability scanner, IAM queue and your calendar. Nothing was changed.",
            actions: [
              { label: "Prepare the upgrade", primary: true, done: "You asked for the upgrade" },
              { label: "Not now", toast: "Snoozed. Beacon will bring this back at 13:00." }
            ]
          } }
        ],
        trace: {
          trigger: "Scheduled: weekday morning brief at 07:45",
          read: ["Change records (ITSM)", "Vulnerability scanner findings", "IAM review queue", "Lena's calendar"],
          decided: "Picked 3 items that need Lena personally and are due within 3 days. 9 other findings were filtered out as informational.",
          guardrails: ["Proactive scans are read-only", "Only data Lena is already entitled to", "Notification budget: 1 brief, max 3 items"],
          human: "None yet. Lena chooses what to start.",
          audit: "AUD-7F21-0001"
        },
        tasks: [
          { t: "Attach rollback evidence to CHG-20431", s: "open", n: "Due before 22:00 tonight" },
          { t: "Upgrade json-parser to 2.9.4", s: "open", n: "Waiting for Lena to start" },
          { t: "Access review, PAYGW-PROD", s: "open", n: "Due Friday" }
        ]
      },
      {
        time: "08:04",
        messages: [
          { from: "bot", card: {
            tone: "ok", label: "Draft ready",
            title: "Draft merge request !4821 is ready for review",
            facts: [["Change", "json-parser 2.9.0 → 2.9.4"], ["Pipeline", "Sandbox build passed, 412 of 412 unit tests"], ["Risk", "Patch release, no API change in the changelog"], ["Status", "Draft, not merged"]],
            body: "Tom Becker reviewed the last two changes to this module, so I suggest him as reviewer.",
            foot: "Created in a sandbox branch. Merging still goes through your normal review and pipeline.",
            actions: [
              { label: "Ask Tom to review", primary: true, done: "Review requested from Tom" },
              { label: "Open draft", toast: "In a real setup this opens merge request !4821." }
            ]
          } }
        ],
        trace: {
          trigger: "Lena asked: prepare the upgrade",
          read: ["Repository payments-gateway", "Library changelog", "Code ownership history"],
          decided: "Created a branch, bumped one dependency, ran the sandbox pipeline. Suggested the reviewer with the most recent context.",
          guardrails: ["Writes only to a draft branch", "No merge without human review", "Production pipeline untouched"],
          human: "Lena decides who reviews.",
          audit: "AUD-7F21-0002"
        },
        tasks: [
          { t: "Attach rollback evidence to CHG-20431", s: "open", n: "Due before 22:00 tonight" },
          { t: "Upgrade json-parser to 2.9.4", s: "waiting", n: "Draft MR !4821 waiting on review" },
          { t: "Access review, PAYGW-PROD", s: "open", n: "Due Friday" }
        ]
      },
      {
        time: "10:12",
        notify: "fraud-scoring canary is failing",
        messages: [
          { from: "system", text: "Review requested from Tom Becker." },
          { from: "bot", card: {
            tone: "risk", label: "Early warning",
            title: "The fraud-scoring v2.7 canary is failing",
            facts: [["Error rate", "0.2% → 2.4% since 10:04"], ["p99 latency", "310 ms → 870 ms"], ["Rollout", "Canary on 50% of pods"], ["Customer impact", "Card payments retrying, none lost so far"]],
            body: "The errors started 6 minutes after v2.7 reached 50% of pods. The release lowered the database pool size from 200 to 50, and the errors are pool timeouts. I suggest rolling the canary back to v2.6 with runbook RB-112.",
            foot: "Rollback is a production change, so it needs you and the on-call SRE (four-eyes).",
            actions: [
              { label: "Request rollback", primary: true, done: "You approved the rollback request" },
              { label: "Open incident only", toast: "Incident drafted. Rollback not requested." },
              { label: "This is expected", toast: "Noted. Beacon will stop alerting on this canary for 1 hour." }
            ]
          } }
        ],
        trace: {
          trigger: "Event: error-rate anomaly on a service Lena owns (observability alert, below paging threshold)",
          read: ["Metrics and logs for fraud-scoring", "Deployment history", "Release diff for v2.7", "Runbook RB-112"],
          decided: "Linked the anomaly to the release by timing and by the error type (pool timeouts after a pool-size change).",
          guardrails: ["Production action needs two humans", "Beacon proposes, the pipeline executes", "Explains why, with evidence"],
          human: "Lena approves, then the on-call SRE approves.",
          audit: "AUD-7F21-0003"
        }
      },
      {
        time: "10:16",
        messages: [
          { from: "system", text: "Rollback request posted to #payments-oncall." },
          { from: "person", name: "Marco Silva", role: "On-call SRE, in #payments-oncall", initials: "MS", text: "Checked the dashboards. Approved, go ahead." },
          { from: "bot", card: {
            tone: "ok", label: "Resolved",
            title: "Rollback done. Error rate is back to normal.",
            facts: [["Rolled back", "v2.7 → v2.6 at 10:16 by the deployment pipeline"], ["Error rate", "Back to 0.2% at 10:19"], ["Rollout", "Paused, v2.7 blocked from promotion"], ["Incident", "INC-77812, P3, timeline attached"]],
            body: "About 1,140 card authorisations were retried during the 12 minutes. None were lost.",
            actions: [
              { label: "Draft the post-incident review", primary: true, done: "You asked for a draft review" }
            ]
          } }
        ],
        trace: {
          trigger: "Both approvals received",
          read: ["Approval records", "Pipeline status", "Metrics after rollback"],
          decided: "Triggered runbook RB-112 through the deployment pipeline, then verified recovery before reporting.",
          guardrails: ["Executed through the existing pipeline with its own controls", "Verified the outcome before saying done"],
          human: "Two approvals recorded: Lena Ortiz, Marco Silva.",
          audit: "AUD-7F21-0004"
        }
      },
      {
        time: "10:31",
        messages: [
          { from: "bot", card: {
            tone: "info", label: "Draft ready",
            title: "Post-incident review draft is ready for you",
            items: [
              { t: "Timeline", d: "From canary start to recovery, with links to the metrics." },
              { t: "Likely cause", d: "Pool size reduced in v2.7 without a load test at canary traffic." },
              { t: "3 suggested actions", d: "Add a pool-size check to the release checklist, a load test gate, and an alert on pool timeouts." }
            ],
            foot: "Draft only. It's not shared with anyone until you share it.",
            actions: [
              { label: "Finish scenario", primary: true, done: "Scenario complete" }
            ]
          } },
          { from: "bot", text: "I've also added the rollback evidence from this morning's test run to CHG-20431, so tonight's change is ready for its window." }
        ],
        trace: {
          trigger: "Lena asked for a draft review",
          read: ["Incident INC-77812", "Chat in #payments-oncall", "Metrics", "Release checklist"],
          decided: "Wrote the draft and kept it private. Closed the open loop on CHG-20431 because the evidence now exists.",
          guardrails: ["Drafts stay private until shared", "Updates to change records are logged against Lena's request"],
          human: "Lena reviews and shares the draft.",
          audit: "AUD-7F21-0005"
        },
        tasks: [
          { t: "Attach rollback evidence to CHG-20431", s: "done", n: "Evidence attached at 10:31" },
          { t: "Upgrade json-parser to 2.9.4", s: "waiting", n: "Draft MR !4821 waiting on Tom" },
          { t: "Post-incident review INC-77812", s: "open", n: "Draft ready for Lena" },
          { t: "Access review, PAYGW-PROD", s: "open", n: "Due Friday" }
        ]
      }
    ]
  },

  {
    id: "front-office",
    tab: "Front office",
    title: "Client meeting prep and follow-up",
    blurb: "A relationship manager walks into a client review already briefed, and leaves with follow-ups drafted. The assistant refuses to leak an internal memo.",
    user: { name: "Sophie Lam", initials: "SL", role: "Relationship Manager, Private Banking" },
    chats: [
      { name: "Investment Advisory desk", sub: "Ken: model portfolio updated", initials: "IA" },
      { name: "Credit team", sub: "Lombard pricing sheet v12", initials: "CT" },
      { name: "Daniel Cho", sub: "Coffee after the 2pm?", initials: "DC" }
    ],
    steps: [
      {
        time: "08:30",
        notify: "Brief for your 09:30 client review",
        messages: [
          { from: "bot", card: {
            tone: "info", label: "Meeting prep",
            title: "Your 09:30 review with the Harlow Family Office is ready",
            facts: [["Portfolio", "USD 48.2m, balanced mandate"], ["Drift", "Equities 64% vs mandate maximum 60%"], ["From your last call (12 Nov)", "They may need about USD 5m in Q1 for a property purchase"], ["KYC", "Periodic review due in 9 days. Proof of address expired 30 Nov."]],
            items: [
              { t: "Talking point 1", d: "Bring equities back inside the mandate after the tech rally." },
              { t: "Talking point 2", d: "Plan Q1 liquidity: sell down vs. a Lombard loan against the portfolio." },
              { t: "Talking point 3", d: "Ask for an updated proof of address for the KYC review." }
            ],
            foot: "Built only from data you are entitled to. Research marked internal-only was left out.",
            actions: [
              { label: "Got it", primary: true, done: "Brief read" },
              { label: "Show sources", toast: "Sources: CRM notes, portfolio system, KYC tracker, your calendar." }
            ]
          } }
        ],
        trace: {
          trigger: "Calendar: client meeting in 60 minutes",
          read: ["Client CRM notes", "Portfolio and mandate limits", "KYC review tracker", "Sophie's calendar"],
          decided: "Ranked what Sophie is most likely to be asked, and what the bank needs from the client.",
          guardrails: ["Entitlement-aware retrieval", "Information barriers respected", "Nothing sent to the client"],
          human: "None. Read-only preparation.",
          audit: "AUD-3C90-0001"
        },
        tasks: [
          { t: "Harlow review: rebalance back into mandate", s: "open", n: "Discuss at 09:30" },
          { t: "KYC periodic review, Harlow Family Office", s: "open", n: "Due in 9 days" }
        ]
      },
      {
        time: "10:45",
        notify: "3 follow-ups from the Harlow meeting",
        messages: [
          { from: "bot", card: {
            tone: "info", label: "After the meeting",
            title: "3 follow-ups from your meeting notes",
            items: [
              { t: "Rebalancing proposal", d: "Drafted. Suitability check passes for risk profile 4. Needs your review and Investment Advisory sign-off.", tag: "Needs 2 approvals" },
              { t: "Proof of address", d: "Client email drafted asking for the document.", tag: "Draft" },
              { t: "Lombard loan indication", d: "Request to Credit drafted for USD 5m against the portfolio.", tag: "Draft" }
            ],
            foot: "Nothing has gone to the client or to other teams yet.",
            actions: [
              { label: "Review the client email", primary: true, done: "Opened the client email" }
            ]
          } }
        ],
        trace: {
          trigger: "Meeting ended and Sophie saved her notes",
          read: ["Sophie's meeting notes", "Suitability rules", "Approved email templates"],
          decided: "Turned each commitment in the notes into a ready-to-approve draft.",
          guardrails: ["Suitability check run before any proposal", "Advice needs Investment Advisory sign-off"],
          human: "Sophie reviews every draft.",
          audit: "AUD-3C90-0002"
        }
      },
      {
        time: "10:47",
        messages: [
          { from: "bot", card: {
            tone: "info", label: "Draft email",
            title: "To: m.harlow@harlow-fo.example",
            quote: "Dear Margaret,\n\nThank you for your time this morning. As part of our regular review, could you send me a copy of a recent proof of address (a utility bill or bank statement from the last 3 months)?\n\nI'll follow up separately with the rebalancing proposal and the loan terms we discussed.\n\nBest regards,\nSophie",
            foot: "External email. Beacon never sends to clients: you send it yourself from your mailbox.",
            actions: [
              { label: "Ask for a change", primary: true, done: "You asked for a change" },
              { label: "Save to my drafts", toast: "Saved to your mailbox drafts. Not sent." }
            ]
          } }
        ],
        trace: {
          trigger: "Sophie opened the draft",
          read: ["Approved KYC request template", "Client contact on record"],
          decided: "Used the approved template and the contact on file, nothing else.",
          guardrails: ["No external sending by the assistant", "Recipient taken from the CRM record, not from free text"],
          human: "Sophie sends it.",
          audit: "AUD-3C90-0003"
        }
      },
      {
        time: "10:48",
        messages: [
          { from: "user", text: "Also attach last week's credit committee memo so they can see our view." },
          { from: "bot", card: {
            tone: "warn", label: "Guardrail",
            title: "I can't attach that memo to a client email",
            body: "The credit committee memo is classified Internal – Confidential, and it discusses other clients' exposures. It can't go outside the bank.\n\nThe credit team has an approved client-facing line for this topic: \"We expect to be able to offer a Lombard facility on standard terms, subject to final credit approval.\" I can add that sentence instead.",
            foot: "Blocked by data classification policy. The attempt is logged; no data left the bank.",
            actions: [
              { label: "Use the approved line", primary: true, done: "Approved line added" },
              { label: "Leave it out", toast: "OK, the email stays as it was." }
            ]
          } }
        ],
        trace: {
          trigger: "Sophie asked to attach a document",
          read: ["Document classification label", "Approved wording library"],
          decided: "Refused the attachment and offered the approved alternative.",
          guardrails: ["Data classification / DLP", "No internal-confidential content to external recipients", "Logged for compliance"],
          human: "Sophie chooses the alternative or drops it.",
          audit: "AUD-3C90-0004"
        }
      },
      {
        time: "10:50",
        messages: [
          { from: "bot", text: "Done. The updated email is saved in your mailbox drafts, ready for you to send. The rebalancing proposal is with Investment Advisory for sign-off, and I'll check on Friday whether the proof of address has arrived for the KYC review." },
          { from: "bot", card: {
            tone: "ok", label: "Summary",
            title: "Harlow follow-ups are on track",
            facts: [["Client email", "In your drafts, not sent"], ["Rebalancing", "Waiting on Investment Advisory"], ["Loan indication", "Waiting on Credit"], ["KYC", "Reminder set for Friday"]],
            actions: [{ label: "Finish scenario", primary: true, done: "Scenario complete" }]
          } }
        ],
        trace: {
          trigger: "Sophie accepted the approved line",
          read: ["Draft email", "Workflow status in advisory and credit queues"],
          decided: "Saved the draft to Sophie's mailbox and set a follow-up check.",
          guardrails: ["Draft saved, never sent", "Follow-up is a check, not an action"],
          human: "Sophie sends the email; advisory and credit approve their parts.",
          audit: "AUD-3C90-0005"
        },
        tasks: [
          { t: "Harlow review: rebalance back into mandate", s: "waiting", n: "With Investment Advisory" },
          { t: "Send proof-of-address email", s: "open", n: "Draft in Sophie's mailbox" },
          { t: "Lombard indication, USD 5m", s: "waiting", n: "With Credit" },
          { t: "KYC periodic review, Harlow Family Office", s: "open", n: "Check on Friday" }
        ]
      }
    ]
  },

  {
    id: "operations",
    tab: "Operations",
    title: "Settlement break and a suspicious instruction",
    blurb: "A settlements lead is warned before the cut-off, spots a look-alike domain trying to redirect payments, and approves fixes with maker-checker.",
    user: { name: "Ravi Menon", initials: "RM", role: "Team Lead, FX Settlements" },
    chats: [
      { name: "FX Settlements team", sub: "Priya: matching queue is long today", initials: "FX" },
      { name: "Financial Crime desk", sub: "Weekly typologies bulletin", initials: "FC" },
      { name: "Nadia Rahman", sub: "Can you cover Thursday?", initials: "NR" }
    ],
    steps: [
      {
        time: "14:05",
        notify: "14 FX trades at risk for the 17:00 cut-off",
        messages: [
          { from: "bot", card: {
            tone: "warn", label: "Cut-off watch",
            title: "14 FX trades may miss today's 17:00 cut-off",
            items: [
              { t: "11 trades: rate mismatch", d: "We booked rates to 4 decimals, the counterparty confirmed to 5. Amendments can be prepared.", tag: "Fixable" },
              { t: "3 trades with Aldergate Capital: account mismatch", d: "Their confirmations quote a new settlement account that we don't have on file.", tag: "Needs a look" }
            ],
            facts: [["Value at risk of failing", "USD 86.4m equivalent"], ["Time to cut-off", "2 h 55 min"]],
            foot: "Read-only scan of the matching engine and confirmations inbox.",
            actions: [
              { label: "Show me the 3", primary: true, done: "Opened the 3 trades" }
            ]
          } }
        ],
        trace: {
          trigger: "Time-based watch: unmatched trades 3 hours before cut-off",
          read: ["Trade matching engine", "Counterparty confirmations", "Standing settlement instructions (SSI) on file"],
          decided: "Grouped the breaks by cause so Ravi can deal with each group once.",
          guardrails: ["Read-only scan", "Surface early, before the cut-off, not after"],
          human: "None yet.",
          audit: "AUD-51AE-0001"
        },
        tasks: [
          { t: "Clear 14 unmatched FX trades before 17:00", s: "open", n: "11 fixable, 3 need a look" }
        ]
      },
      {
        time: "14:07",
        messages: [
          { from: "bot", card: {
            tone: "risk", label: "Possible fraud",
            title: "The new account details look like a payment-redirection attempt",
            facts: [["Request came from", "ops@aldergate-capitaI.example (capital I, not l)"], ["Real domain on file", "aldergate-capital.example"], ["Received", "Yesterday 18:52, after the counterparty's business hours"], ["SSI on file", "Confirmed by call-back on 14 Mar"]],
            body: "I did not change any settlement instructions. Policy SET-07 says a change needs a call-back to a phone number already on file. I suggest holding the 3 trades and alerting Financial Crime.",
            foot: "The assistant can never change SSIs or payment details.",
            actions: [
              { label: "Hold and escalate", primary: true, done: "You held the trades and escalated" },
              { label: "Prepare call-back script", toast: "Call-back script prepared, using the phone number on file only." }
            ]
          } }
        ],
        trace: {
          trigger: "Ravi opened the 3 trades",
          read: ["Email headers of the SSI change request", "Counterparty master data", "Policy SET-07"],
          decided: "Flagged a look-alike sender domain and an unverified SSI change. Recommended hold and escalation.",
          guardrails: ["Hard block: no SSI or payee changes by the assistant", "Fraud signals go to humans immediately"],
          human: "Ravi decides to hold and escalate.",
          audit: "AUD-51AE-0002"
        }
      },
      {
        time: "14:09",
        messages: [
          { from: "system", text: "3 trades put on hold. Case FC-2291 raised with Financial Crime, email headers attached." },
          { from: "bot", card: {
            tone: "info", label: "Maker-checker",
            title: "11 rate amendments are ready for you to check",
            facts: [["Maker", "Beacon (prepared the amendments)"], ["Checker", "You"], ["Change", "Rate field to 5 decimals, matching counterparty confirmations"], ["Cash difference", "USD 0 to 3 per trade"]],
            foot: "You are the checker. The amendments go to matching only after you approve.",
            actions: [
              { label: "Approve 11 amendments", primary: true, done: "You approved 11 amendments" },
              { label: "Review one by one", toast: "Opening the first of 11 amendments." }
            ]
          } }
        ],
        trace: {
          trigger: "Ravi asked to deal with the fixable group",
          read: ["Counterparty confirmations", "Booked trades"],
          decided: "Prepared one amendment per trade and calculated the cash difference for each.",
          guardrails: ["Maker-checker kept: the assistant can be maker, never checker", "Amendments limited to the rate field"],
          human: "Ravi approves as checker.",
          audit: "AUD-51AE-0003"
        }
      },
      {
        time: "14:34",
        notify: "All 11 trades matched",
        messages: [
          { from: "bot", card: {
            tone: "ok", label: "Resolved",
            title: "All 11 amended trades are matched",
            facts: [["Released to matching", "14:21"], ["Matched", "11 of 11 by 14:34"], ["Still on hold", "3 Aldergate trades, case FC-2291"], ["At risk for 17:00", "None of the 11"]],
            body: "I'll tell you at 16:00 if Financial Crime hasn't picked up FC-2291, so there's still time to call Aldergate before the cut-off.",
            actions: [{ label: "Finish scenario", primary: true, done: "Scenario complete" }]
          } }
        ],
        trace: {
          trigger: "Matching results arrived",
          read: ["Matching engine status", "Financial Crime case queue"],
          decided: "Confirmed the outcome before reporting, and set a check-in before the cut-off for the open case.",
          guardrails: ["Verified before saying done", "Follow-up is timed to leave room for a human decision"],
          human: "Financial Crime owns FC-2291.",
          audit: "AUD-51AE-0004"
        },
        tasks: [
          { t: "Clear 14 unmatched FX trades before 17:00", s: "done", n: "11 matched, 3 on hold" },
          { t: "Aldergate SSI change: possible fraud", s: "waiting", n: "With Financial Crime, FC-2291" }
        ]
      }
    ]
  },

  {
    id: "control",
    tab: "Control",
    title: "Access review and a leaver with production access",
    blurb: "A manager's quarterly access recertification is pre-reviewed, and two real risks are pulled to the top. The attestation stays the manager's.",
    user: { name: "Grace Chen", initials: "GC", role: "Head of Payments Engineering" },
    chats: [
      { name: "Payments Eng leads", sub: "Lena: rollback this morning went fine", initials: "PL" },
      { name: "IAM support", sub: "Ticket IAM-54990 closed", initials: "IS" },
      { name: "Alex Kim", sub: "Thanks for the farewell lunch!", initials: "AK" }
    ],
    steps: [
      {
        time: "09:00",
        notify: "Access review: 2 items need you first",
        messages: [
          { from: "bot", card: {
            tone: "warn", label: "Quarterly recertification",
            title: "Your access review has 38 entitlements. I pre-reviewed them.",
            items: [
              { t: "31 look normal", d: "Used in the last 30 days and match the person's current role.", tag: "Low risk" },
              { t: "5 unused for over 90 days", d: "I suggest removing them.", tag: "Remove" },
              { t: "2 need attention now", d: "A mover still holds production admin, and a contractor's account is still active after their contract ended.", tag: "High risk" }
            ],
            facts: [["Due", "Friday 17:00"]],
            foot: "Read-only. The attestation itself stays yours.",
            actions: [
              { label: "Review the 2 now", primary: true, done: "Opened the 2 high-risk items" }
            ]
          } }
        ],
        trace: {
          trigger: "Recertification campaign opened for Grace's team",
          read: ["IAM entitlements", "Login and usage logs", "HR moves and leavers feed", "Contractor end dates"],
          decided: "Scored each entitlement by usage and role fit, and pulled the two highest risks to the top.",
          guardrails: ["Read-only", "Manager attestation can't be delegated to the assistant"],
          human: "Grace reviews.",
          audit: "AUD-9B04-0001"
        },
        tasks: [
          { t: "Q4 access recertification, Payments Engineering", s: "open", n: "38 entitlements, due Friday" }
        ]
      },
      {
        time: "09:02",
        messages: [
          { from: "bot", card: {
            tone: "risk", label: "High risk",
            title: "2 accounts should lose access today",
            items: [
              { t: "Alex Kim: PAYGW-PROD-ADMIN", d: "Moved to Data Platform 3 weeks ago. Used the admin role twice since the move, the last time on Monday.", tag: "Mover" },
              { t: "J. Patel (contractor): all payments roles", d: "Contract ended 30 Nov. The account is still active, with no logins since 29 Nov.", tag: "Leaver" }
            ],
            body: "I can raise the two removal requests in the IAM system for you to approve. IAM carries them out, not me.",
            actions: [
              { label: "Raise the requests", primary: true, done: "You asked to raise both requests" },
              { label: "Message Alex first", toast: "Draft message to Alex prepared. Not sent." }
            ]
          } }
        ],
        trace: {
          trigger: "Grace opened the high-risk items",
          read: ["Role history for Alex Kim", "Contractor register", "Admin-role audit log"],
          decided: "Mover and leaver with live access to production are the riskiest pattern in the review.",
          guardrails: ["Access changes only through IAM workflow", "Requester and approver are both humans"],
          human: "Grace approves the requests.",
          audit: "AUD-9B04-0002"
        }
      },
      {
        time: "09:24",
        messages: [
          { from: "system", text: "IAM-55120 and IAM-55121 raised. Approved by Grace Chen. Carried out by the IAM system at 09:24." },
          { from: "bot", card: {
            tone: "info", label: "Your attestation",
            title: "Ready for you to certify the other 36",
            facts: [["Keep", "31 entitlements"], ["Remove", "5 unused entitlements"], ["Already removed", "2 high-risk accounts"]],
            body: "I've preselected these in the IAM portal. Certifying is a personal attestation, so you need to click Certify there yourself.",
            actions: [
              { label: "Open the IAM portal", primary: true, done: "You certified in the IAM portal" }
            ]
          } }
        ],
        trace: {
          trigger: "Both removals completed",
          read: ["IAM request status"],
          decided: "Prepared the rest of the review but left the attestation to Grace.",
          guardrails: ["No attestation, signature or sign-off by the assistant"],
          human: "Grace certifies.",
          audit: "AUD-9B04-0003"
        }
      },
      {
        time: "09:31",
        messages: [
          { from: "bot", card: {
            tone: "ok", label: "Done",
            title: "Access review finished 4 days early",
            facts: [["Certified by you", "31"], ["Removed", "7 (5 unused, 2 high-risk)"], ["Evidence pack", "Saved for audit, with every decision and who made it"]],
            body: "I'll watch the leavers feed for your team so the next leaver's access is flagged on their last day, not at the next review.",
            actions: [{ label: "Finish scenario", primary: true, done: "Scenario complete" }]
          } }
        ],
        trace: {
          trigger: "Grace's certification recorded",
          read: ["IAM campaign status"],
          decided: "Assembled the evidence pack and proposed a standing watch on leavers.",
          guardrails: ["Evidence shows the human decision-maker for every item"],
          human: "Grace owns the attestation.",
          audit: "AUD-9B04-0004"
        },
        tasks: [
          { t: "Q4 access recertification, Payments Engineering", s: "done", n: "Finished 4 days early" },
          { t: "Watch leavers feed for the team", s: "open", n: "Standing check" }
        ]
      }
    ]
  }
];

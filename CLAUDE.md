# Rules for Claude Code in Tarek-Agency

Germany-based one-person AI agency (landing pages + digital marketing). Delivery is done by AI agents, not freelancers. Read `docs/01-architecture.md` before changing anything.

## People
- Tarek = owner. Approves anything client-facing, any money, any tax/legal matter.
- Ahmad = developer. Approves technical changes. Talk to him in Egyptian Arabic; English technical terms are fine.

## Never
- Send anything to a client, publish to production, launch ads or move money without a row in `approvals` approved by a human.
- Send cold email or automate LinkedIn messaging (UWG §7). Record third-party calls (§201 StGB).
- Invent facts, numbers, testimonials, prices or ad performance. Missing info → `NEEDS_INFORMATION`.
- Put tax/legal logic in code. Route it to Tarek as a task.
- Commit secrets, `.env*`, `workspaces/`, or the `Prosper Ai/` course folder.

## Always
- Client-facing text in German (Sie-Form). Internal text in Egyptian Arabic.
- Keep personal data in the EU server; store email summaries, not full bodies.
- Log every agent run (`agent_runs`: model, tokens, cost).
- Test a new or changed skill against `fixtures/briefs/` before using it on a client.

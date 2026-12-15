# Skills

كل Skill = فولدر فيه `SKILL.md` (frontmatter فيه `name` و `description`) + أي ملفات مساعدة (templates، examples، scripts).
الـ Agents بتحمّلها عن طريق Claude Agent SDK من `agents/<name>/.claude/skills/` (سكريبت `scripts/sync-skills` بينسخ من هنا حسب `agents/<name>/skills.json`).

## الـ Slots

| Skill | مصدرها | Agent | الحالة |
|---|---|---|---|
| `agency-premium-web` | 🔌 أحمد (متخصص للوكالة) | Web Builder | ✅ وصل 15.12 |
| `agency-pro-video` | 🔌 أحمد (متخصص للوكالة) | Marketing + Web Builder | ✅ وصل 15.12 |
| `web-landing-copy` | 🔌 أحمد (لو موجودة) | Web Builder | ⏳ |
| `ads-google-search` | 🔌 أحمد | Marketing | ⏳ مستنيين |
| `ads-meta` | 🔌 أحمد | Marketing | ⏳ مستنيين |
| `ads-creative` | 🔌 أحمد | Marketing | ⏳ مستنيين |
| `web-legal-de` | ✍️ احنا | Web Builder + QA | 📝 19.12 |
| `web-seo-local-de` | ✍️ احنا | Web Builder | 📝 19.12 |
| `qa-website-checklist-de` | ✍️ احنا | QA & Delivery | 📝 21.12 |
| `delivery-readiness-gate` | ✍️ احنا | QA & Delivery | 📝 21.12 |
| `ads-compliance-de` | ✍️ احنا | Marketing | 📝 27.12 |
| `inbox-triage-de` / `reply-drafts-de` | ✍️ احنا | Inbox | 📝 24.12 |
| `lead-audit-de` / `angebot-de` | ✍️ احنا | Sales | 📝 28.12 |

## لما تسلّم Skill
1. حطها في `skills/<name>/` باسم بـ prefix (`web-*` أو `ads-*`).
2. خلي الـ `description` تقول **إمتى** تتستخدم.
3. الأسعار والأرقام الثابتة في ملف بيانات جوه الـ Skill، مش في الكلام.
4. هنجربها على `fixtures/briefs/zahnarzt-demo.json` ونقارن قبل/بعد (screenshots + Lighthouse).

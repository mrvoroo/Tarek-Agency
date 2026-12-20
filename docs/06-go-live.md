# 06 — النظام لايف على السيرفر (من الريبو)

> **دلوقتي (مرحلة البناء والتيست):** مفيش سيرفر. لينك Vercel ولينك GitHub Pages بيفتحوا السيستم نفسه (الكونسول + المكتب) في وضع التجربة، من غير Keys ومن غير ما حاجة تتبعت لحد. بيتبني من `apps/console` مع كل merge على `main` (`apps/agency-site/vercel.json` و`.github/workflows/pages.yml`). موقع الوكالة لسه في `apps/agency-site`؛ امسح `apps/agency-site/vercel.json` عشان يرجع يظهر على Vercel.
>
> الجزء اللي تحت ده لمرحلة الـ Production، لما طارق يقرر.

> 20.12.2026 · السيرفر بيشغّل الريبو نفسه: أي merge على `main` بيتنشر لوحده في حوالي 2–5 دقايق.

## الصورة

```
GitHub main ──(السيرفر بيسحب كل 2 دقيقة)──► Hetzner (ألمانيا)
                                             ├─ Caddy (HTTPS تلقائي)
                                             │   ├─ app.<domain>      الكونسول + المكتب (بدخول)
                                             │   ├─ api.<domain>      Telegram / Jarvis / الفورمز
                                             │   └─ preview.<domain>  معاينات المواقع (بعد موافقة)
                                             ├─ agency-core (الإيجنتس + المدير + الـ API)
                                             └─ Postgres (الـ Brain) + backup كل يوم 03:30
```

- **مفيش حاجة على GitHub تقدر تدخل السيرفر.** السيرفر هو اللي بيسحب (`infra/deploy.sh` بـ systemd timer). مفيش SSH key ولا secret في GitHub.
- **الـ Keys على السيرفر بس** في `/opt/agency/.env` (صلاحية 600). مش في الريبو ولا في الشات.
- **لو commit بايظ:** السيرفر بيبني، يعمل health check، ولو فشل يرجع لآخر نسخة شغالة لوحده ويتجاهل الـ commit ده لحد ما ييجي commit أحدث.
- **CI** (`.github/workflows/ci.yml`): كل PR بيتعمله tests + typecheck + build الكونسول + build صورة Docker. ما نعملش merge غير لما يبقى أخضر.

## خطوات طارق (مرة واحدة)

1. **السيرفر:** [Hetzner Cloud](https://console.hetzner.cloud) ← مشروع جديد ← Add Server: Nürnberg أو Falkenstein، Ubuntu 24.04، **CX33**، وحط الـ SSH key بتاع اللاب (أحمد يديهولك: `~/.ssh/id_ed25519.pub`). خد الـ IP.
2. **الدومين:** عند مزود الدومين اعمل 3 A records للـ IP: `app`، `api`، `preview`.
3. **التشغيل:** من اللاب (أحمد ممكن يعملها):
   ```bash
   ssh root@SERVER_IP
   curl -fsSL https://raw.githubusercontent.com/mrvoroo/tarek-agency/main/infra/bootstrap-hetzner.sh | DOMAIN=الدومين.de OWNER_EMAIL=إيميلك bash
   ```
   في الآخر بيطبع باسورد الكونسول **مرة واحدة**. احفظه.
4. **الـ Keys:** على السيرفر `nano /opt/agency/.env` وحط: `ANTHROPIC_API_KEY`، `TELEGRAM_BOT_TOKEN`، `TELEGRAM_OWNER_CHAT_ID`، `TELEGRAM_DEV_CHAT_ID`، `ELEVENLABS_API_KEY`، `ELEVENLABS_VOICE_ID`. وبعدين:
   ```bash
   cd /opt/agency && docker compose up -d && bash infra/set-telegram-webhook.sh
   ```
   أي Key ناقص = الجزء ده يفضل mock، والباقي شغال.
5. افتح `https://app.<domain>` وادخل.

## أوامر مفيدة على السيرفر

| عايز | الأمر |
|---|---|
| آخر عمليات النشر | `journalctl -u agency-deploy -n 50` |
| انشر دلوقتي | `sudo bash /opt/agency/infra/deploy.sh --force` |
| وقّف النشر التلقائي | `systemctl disable --now agency-deploy.timer` |
| لوجز السيستم | `cd /opt/agency && docker compose logs -f core` |
| الـ backups | `ls /var/backups/agency` |

## اللي لسه قبل أول عميل حقيقي

- **عزل الإيجنت اللي بيبني المواقع في container لوحده** (من الأوديت): دلوقتي بيشتغل جوه `core` اللي فيه كل الـ Keys. ممنوع من الكتابة برّه الـ workspace والـ shell محدود، بس العزل الكامل لازم قبل ما نحط داتا عميل.
- الـ migrations بتمشي لقدّام بس. الـ rollback بيرجّع الكود، مش الـ DB. أي migration بتمسح أو بتغيّر عمود لازم أحمد يراجعها قبل الـ merge.
- الورق القانوني (Impressum، Datenschutz، AGB): عند طارق.

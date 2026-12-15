import { useState } from "react";
import { useStore, login } from "../data/store";
import { liveLogin } from "../data/api";
import { ROLE_INFO } from "../lib/perm";
import { Icon, LangSwitch, UserAvatar } from "../components/ui";
import { tx } from "../i18n";

export default function Login({ live }: { live: boolean }) {
  const users = useStore((s) => s.users.filter((u) => u.active));
  const [email, setEmail] = useState(""); const [pw, setPw] = useState(""); const [err, setErr] = useState(""); const [busy, setBusy] = useState(false);
  return (
    <div className="relative grid min-h-full place-items-center overflow-hidden p-4">
      <img src="./office/hq-1k.webp" alt="" className="absolute inset-0 h-full w-full object-cover opacity-25 blur-[2px]" />
      <div className="absolute inset-0 bg-gradient-to-b from-bg/40 via-bg/80 to-bg" />
      <div className="glass relative w-full max-w-md rounded-3xl p-7 fade-in">
        <div className="flex items-center gap-3">
          <span className="grid size-11 place-items-center rounded-2xl bg-gradient-to-br from-accent to-sky-500 text-[#04202a] shadow-[0_0_30px_-4px_#22d3ee]"><Icon name="Orbit" size={22} /></span>
          <div className="flex-1"><h1 className="text-xl font-bold">{tx("غرفة التحكم")}</h1><p className="text-xs text-muted ltr">Tarek Agency OS</p></div>
          <LangSwitch />
        </div>
        {live ? (
          <form className="mt-6 space-y-3" onSubmit={async (e) => { e.preventDefault(); setBusy(true); setErr(""); try { await liveLogin(email, pw); } catch (x) { setErr(x instanceof Error ? x.message : tx("مش قادر أدخل")); } setBusy(false); }}>
            <label className="block"><span className="label">{tx("الإيميل")}</span><input dir="ltr" className="input mt-1.5" type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} /></label>
            <label className="block"><span className="label">{tx("الباسورد")}</span><input dir="ltr" className="input mt-1.5" type="password" autoComplete="current-password" value={pw} onChange={(e) => setPw(e.target.value)} /></label>
            {err && <p className="text-sm text-bad">{err}</p>}
            <button className="btn btn-primary w-full" disabled={busy || !email || !pw}>{tx("دخول")}</button>
          </form>
        ) : (
          <>
            <p className="mt-5 text-sm leading-relaxed text-soft">{tx("ده")}{" "}<b className="text-warn">{tx("وضع التجربة")}</b>{tx(". اختار مين هتدخل بيه عشان تشوف كل صلاحية بتشوف إيه. مفيش حاجة بتتبعت لحد.")}</p>
            <ul className="mt-4 space-y-2">
              {users.map((u) => (
                <li key={u.id}><button onClick={() => login(u.id)} className="card-flat flex w-full items-center gap-3 p-3 text-start transition hover:border-accent/50 hover:bg-accent/5">
                  <UserAvatar name={u.name} color={u.color} size={38} />
                  <span className="flex-1"><span className="block font-semibold">{u.name}</span><span className="block text-xs text-muted">{ROLE_INFO[u.role].desc}</span></span>
                  <span className="chip shrink-0" style={{ color: ROLE_INFO[u.role].color, background: ROLE_INFO[u.role].color + "15" }}>{ROLE_INFO[u.role].name}</span>
                </button></li>
              ))}
            </ul>
          </>
        )}
      </div>
    </div>
  );
}

#!/usr/bin/env node
// Dars misollarining analoglarini (masala turi bilan) bazaga yuklaydi: supabase/seed/topics/<fayl>_analog.json -> topic_example_analogs.
//   node agentlar/analog_yukla.mjs            quruq sinov: nima yozilishini ko'rsatadi, bazaga tegmaydi
//   node agentlar/analog_yukla.mjs --yoz      yozadi (faqat ustoz aytganda; avval 20261203000000_oquvchi_xato.sql ishga tushgan bo'lishi kerak)
// Bor analog ustidan yozilmaydi (faqat `tur` bo'sh bo'lsa to'ldiriladi), --almashtir bilan ustidan yozadi.
import fs from "node:fs";
import { createClient } from "@supabase/supabase-js";
const MAVZU = { izozarrachalar: "Izozarrachalar", molekulyar_massa: "Molekulyar massa", proporsiya: "Proporsiya", reaksiya_turlari: "Reaksiya turlari" };
const yoz = process.argv.includes("--yoz"), almashtir = process.argv.includes("--almashtir");
const env = Object.fromEntries(fs.readFileSync(".env", "utf8").split("\n").filter((l) => l.includes("=")).map((l) => [l.slice(0, l.indexOf("=")).trim(), l.slice(l.indexOf("=") + 1).trim().replace(/^"|"$/g, "")]));
const db = createClient(env.VITE_SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } });
const must = ({ data, error }) => { if (error) throw new Error(error.message); return data || []; };
const topics = must(await db.from("topics").select("id,name")), ex = must(await db.from("topic_examples").select("id,topic_id,example_number")), bor = must(await db.from("topic_example_analogs").select("*"));
const turBor = bor.length ? "tur" in bor[0] : null;
console.log(`tur ustuni: ${turBor === null ? "noma'lum (jadval bo'sh)" : turBor ? "bor" : "YO'Q (avval SQL ishga tushirilsin)"}`);
for (const [fayl, nom] of Object.entries(MAVZU)) {
  const rows = JSON.parse(fs.readFileSync(`supabase/seed/topics/${fayl}_analog.json`, "utf8")), t = topics.find((x) => x.name === nom);
  if (!t) { console.log(`${nom}: mavzu bazada topilmadi`); continue; }
  const mis = ex.filter((e) => e.topic_id === t.id), yangi = [], tur = [], misolsiz = [], qoldi = [];
  for (const r of rows) {
    const e = mis.find((x) => x.example_number === r.example_number);
    if (!e) { misolsiz.push(r.example_number); continue; }
    const b = bor.find((x) => x.example_id === e.id), qator = { example_id: e.id, analog_savol: r.analog_savol, analog_yechim: r.analog_yechim, analog_javob: r.analog_javob, ...(r.tur ? { tur: r.tur } : {}) };
    if (!b || almashtir) yangi.push(qator); else if (r.tur && !b.tur) tur.push({ example_id: e.id, tur: r.tur }); else qoldi.push(r.example_number);
  }
  console.log(`${nom}: fayl ${rows.length}, bazada misol ${mis.length} (raqamlari ${mis.map((x) => x.example_number).sort((a, b) => a - b).join(",")}); yoziladi ${yangi.length}, faqat tur ${tur.length}, tegilmaydi ${qoldi.length}${misolsiz.length ? `, misoli yo'q: ${misolsiz.join(",")}` : ""}`);
  if (!yoz) continue;
  if (yangi.length) must(await db.from("topic_example_analogs").upsert(yangi.map((q) => ({ ...q, updated_at: new Date().toISOString() })), { onConflict: "example_id" }).select("example_id"));
  for (const x of tur) must(await db.from("topic_example_analogs").update({ tur: x.tur }).eq("example_id", x.example_id).select("example_id"));
}
console.log(yoz ? "Yozildi." : "Quruq sinov: bazaga hech narsa yozilmadi.");

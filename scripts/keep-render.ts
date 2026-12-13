// Renders the offline gift for every retained generated experience, no network.
import { readFileSync, writeFileSync, mkdirSync, readdirSync } from "node:fs";
import { postDocument } from "../app/post";
import { adventure } from "../lib/adventure";
import { look } from "../lib/keepsake";
mkdirSync("output/keep/docs", { recursive: true });
const rows: [string, string, string][] = [];
for (const f of readdirSync("output/gift").filter((n) => /^(base|paired)-.+\.json$/.test(n) && !/sam/.test(n))) {
  const j = JSON.parse(readFileSync("output/gift/" + f, "utf8"));
  const s = adventure.safeParse(j.story ?? j);
  if (!s.success) continue;
  const name = f.replace(".json", "");
  writeFileSync(`output/keep/docs/${name}.html`, postDocument(s.data, crypto.randomUUID(), "I cannot wait to see what you make of this one.", "A5 sketchbook"));
  rows.push([name, s.data.title + " · " + s.data.mode, look(s.data).motif + "/" + look(s.data).palette.name]);
}
const long = adventure.parse({
  title: "The Marvellous Marmalade Machines",
  mode: "relay",
  word: "teapot",
  left: { place: "Corridor of Whispering Teapots", mystery: "Which clockwork teapot knows the secret marmalade recipe hidden inside?", twist: "What if the whole corridor began to hum a recipe only you can hear?" },
  right: { place: "The Brass Balcony", mystery: "How would the machine sort golden orange peels into one perfect jar?", twist: "What if the jar became a lantern that lights every other shelf?" },
  invitation: "Shall we imagine one perfect spoon of marmalade glowing like a lantern?",
});
writeFileSync("output/keep/docs/long.html", postDocument(long, crypto.randomUUID(), "Every word of this note is hand-picked just for you and nobody else.", "Brass spoon"));
rows.push(["long", long.title, look(long).motif]);
console.log(rows.map((r) => r.join(" | ")).join("\n"));

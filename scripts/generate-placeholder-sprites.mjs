import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(__dirname, "..", "public", "characters");

const personas = ["akari", "hina", "alice"];
const emotions = ["normal", "brava", "triste", "maldosa"];

// 1x1 transparent PNG
const png = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==",
  "base64"
);

for (const persona of personas) {
  const dir = path.join(root, persona);
  fs.mkdirSync(dir, { recursive: true });
  for (const emotion of emotions) {
    fs.writeFileSync(path.join(dir, `${emotion}.png`), png);
  }
}

console.log("Placeholder sprites written to public/characters/");

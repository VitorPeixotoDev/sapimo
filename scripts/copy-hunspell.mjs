import { copyFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const pkg = join(root, "node_modules", "dictionary-pt");
const dest = join(root, "public", "dictionaries", "pt_BR");

mkdirSync(dest, { recursive: true });
copyFileSync(join(pkg, "index.aff"), join(dest, "pt_BR.aff"));
copyFileSync(join(pkg, "index.dic"), join(dest, "pt_BR.dic"));
copyFileSync(join(pkg, "license"), join(dest, "LICENSE"));
console.log("Dicionário Hunspell PT-BR copiado para public/dictionaries/pt_BR");

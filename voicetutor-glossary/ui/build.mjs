import {build} from "esbuild";
import {createRequire} from "node:module";
import {copyFile, mkdir, writeFile} from "node:fs/promises";
import {dirname, resolve} from "node:path";
import {fileURLToPath} from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const require = createRequire(import.meta.url);
const out = resolve(here, "../web/astryx");
await mkdir(out, {recursive:true});
await build({
  entryPoints:[resolve(here, "controls.jsx")],
  outfile:resolve(out, "controls.js"), bundle:true, minify:true, legalComments:"external",
  format:"iife", target:["es2022"], jsx:"automatic",
  define:{"process.env.NODE_ENV":JSON.stringify("production")}
});
const packages = ["@astryxdesign/core/reset.css", "@astryxdesign/core/astryx.css", "@astryxdesign/theme-neutral/theme.css"];
const imports = packages.map(name => "@import " + JSON.stringify(name) + ";").join("\n");
await build({
  stdin:{contents:imports,loader:"css",resolveDir:here},outfile:resolve(out,"system.css"),
  bundle:true,minify:true,legalComments:"external",target:["es2022"]
});
await copyFile(resolve(here,"Astryx-LICENSE.txt"),resolve(out,"Astryx-LICENSE.txt"));
await writeFile(resolve(out,"VERSION.txt"), "Astryx " + require("./node_modules/@astryxdesign/core/package.json").version + "\nhttps://github.com/meta/astryx\n");


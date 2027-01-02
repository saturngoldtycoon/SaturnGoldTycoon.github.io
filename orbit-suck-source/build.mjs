// Builds Orbit Suck into games/orbit-suck. First time: npm install. Then: npm run build
import * as esbuild from "esbuild";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
const [from = ".", to = "../games/orbit-suck"] = process.argv.slice(2).map((one) => path.resolve(one));
const here = path.dirname(new URL(import.meta.url).pathname);
fs.mkdirSync(`${to}/assets`, { recursive: true });
// Pictures and songs are their own files next to the game.
const RENAMED = { "saturn-gold-tycoon-theme.mp3": "saturn-gold-tycoon-theme.mp3" };
const files = {
  name: "files",
  setup(build) {
    build.onResolve({ filter: /\.(webp|png|jpg|mp3)$/ }, ({ path: p, resolveDir }) => ({ path: path.resolve(resolveDir, p), namespace: "file-url" }));
    build.onLoad({ filter: /.*/, namespace: "file-url" }, ({ path: p }) => {
      const name = (p.includes("/planets/") ? "planet-" : "") + (RENAMED[path.basename(p)] ?? path.basename(p));
      if (fs.existsSync(p)) fs.copyFileSync(p, `${to}/assets/${name}`);
      else if (!fs.existsSync(`${to}/assets/${name}`)) throw new Error(`no such file: ${name}`);
      return { contents: `export default new URL("./${name}", import.meta.url).href`, loader: "js" };
    });
    // The two small things the game used from the place it was first made in.
    build.onResolve({ filter: /^@hatch/ }, () => ({ path: "hatch", namespace: "stub" }));
    build.onLoad({ filter: /.*/, namespace: "stub" }, () => ({ contents: "export const spaceQueryClient = null;", loader: "js" }));
  },
};
await esbuild.build({ entryPoints: [`${from}/src/main.tsx`], bundle: true, minify: true, format: "esm", target: "es2021", jsx: "automatic", outfile: `${to}/assets/orbit-suck-game.js`, plugins: [files], nodePaths: [`${here}/node_modules`], loader: { ".css": "empty" }, define: { "process.env.NODE_ENV": '"production"' }, logLevel: "warning" });
// Tailwind reads the source to find out which styles are used.
fs.writeFileSync(`${here}/in.css`, fs.readFileSync(`${from}/src/theme.css`, "utf8").replace('@import "tailwindcss";', `@import "tailwindcss" source("${from}/src");`).replace(/url\("\.\/assets\/fonts\/bungee\.woff2"\)/, `url(data:font/woff2;base64,${fs.readFileSync(`${from}/src/assets/fonts/bungee.woff2`).toString("base64")})`));
execFileSync(`${here}/node_modules/.bin/tailwindcss`, ["-i", `${here}/in.css`, "-o", `${to}/assets/orbit-suck-style.css`, "--minify"], { cwd: here, stdio: ["ignore", "ignore", "inherit"] });
console.log("built", fs.statSync(`${to}/assets/orbit-suck-game.js`).size, fs.statSync(`${to}/assets/orbit-suck-style.css`).size);

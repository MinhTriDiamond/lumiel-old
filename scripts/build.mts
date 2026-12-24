import { build, type BuildOptions } from "esbuild";
import { readdirSync } from "node:fs";

// Keep classic scripts in the existing HTML order. Only the validator has imports.
const source = "src/browser";
const options: BuildOptions = {
  target: "es2020",
  charset: "utf8",
  outdir: "public/assets",
};
const scripts = readdirSync(source)
  .filter(
    (file) =>
      file.endsWith(".ts") && !file.endsWith(".d.ts") && file !== "api.ts",
  )
  .map((file) => source + "/" + file);
await build({ ...options, entryPoints: scripts });
await build({
  ...options,
  entryPoints: [source + "/api.ts"],
  bundle: true,
  minify: true,
});

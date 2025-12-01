import { build as viteBuild } from "vite";
import { rm, cp, writeFile, mkdir } from "fs/promises";
import { existsSync } from "fs";
import path from "path";

async function buildStatic() {
  const distPath = "dist-static";
  
  console.log("Cleaning previous build...");
  await rm(distPath, { recursive: true, force: true });
  
  console.log("Building client for static deployment...");
  await viteBuild({
    base: "./",
    build: {
      outDir: path.resolve(process.cwd(), distPath),
      emptyOutDir: true,
      sourcemap: false,
    },
  });
  
  console.log("Copying static assets...");
  
  const soundsDir = path.join(distPath, "sounds");
  if (!existsSync(soundsDir)) {
    await mkdir(soundsDir, { recursive: true });
  }
  
  const sourceDir = "client/public";
  if (existsSync(sourceDir)) {
    await cp(sourceDir, distPath, { recursive: true, force: true });
  }
  
  console.log("Creating 404.html for SPA routing...");
  const indexPath = path.join(distPath, "index.html");
  const notFoundPath = path.join(distPath, "404.html");
  
  if (existsSync(indexPath)) {
    const { readFile } = await import("fs/promises");
    const indexContent = await readFile(indexPath, "utf-8");
    await writeFile(notFoundPath, indexContent);
  }
  
  console.log("Creating .nojekyll file...");
  await writeFile(path.join(distPath, ".nojekyll"), "");
  
  console.log("\n✅ Static build complete!");
  console.log(`📁 Output directory: ${distPath}/`);
  console.log("\nTo deploy to GitHub Pages:");
  console.log("1. Push the dist-static folder to your gh-pages branch");
  console.log("2. Or use GitHub Actions to automate deployment");
}

buildStatic().catch((err) => {
  console.error("Build failed:", err);
  process.exit(1);
});

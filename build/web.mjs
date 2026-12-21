import { execFileSync } from "node:child_process"
import { createHash } from "node:crypto"
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs"

// npm @filen/web 0.2.3 gitHead. Build the source with its own package-lock.json.
const revision = "930b12a81fdf384a17c8505ac21a91c577e96bbf"
const sha256 = "da9b1fbc0a98205310849e3838be53dab3d5cb61720eb3b89b62495fd3e08f57"
const patch = "build/web.patch"
const stamp = ".web/node_modules/.customizable"
const fingerprint = createHash("sha256").update(sha256).update(readFileSync(patch)).digest("hex")

if (process.argv[2] === "copy") {
	cpSync(".web/dist", "dist/web", { recursive: true })
} else if (!existsSync(stamp) || readFileSync(stamp, "utf8") !== fingerprint) {
	const response = await fetch(`https://codeload.github.com/FilenCloudDienste/filen-web/tar.gz/${revision}`)
	if (!response.ok) throw new Error(`Web source download failed: ${response.status}`)
	const archive = Buffer.from(await response.arrayBuffer())
	if (createHash("sha256").update(archive).digest("hex") !== sha256) throw new Error("Web source checksum mismatch")

	rmSync(".web", { recursive: true, force: true })
	mkdirSync(".web")
	execFileSync("tar", ["-xzf", "-", "--strip-components=1", "-C", ".web"], { input: archive })
	execFileSync("git", ["apply", "--directory=.web", patch], { stdio: "inherit" })
	execFileSync(process.execPath, [process.env.npm_execpath, "ci", "--no-audit", "--no-fund"], {
		cwd: ".web",
		stdio: "inherit"
	})
	writeFileSync(stamp, fingerprint)
}

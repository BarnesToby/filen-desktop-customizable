import { createHash } from "node:crypto"
import { createReadStream, readdirSync, writeFileSync } from "node:fs"

const artifacts = readdirSync("prod").filter(name => name.startsWith("FilenCustomizable_")).sort()
if (!artifacts.length) throw new Error("No Filen Customizable artifacts found")

const lines = []
for (const name of artifacts) {
	const hash = createHash("sha256")
	for await (const chunk of createReadStream(`prod/${name}`)) hash.update(chunk)
	lines.push(`${hash.digest("hex")}  ${name}\n`)
}
writeFileSync("prod/SHA256SUMS", lines.join(""))

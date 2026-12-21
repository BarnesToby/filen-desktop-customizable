const { build } = require("../package.json")

// Personal testing only. Keep NSIS installers in the signed release configuration.
module.exports = {
	...build,
	artifactName: "FilenCustomizable_win_${arch}_unsigned-test.zip",
	win: {
		...build.win,
		forceCodeSigning: false,
		target: [{ target: "zip", arch: ["x64", "arm64"] }]
	}
}

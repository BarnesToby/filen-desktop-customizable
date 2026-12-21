import assert from "node:assert/strict"
import test from "node:test"
import { JSDOM } from "jsdom"
import React, { act } from "../.web/node_modules/react"
import { createRoot } from "../.web/node_modules/react-dom/client"
import i18n from "../.web/node_modules/i18next"
import { initReactI18next } from "../.web/node_modules/react-i18next"
import en from "../.web/locales/en/en.json"
import { Navigation } from "../.web/src/components/settings/general/navigation"
import { newerRelease, UpstreamNotice } from "../.web/src/components/settings/general/upstream"
import { createRequire } from "node:module"

// Resolve the same package exports (and React context) as the patched renderer.
const webRequire = createRequire(`${process.cwd()}/.web/package.json`)
const { QueryClient, QueryClientProvider } = webRequire("@tanstack/react-query")
import { parseVisibility, visibleItems, justHidden, useNavigationVisibility } from "../.web/src/hooks/useNavigationVisibility"

test("defaults, corrupt data and individual preferences preserve sidebar order", () => {
	for (const raw of [null, "{}", "{", "null", "42", "[]", '{"chats":"false","notes":0,"contacts":null}']) {
		assert.deepEqual(visibleItems(parseVisibility(raw)), ["notes", "chats", "contacts"])
	}
	assert.deepEqual(visibleItems(parseVisibility('{"chats":false,"contacts":"bad"}')), ["notes", "contacts"])
	assert.deepEqual(visibleItems(parseVisibility('{"notes":false,"contacts":false}')), ["chats"])
})

test("only the transition that hides the current route redirects", () => {
	const initial = parseVisibility(null)
	const hidden = { ...initial, chats: false }
	assert.ok(justHidden(initial, hidden, "/chats/123"))
	assert.ok(!justHidden(hidden, hidden, "/chats/123"))
	assert.ok(!justHidden(initial, hidden, "/notes/123"))
	assert.ok(!justHidden(initial, hidden, "/drive/chats"))
})

test("stable upstream releases use numeric version ordering", () => {
	assert.ok(newerRelease("v3.0.100", "3.0.55"))
	assert.ok(!newerRelease("v3.0.55", "3.0.55"))
	assert.ok(!newerRelease("v2.10.99", "3.0.55"))
	assert.throws(() => newerRelease("bad", "3.0.55"))
})

async function setup() {
	const { window } = new JSDOM("<main></main>", { url: "https://test.invalid" })
	Object.assign(globalThis, {
		window, document: window.document, localStorage: window.localStorage, StorageEvent: window.StorageEvent,
		HTMLElement: window.HTMLElement, IS_REACT_ACT_ENVIRONMENT: true
	})
	await i18n.use(initReactI18next).init({ lng: "en", resources: { en: { translation: en } } })
	return window
}

test("General warns about upstream versions without fetching an installer", async t => {
	const window = await setup()
	const client = new QueryClient()
	const root = createRoot(document.querySelector("main")!)
	const request = t.mock.method(globalThis, "fetch", async () => Response.json({ tag_name: "v3.0.56" }))
	await act(async () => {
		root.render(React.createElement(QueryClientProvider, { client }, React.createElement(UpstreamNotice, { version: "3.0.55" })))
	})
	await act(async () => {
		await new Promise(resolve => setTimeout(resolve, 0))
	})
	assert.match(document.querySelector('[role="status"]')!.textContent!, /v3\.0\.56/)
	assert.equal(request.mock.callCount(), 1)
	const [url, options] = request.mock.calls[0].arguments
	assert.equal(url, "https://api.github.com/repos/FilenCloudDienste/filen-desktop/releases/latest")
	assert.equal(options.credentials, "omit")
	await act(() => root.unmount())
	client.clear()
	window.close()
})

test("General switches update another subscriber, survive remount, isolate accounts and reset only navigation", async () => {
	const window = await setup()
	const container = document.querySelector("main")!
	localStorage.setItem("chatNotificationsEnabled", "true")
	localStorage.setItem("navigationVisibility:1", "{")

	function Sidebar({ userId }: { userId: number }) {
		const { visibility } = useNavigationVisibility(userId)
		return React.createElement("nav", {}, ...visibleItems(visibility).map(id => React.createElement("a", { key: id }, id)))
	}

	const root = createRoot(container)
	const mount = (userId: number) => act(() => root.render(React.createElement(React.Fragment, {},
		React.createElement(Navigation, { userId }), React.createElement(Sidebar, { userId })
	)))
	const items = () => Array.from(container.querySelectorAll("nav a"), a => a.textContent)
	const click = (selector: string) => act(() => container.querySelector<HTMLButtonElement>(selector)!.click())
	await mount(1)
	for (const label of ["Chats", "Contacts", "Notes"]) {
		await click(`[aria-label="Show ${label}"]`)
		assert.ok(!items().includes(label.toLowerCase()))
	}
	assert.deepEqual(items(), [])
	await act(() => root.render(null))
	await mount(2)
	assert.deepEqual(items(), ["notes", "chats", "contacts"])
	await mount(1)
	assert.deepEqual(items(), [])
	await click('[aria-label="Show Chats"]')
	assert.deepEqual(items(), ["chats"])
	await click("fieldset > button")
	assert.deepEqual(items(), ["notes", "chats", "contacts"])
	assert.equal(localStorage.getItem("chatNotificationsEnabled"), "true")
	await act(() => root.unmount())
	window.close()
})

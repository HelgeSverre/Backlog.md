import { describe, expect, it } from "bun:test";
import { renderToString } from "react-dom/server";
import Modal from "../web/components/Modal";

describe("Web modal shell", () => {
	it("renders compact modal header hooks and body slot", () => {
		const html = renderToString(
			<Modal isOpen={true} onClose={() => {}} title="Example modal" actions={<button type="button">Action</button>}>
				<div>Body</div>
			</Modal>,
		);

		expect(html).toContain('data-slot="modal-header"');
		expect(html).toContain('data-density="compact"');
		expect(html).toContain("Action");
		expect(html).toContain('data-slot="modal-body"');
	});
});

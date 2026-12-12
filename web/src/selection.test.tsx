import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, test } from "vitest";
import { MessageView } from "./components/Evidence";

const current = {
  version: 2,
  role: "user",
  timestamp: "2026-01-01T00:00:00Z",
  content: "我的当前发言",
};
const message = {
  ...current,
  id: "d246344b-b6e8-411c-8001-5d4de9c4042d",
  conversation_id: "test",
  external_id: "not-for-selection",
  parent_id: null,
  versions: [{ ...current, version: 1, content: "旧版" }, current],
};

test("selection uses the internal ID and disappears on historical versions", async () => {
  const user = userEvent.setup();
  render(<MessageView message={message} />);
  await user.click(screen.getByText("消息标识与原始记录"));
  expect(screen.getByText(`--message ${message.id}@2`)).toBeVisible();
  await user.selectOptions(screen.getByRole("combobox"), "1");
  expect(screen.queryByText(/--message/)).toBeNull();
});

test("selection does not offer assistant or undated messages", () => {
  const { rerender } = render(
    <MessageView message={{ ...message, role: "assistant", versions: [] }} />,
  );
  expect(screen.queryByText(/--message/)).toBeNull();
  rerender(<MessageView message={{ ...message, timestamp: null, versions: [] }} />);
  expect(screen.queryByText(/--message/)).toBeNull();
});

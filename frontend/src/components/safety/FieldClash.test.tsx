/**
 * FieldClash: a field the person and somebody else both changed, with
 * both values and who saved theirs, and a choice of which to keep.
 */

import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import type { SavedChange } from "@/api/types";
import { renderWithMantine } from "@/test/test-utils";

import FieldClash from "./FieldClash";

const commit: SavedChange = {
  short_sha: "0123abcd",
  subject: "feat(HAZ-001): update hazard - Fictional delayed review",
  author_name: "Sam Okafor",
  author_email: "s.okafor@riverbank.example.nhs.uk",
  committed_at: "2026-12-14T10:30:00Z",
  by_you: false,
};

describe("FieldClash", () => {
  it("puts each value in a box of its own, read with its option", () => {
    renderWithMantine(
      <FieldClash
        label="Hazard title"
        mine="hazard-test-1-5"
        theirs="hazard-test-1-4"
        by={commit}
        choice={null}
        onChoose={vi.fn()}
      />,
    );

    const boxes = screen.getAllByTestId("clash-value");

    expect(boxes.map((box) => box.textContent)).toEqual(["hazard-test-1-5", "hazard-test-1-4"]);
    expect(
      screen.getByRole("radio", { name: /Keep your version/ }),
    ).toHaveAccessibleDescription("hazard-test-1-5");
    expect(
      screen.getByRole("radio", { name: /Keep Sam Okafor's version/ }),
    ).toHaveAccessibleDescription("hazard-test-1-4");
  });

  it("keeps each value's lines, so a value typed on two lines shows on two", () => {
    renderWithMantine(
      <FieldClash
        label="Cause"
        mine={"Two patients share a name\n\nAnita was here"}
        theirs={"Two patients share a name\n\nOlly was here"}
        by={commit}
        choice={null}
        onChoose={vi.fn()}
      />,
    );

    for (const box of screen.getAllByTestId("clash-value")) {
      const text = box.querySelector("p");

      expect(text?.textContent).toContain("\n\n");
      expect(text).toHaveStyle({ whiteSpace: "pre-wrap" });
    }
  });

  it("says you, not your own name, when the newer save was yours", () => {
    renderWithMantine(
      <FieldClash
        label="Hazard title"
        mine="hazard-test-1-5"
        theirs="hazard-test-1-4"
        by={{ ...commit, author_name: "Dr Anita Patel", by_you: true }}
        choice={null}
        onChoose={vi.fn()}
      />,
    );

    expect(
      screen.getByText(
        /^You changed this here, and you also saved a different change to it elsewhere on 14 Dec 2026/,
      ),
    ).toBeVisible();
    expect(screen.getByRole("radio", { name: "Keep this form's version" })).toBeInTheDocument();
    expect(
      screen.getByRole("radio", { name: "Keep the version you saved" }),
    ).toBeInTheDocument();
    expect(screen.queryByText(/Dr Anita Patel/)).toBeNull();
  });

  it("says you when read-only too, and keeps each value in its box", () => {
    renderWithMantine(
      <FieldClash
        label="Hazard title"
        mine="hazard-test-1-5"
        theirs="hazard-test-1-4"
        by={{ ...commit, by_you: true }}
        choice={null}
        onChoose={vi.fn()}
        readOnly
      />,
    );

    expect(screen.getByText("Hazard title: you changed this in two places")).toBeVisible();
    expect(screen.getByText(/^You saved a different change to it elsewhere on/)).toBeVisible();
    expect(screen.getByText("The version you saved")).toBeVisible();
    expect(screen.getAllByTestId("clash-value").map((box) => box.textContent)).toEqual([
      "hazard-test-1-5",
      "hazard-test-1-4",
    ]);
  });

  it("shows both values, names who saved theirs, and hands back the choice", async () => {
    const onChoose = vi.fn();
    renderWithMantine(
      <FieldClash
        label="Cause"
        mine="Batch review"
        theirs="Overnight batch review"
        by={commit}
        choice={null}
        onChoose={onChoose}
      />,
    );

    expect(
      screen.getByRole("radiogroup", { name: /Cause: choose which to keep/ }),
    ).toBeVisible();
    expect(screen.getByText(/Sam Okafor saved a change to it on 14 Dec 2026/)).toBeVisible();
    expect(screen.getByRole("radio", { name: /Keep your version/ })).not.toBeChecked();
    expect(screen.getByText("Batch review")).toBeInTheDocument();
    expect(screen.getByText("Overnight batch review")).toBeInTheDocument();

    await userEvent.click(screen.getByRole("radio", { name: /Keep Sam Okafor's version/ }));

    expect(onChoose).toHaveBeenCalledWith("theirs");
  });

  it("says an empty value was left blank, and names nobody when Turva could not say who", () => {
    renderWithMantine(
      <FieldClash
        label="Risk justification or closure reason"
        mine=""
        theirs="Daily review"
        by={null}
        choice="mine"
        onChoose={vi.fn()}
      />,
    );

    expect(screen.getByText("Left blank")).toBeInTheDocument();
    expect(
      screen.getByText(/Somebody else saved a change to it, after you opened the form/),
    ).toBeVisible();
    expect(screen.getByRole("radio", { name: /Keep the newer version/ })).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: /Keep your version/ })).toBeChecked();
  });

  it("shows both values as text, and allows no choice, when read-only", () => {
    renderWithMantine(
      <FieldClash
        label="Cause"
        mine="Batch review"
        theirs="Overnight batch review"
        by={commit}
        choice={null}
        onChoose={vi.fn()}
        readOnly
      />,
    );

    expect(screen.queryByRole("radio")).toBeNull();
    expect(screen.getByText("Batch review")).toBeVisible();
    expect(screen.getByText("Overnight batch review")).toBeVisible();
    expect(screen.getByText(/no choice can be made/)).toBeVisible();
  });
});

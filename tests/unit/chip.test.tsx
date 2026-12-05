import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Chip } from "@/components/ui/chip";

describe("Chip", () => {
  it("exposes its selected state to assistive tech and toggles", async () => {
    const onSelectedChange = vi.fn();
    render(
      <Chip look="interest" selected={false} onSelectedChange={onSelectedChange}>
        Photography
      </Chip>,
    );
    const chip = screen.getByRole("button", { name: "Photography" });
    expect(chip).toHaveAttribute("aria-pressed", "false");
    await userEvent.click(chip);
    expect(onSelectedChange).toHaveBeenCalledWith(true);
  });
});

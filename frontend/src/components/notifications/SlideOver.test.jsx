import React from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import SlideOver from "./SlideOver";

describe("SlideOver", () => {
  it("allows background interaction without a backdrop in non-modal mode", () => {
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = "scroll";
    const backgroundAction = vi.fn();
    const setOpen = vi.fn();

    render(
      <>
        <button onClick={backgroundAction}>Background action</button>
        <SlideOver open modal={false} setOpen={setOpen} title="Guidance">
          Guidance content
        </SlideOver>
      </>,
    );

    expect(document.querySelector(".slide-over-backdrop")).toBeNull();
    expect(document.querySelector(".slide-over-root")).toHaveClass("non-modal");
    expect(document.body.style.overflow).toBe("scroll");
    expect(
      screen.getByRole("dialog", { name: "Guidance" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("dialog")).not.toHaveAttribute("aria-modal");

    fireEvent.click(screen.getByRole("button", { name: "Background action" }));
    expect(backgroundAction).toHaveBeenCalledTimes(1);

    fireEvent.click(document.querySelector("#close-slide-over"));
    expect(setOpen).toHaveBeenCalledWith(false);
    document.body.style.overflow = originalOverflow;
  });

  it("keeps the existing modal behavior by default", () => {
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = "";

    render(
      <SlideOver open setOpen={vi.fn()} title="Notifications">
        Notification content
      </SlideOver>,
    );

    expect(document.querySelector(".slide-over-backdrop")).toBeInTheDocument();
    expect(document.body.style.overflow).toBe("hidden");
    expect(screen.getByRole("dialog")).toHaveAttribute("aria-modal", "true");
    document.body.style.overflow = originalOverflow;
  });
});

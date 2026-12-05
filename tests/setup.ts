import "@testing-library/jest-dom/vitest";
import { vi } from "vitest";

// "server-only" throws outside a React Server environment; tests run in jsdom.
vi.mock("server-only", () => ({}));

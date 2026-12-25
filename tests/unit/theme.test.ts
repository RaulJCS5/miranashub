import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { describe, expect, it } from "vitest";

const script = readFileSync(
  new URL("../../public/theme.js", import.meta.url),
  "utf8",
);

function startTheme(saved?: string, storageBlocked = false) {
  const root = { dataset: { theme: "" } };
  const colorScheme = new Map<string, string>();
  const colors = ["light", "dark"].map((themeColor) => ({
    dataset: { themeColor },
    attributes: new Map<string, string>(),
    setAttribute(name: string, value: string) {
      this.attributes.set(name, value);
    },
  }));
  const container = { hidden: true };
  const picker = Object.assign(new EventTarget(), {
    value: "system",
    closest: () => container,
  });
  const window = new EventTarget();
  const document = Object.assign(new EventTarget(), {
    documentElement: root,
    querySelector(selector: string) {
      return selector === "[data-theme-select]"
        ? picker
        : {
            setAttribute: (name: string, value: string) =>
              colorScheme.set(name, value),
          };
    },
    querySelectorAll: () => colors,
  });

  runInNewContext(script, {
    document,
    window,
    localStorage: {
      getItem() {
        if (storageBlocked) throw new Error("Armazenamento indisponível");
        return saved;
      },
      setItem(_key: string, value: string) {
        if (storageBlocked) throw new Error("Armazenamento indisponível");
        saved = value;
      },
    },
  });

  return {
    root,
    picker,
    colors,
    colorScheme,
    container,
    saved: () => saved,
    ready: () => document.dispatchEvent(new Event("DOMContentLoaded")),
    select(value: string) {
      picker.value = value;
      picker.dispatchEvent(new Event("change"));
    },
    synchronize(value: string) {
      window.dispatchEvent(
        Object.assign(new Event("storage"), {
          key: "miranas.appearance",
          newValue: value,
        }),
      );
    },
  };
}

describe("preferência de aparência", () => {
  it("aplica o valor guardado antes de apresentar o seletor e sincroniza outras páginas", () => {
    const theme = startTheme("dark");
    expect(theme.root.dataset.theme).toBe("dark");
    expect(theme.container.hidden).toBe(true);
    expect(theme.colors[0].attributes.get("media")).toBe("not all");
    expect(theme.colors[1].attributes.get("media")).toBe("all");
    theme.ready();
    expect(theme.container.hidden).toBe(false);
    expect(theme.picker.value).toBe("dark");
    theme.select("light");
    expect(theme.saved()).toBe("light");
    theme.synchronize("system");
    expect(theme.picker.value).toBe("system");
    expect(theme.colorScheme.get("content")).toBe("light dark");
    expect(theme.colors[1].attributes.get("media")).toBe(
      "(prefers-color-scheme: dark)",
    );
  });

  it("segue o sistema com valores desconhecidos e continua a funcionar sem armazenamento", () => {
    expect(startTheme("invalid").root.dataset.theme).toBe("system");
    const theme = startTheme(undefined, true);
    expect(theme.root.dataset.theme).toBe("system");
    theme.ready();
    theme.select("dark");
    expect(theme.root.dataset.theme).toBe("dark");
    expect(theme.saved()).toBeUndefined();
  });
});

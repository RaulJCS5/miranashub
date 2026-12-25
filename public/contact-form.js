const contactForm = document.querySelector(".contact-form");

if (contactForm?.dataset.siteKey) {
  void initializeContact(contactForm);
}

async function initializeContact(form) {
  const fields = form.querySelector("fieldset");
  const button = form.querySelector('button[type="submit"]');
  const status = form.querySelector("[data-contact-status]");
  const error = form.querySelector("[data-contact-error]");
  const challenge = form.querySelector("[data-contact-challenge]");
  const endpoint = form.getAttribute("action");

  const params = new URLSearchParams(location.search);
  const subject = form.elements.namedItem("subject");
  if (params.get("assunto") === "boneca") subject.value = "boneca";
  const creation = params.get("criacao");
  const creationRef =
    params.get("assunto") === "boneca" &&
    creation &&
    creation.length <= Number(form.dataset.creationLimit) &&
    /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(creation)
      ? creation
      : undefined;

  function showError(text) {
    error.textContent = text;
    error.hidden = !text;
  }

  status.textContent = "A verificar a disponibilidade do formulário.";
  let service;
  try {
    const response = await fetch(endpoint, {
      signal: AbortSignal.timeout(6000),
    });
    service = response.ok && (await response.json()).available === true;
  } catch {
    service = false;
  }
  if (!service) {
    status.textContent =
      "O formulário está indisponível. Podes enviar um email diretamente.";
    return;
  }

  const appearance = matchMedia("(prefers-color-scheme: dark)");
  let widget;
  let widgetTheme;
  let token = "";
  let pending = false;
  let previousPayload;
  let requestKey;

  function setToken(value = "") {
    token = value;
    button.disabled = pending || !token;
  }

  function replaceChallenge() {
    const selection = document.documentElement.dataset.theme;
    const theme =
      selection === "light" || selection === "dark"
        ? selection
        : appearance.matches
          ? "dark"
          : "light";
    if (pending || (widget !== undefined && widgetTheme === theme)) return;

    if (widget !== undefined) window.turnstile.remove(widget);
    setToken();
    widgetTheme = theme;
    widget = window.turnstile.render(challenge, {
      sitekey: form.dataset.siteKey,
      action: form.dataset.turnstileAction,
      theme,
      language: "pt",
      size: "flexible",
      appearance: "interaction-only",
      "response-field": false,
      callback: (verifiedToken) => setToken(verifiedToken),
      "expired-callback": () => setToken(),
      "error-callback": () => {
        setToken();
        showError(
          "A verificação de segurança está indisponível. Podes enviar um email diretamente.",
        );
      },
    });
  }

  if (!window.turnstile) {
    const script = document.createElement("script");
    script.src =
      "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
    script.async = true;
    try {
      await new Promise((resolve, reject) => {
        const timer = setTimeout(reject, 8000);
        script.onload = () => {
          clearTimeout(timer);
          resolve();
        };
        script.onerror = () => {
          clearTimeout(timer);
          reject();
        };
        document.head.append(script);
      });
    } catch {
      status.textContent =
        "A verificação de segurança está indisponível. Podes enviar um email diretamente.";
      return;
    }
  }

  if (!window.turnstile?.ready) {
    status.textContent =
      "A verificação de segurança está indisponível. Podes enviar um email diretamente.";
    return;
  }

  window.turnstile.ready(() => {
    try {
      replaceChallenge();
    } catch {
      status.textContent =
        "A verificação de segurança está indisponível. Podes enviar um email diretamente.";
      return;
    }

    fields.disabled = false;
    status.textContent = "";
    new MutationObserver(replaceChallenge).observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-theme"],
    });
    appearance.addEventListener("change", replaceChallenge);
  });

  form.addEventListener("input", ({ target }) => {
    target.removeAttribute("aria-invalid");
  });

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (pending || !token || !form.reportValidity()) return;

    const data = Object.fromEntries(new FormData(form));
    const message = { ...data, creation: creationRef };
    const payload = JSON.stringify(message);
    if (payload !== previousPayload) {
      previousPayload = payload;
      requestKey = crypto.randomUUID();
    }

    pending = true;
    fields.disabled = true;
    button.disabled = true;
    form.setAttribute("aria-busy", "true");
    button.textContent = "A enviar…";
    showError("");
    status.textContent = "A enviar a tua mensagem.";
    let invalidControl;

    try {
      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...message, token, idempotencyKey: requestKey }),
        signal: AbortSignal.timeout(16_000),
      });
      const result = await response.json();
      if (response.ok && result.sent === true) {
        form.reset();
        previousPayload = undefined;
        status.textContent = "Mensagem enviada. Obrigada pelo contacto.";
      } else {
        status.textContent = "";
        if (result.error === "invalid") {
          for (const name of Array.isArray(result.fields)
            ? result.fields
            : []) {
            if (
              !["name", "email", "phone", "subject", "message"].includes(name)
            )
              continue;
            const control = form.elements.namedItem(name);
            control?.setAttribute("aria-invalid", "true");
            invalidControl ??= control;
          }
          showError("Revê os campos assinalados e tenta novamente.");
        } else if (result.error === "rate_limit") {
          showError(
            "Houve várias tentativas recentes. Aguarda um minuto antes de voltar a tentar.",
          );
        } else if (result.error === "challenge") {
          showError(
            "A verificação de segurança expirou ou falhou. Tenta novamente.",
          );
        } else {
          showError(
            "Não foi possível confirmar o envio. Tenta novamente ou envia um email diretamente.",
          );
        }
      }
    } catch {
      status.textContent = "";
      showError(
        "Não foi possível confirmar o envio. Tenta novamente ou envia um email diretamente.",
      );
    } finally {
      pending = false;
      fields.disabled = false;
      form.removeAttribute("aria-busy");
      button.textContent = "Enviar mensagem";
      setToken();
      window.turnstile.reset(widget);
      invalidControl?.focus();
    }
  });
}

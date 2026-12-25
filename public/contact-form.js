const contactForm = document.querySelector(".contact-form");

if (contactForm) {
  void initializeContact(contactForm);
}

async function initializeContact(form) {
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

  const appearance = matchMedia("(prefers-color-scheme: dark)");
  let widget;
  let widgetTheme;
  let widgetSize;
  let token = "";
  let pending = false;
  let previousPayload;
  let requestKey;
  let submittedAt;
  let challengeVersion = 0;
  let challengeStatus = "";

  function setToken(value = "") {
    token = value;
    button.disabled = pending || !token;
  }

  const challengeUnavailable =
    "A verificação de segurança está indisponível. Podes enviar um email diretamente.";

  function updateChallengeStatus(text) {
    if (!pending && (text || status.textContent === challengeStatus)) {
      status.textContent = text;
    }
    challengeStatus = text;
  }

  function refreshChallenge() {
    try {
      replaceChallenge();
    } catch {
      updateChallengeStatus(challengeUnavailable);
    }
  }

  function replaceChallenge() {
    const selection = document.documentElement.dataset.theme;
    const theme =
      selection === "light" || selection === "dark"
        ? selection
        : appearance.matches
          ? "dark"
          : "light";
    const size = challenge.clientWidth < 300 ? "compact" : "flexible";
    if (
      pending ||
      (widget !== undefined && widgetTheme === theme && widgetSize === size)
    )
      return;

    const version = ++challengeVersion;
    if (widget !== undefined) window.turnstile.remove(widget);
    widget = undefined;
    setToken();
    widgetTheme = theme;
    widgetSize = size;
    const expire = () => {
      if (version !== challengeVersion) return;
      setToken();
      updateChallengeStatus(
        "A verificação de segurança expirou. Aguarda pela renovação.",
      );
    };
    widget = window.turnstile.render(challenge, {
      sitekey: form.dataset.siteKey,
      action: form.dataset.turnstileAction,
      theme,
      language: "pt",
      size,
      appearance: "interaction-only",
      "response-field": false,
      "refresh-expired": "auto",
      "refresh-timeout": "auto",
      callback: (verifiedToken) => {
        if (version !== challengeVersion) return;
        setToken(verifiedToken);
        if (!pending && challengeStatus) updateChallengeStatus("");
      },
      "expired-callback": expire,
      "timeout-callback": expire,
      "error-callback": () => {
        if (version !== challengeVersion) return;
        setToken();
        updateChallengeStatus(challengeUnavailable);
      },
    });
  }

  form.addEventListener("input", ({ target }) => {
    target.removeAttribute("aria-invalid");
  });

  function readMessage() {
    return { ...Object.fromEntries(new FormData(form)), creation: creationRef };
  }

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (pending || !token || !form.reportValidity()) return;

    const message = readMessage();
    const payload = JSON.stringify(message);
    if (payload !== previousPayload) {
      previousPayload = payload;
      requestKey = crypto.randomUUID();
      submittedAt = new Date().toISOString();
    }

    pending = true;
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
        body: JSON.stringify({
          ...message,
          token,
          idempotencyKey: requestKey,
          submittedAt,
        }),
        signal: AbortSignal.timeout(16_000),
      });
      const result = await response.json();
      if (response.ok && result.sent === true) {
        if (JSON.stringify(readMessage()) === payload) form.reset();
        previousPayload = undefined;
        status.textContent =
          "Mensagem aceite para envio. Obrigada pelo contacto.";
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
        } else if (result.error === "provider_busy") {
          showError(
            "O serviço de envio está ocupado. Aguarda um momento e tenta novamente.",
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
      form.removeAttribute("aria-busy");
      button.textContent = "Enviar mensagem";
      setToken();
      try {
        const previousWidget = widget;
        replaceChallenge();
        if (widget === previousWidget) window.turnstile.reset(widget);
      } catch {
        showError(challengeUnavailable);
      }
      invalidControl?.focus();
    }
  });

  if (!form.dataset.siteKey) return;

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
      updateChallengeStatus(challengeUnavailable);
      return;
    }
  }

  if (!window.turnstile?.ready) {
    updateChallengeStatus(challengeUnavailable);
    return;
  }

  window.turnstile.ready(() => {
    try {
      updateChallengeStatus("A preparar a verificação de segurança.");
      replaceChallenge();
    } catch {
      updateChallengeStatus(challengeUnavailable);
      return;
    }

    new MutationObserver(refreshChallenge).observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-theme"],
    });
    appearance.addEventListener("change", refreshChallenge);
    new ResizeObserver(refreshChallenge).observe(challenge);
  });
}

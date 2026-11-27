import { portfolioConfig } from "./config.js";

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function setError(form, name, message) {
  const field = form.elements.namedItem(name);
  const error = form.querySelector(`[data-error="${name}"]`);
  field.setAttribute("aria-invalid", message ? "true" : "false");
  error.textContent = message;
}

function validate(form) {
  const data = new FormData(form);
  const values = Object.fromEntries(data.entries());
  const errors = {
    name: values.name.trim().length < 2 ? "Enter your name." : "",
    email: !emailPattern.test(values.email.trim()) ? "Enter a valid email address." : "",
    subject: values.subject.trim().length < 3 ? "Add a short subject." : "",
    message: values.message.trim().length < 10 ? "Please add a little more detail (at least 10 characters)." : "",
  };
  Object.entries(errors).forEach(([name, message]) => setError(form, name, message));
  const firstInvalid = Object.keys(errors).find((name) => errors[name]);
  if (firstInvalid) form.elements.namedItem(firstInvalid).focus();
  return firstInvalid ? null : values;
}

export function initContact() {
  const form = document.querySelector("#contactForm");
  const status = document.querySelector("#formStatus");
  const links = document.querySelector("#contactDetails");
  const footer = document.querySelector("#footerContact");
  const phoneHref = `tel:${portfolioConfig.phone.replace(/[^\d+]/g, "")}`;

  links.innerHTML = `
    <a class="contact-detail" href="mailto:${portfolioConfig.email}"><span class="detail-icon" aria-hidden="true">@</span><span><small>Email</small>${portfolioConfig.email}</span></a>
    <a class="contact-detail" href="${phoneHref}"><span class="detail-icon" aria-hidden="true">⌕</span><span><small>Phone</small>${portfolioConfig.phone}</span></a>
    <div class="contact-detail"><span class="detail-icon" aria-hidden="true">⌖</span><span><small>Location</small>${portfolioConfig.location}</span></div>`;
  footer.innerHTML = `<a href="mailto:${portfolioConfig.email}">${portfolioConfig.email}</a><a href="${phoneHref}">${portfolioConfig.phone}</a>`;

  form.querySelectorAll("input,textarea").forEach((field) => {
    field.addEventListener("input", () => {
      if (field.getAttribute("aria-invalid") === "true") setError(form, field.name, "");
    });
  });
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    status.classList.remove("error");
    status.textContent = "";
    const values = validate(form);
    if (!values) return;

    const button = form.querySelector(".form-submit");
    const buttonText = button.querySelector("span");
    button.disabled = true;
    buttonText.textContent = "Preparing email…";
    await new Promise((resolve) => setTimeout(resolve, 350));

    if (portfolioConfig.contactEndpoint) {
      try {
        const response = await fetch(portfolioConfig.contactEndpoint, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: values.name.trim(),
            email: values.email.trim(),
            subject: values.subject.trim(),
            message: values.message.trim(),
          }),
        });
        if (!response.ok) throw new Error(`Contact endpoint returned ${response.status}.`);
        form.reset();
        form.querySelectorAll("[aria-invalid]").forEach((field) => field.setAttribute("aria-invalid", "false"));
        status.textContent = "Thanks — your message was sent.";
      } catch (error) {
        console.error("Could not submit the contact form.", error);
        status.classList.add("error");
        status.textContent = "Could not send your message. Please use the email link instead.";
      } finally {
        button.disabled = false;
        buttonText.textContent = "Send Message";
      }
      return;
    }

    const subject = encodeURIComponent(values.subject.trim());
    const body = encodeURIComponent(`From: ${values.name.trim()} <${values.email.trim()}>\n\n${values.message.trim()}`);
    status.textContent = "Opening your email app with this message. It has not been sent by this website.";
    window.location.href = `mailto:${portfolioConfig.email}?subject=${subject}&body=${body}`;
    button.disabled = false;
    buttonText.textContent = "Send Message";
  });
}

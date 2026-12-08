(function () {
  "use strict";
  const input = document.getElementById("post");
  const out = document.getElementById("report");
  const style = document.createElement("style");
  style.textContent = self.HookDoctorRender.STYLES;
  document.head.append(style);

  let timer;
  input.addEventListener("input", () => {
    clearTimeout(timer);
    timer = setTimeout(() => {
      if (!input.value.trim()) return out.replaceChildren();
      self.HookDoctorRender.renderReport(out, self.HookDoctor.scoreHook(input.value));
    }, 150);
  });
})();

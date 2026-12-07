import "./style.css";
import { SakuraExperience } from "./scene/SakuraExperience";

const root = document.querySelector<HTMLElement>("#app");
const errorMessage = document.querySelector<HTMLElement>("#error-message");

if (!root) {
  throw new Error("The #app mount element was not found.");
}

try {
  const experience = new SakuraExperience(root);
  window.addEventListener("beforeunload", () => experience.dispose(), { once: true });
} catch (error) {
  console.error("Unable to initialise the Sakura experience:", error);
  if (errorMessage) {
    errorMessage.hidden = false;
  }
}
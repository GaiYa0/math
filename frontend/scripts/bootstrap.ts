import { HOST_IDS } from './config.js';
import { mountApplication } from './app.js';

const root = document.getElementById(HOST_IDS.root);
if (!root) {
  throw new Error(`bootstrap: #${HOST_IDS.root} not found`);
}

mountApplication(root).catch((err) => {
  console.error(err);
});

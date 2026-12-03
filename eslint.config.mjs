import { defineConfig } from "eslint/config";
import next from "eslint-config-next";
import firebaseRulesPlugin from "@firebase/eslint-plugin-security-rules";

export default defineConfig([
  {
    ignores: ["dist/**/*", ".next/**/*", "node_modules/**/*"],
  },
  {
    extends: [...next],
    files: ["**/*.{js,jsx,mjs,cjs,ts,tsx,mts,cts}"],
  },
  firebaseRulesPlugin.configs["flat/recommended"],
]);

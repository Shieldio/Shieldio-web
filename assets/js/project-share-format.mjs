import "./block-project-validation.js";
import { validateLibraries } from "./arduino-libraries.mjs";
export const MAX_SHARE_BYTES = 4 * 1024 * 1024;
export const SHARE_ID = /^[A-Za-z0-9_-]{22}$/;
const object = value => value !== null && typeof value === "object" && !Array.isArray(value);
const fail = () => { throw new Error("INVALID_SHARE"); };
export function validateShare(value, knownBlock = type => typeof type === "string" && /^[A-Za-z0-9_]{1,100}$/.test(type)) {
  if (!object(value) || value.version !== 1 || typeof value.title !== "string" || value.title.length > 80 ||
      !["blocks","code"].includes(value.mode) || typeof value.tools !== "boolean" ||
      !["red","nano","uno"].includes(value.board) || (!value.tools && (value.mode !== "blocks" || value.board !== "red")) ||
      !["115200","57600"].includes(value.bootloader) || typeof value.source !== "string" || value.source.length > 400000 ||
      !object(value.blocks) || value.blocks.format !== "shieldio-blocks-v1") fail();
  if (new TextEncoder().encode(JSON.stringify(value.blocks)).length > 400000) fail();
  globalThis.SHIELDIO_BLOCK_PROJECT.validateProject(value.blocks, knownBlock);
  if (!Array.isArray(value.libraries)) fail();
  validateLibraries(value.libraries);
  const snapshot = {version:1,title:value.title.trim() || "Shieldio",mode:value.mode,tools:value.tools,
    board:value.board,bootloader:value.bootloader,source:value.source,blocks:value.blocks,
    libraries:value.libraries.map(l=>({name:l.name,files:l.files.map(f=>({path:f.path,content:f.content}))}))};
  if (new TextEncoder().encode(JSON.stringify(snapshot)).length > MAX_SHARE_BYTES) fail();
  return snapshot;
}

import {sharedApplication} from "./main-web.mjs";
import {dispatchPlatform} from "./platform-dispatch.mjs";
// Retain the historical class and migration; old endpoints remain closed.
export {NoteSubmissionGuard} from "../learn/worker.js";
export default {fetch(request,env){return dispatchPlatform(request,env,"learn",sharedApplication.fetch);}};

import {sharedApplication} from "./main-web.mjs";
import {dispatchPlatform} from "./platform-dispatch.mjs";
export default {fetch(request,env){return dispatchPlatform(request,env,"code",sharedApplication.fetch);}};

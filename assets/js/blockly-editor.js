import { withRedOledOff } from "./red-oled-transition.mjs?v=1.0.7";
// Shieldio — block editor page glue: workspace, live code panel, download/copy

document.addEventListener("DOMContentLoaded", () => {
  const container = document.getElementById("blocklyDiv");
  if (!container || typeof Blockly === "undefined") return;

  // Blockly 13 uses blocklyToolboxCategory (older TreeRow rules no longer apply).
  class ShieldioCategory extends Blockly.ToolboxCategory {
    addColourBorder_(colour) {
      super.addColourBorder_(colour);
      this.rowDiv_.style.setProperty("--block-category", colour);
    }
  }
  Blockly.registry.register(Blockly.registry.Type.TOOLBOX_ITEM, Blockly.ToolboxCategory.registrationName, ShieldioCategory, true);
  const palette = window.SHIELDIO_BLOCK_PALETTE;
  const blockStyle = (colour, hat) => ({
    colourPrimary: colour,
    colourSecondary: Blockly.utils.colour.blend("#000000", colour, 0.1),
    colourTertiary: Blockly.utils.colour.blend("#000000", colour, 0.2),
    ...(hat ? {hat} : {}),
  });

  // Scratch/mBlock-style rounded blocks (Blockly's own "zelos" renderer) instead of
  // the default rectangular "geras" look, plus a theme matching Shieldio's palette —
  // built fresh for light/dark so the workspace itself follows the site's theme toggle
  function buildShieldioTheme(isDark) {
    return Blockly.Theme.defineTheme("shieldio-" + (isDark ? "dark" : "light"), {
      base: Blockly.Themes.Zelos,
      blockStyles: {
        // Blockly reapplies styles when dragging and changing themes: keep hats in the style.
        shieldio_start: blockStyle(palette.start, "cap"),
        shieldio_forever: blockStyle(palette.control),
        shieldio_hardware: blockStyle(palette.hardware),
        shieldio_pins: blockStyle(palette.pins),
        shieldio_serial: blockStyle(palette.serial),
        shieldio_timer: blockStyle(palette.timer),
        loop_blocks: blockStyle(palette.control),
        logic_blocks: blockStyle(palette.conditions),
        math_blocks: blockStyle(palette.values),
        text_blocks: blockStyle(palette.values),
        variable_blocks: blockStyle(palette.variables),
        variable_dynamic_blocks: blockStyle(palette.variables),
        procedure_blocks: blockStyle(palette.functions),
        shieldio_function_definition: blockStyle(palette.functions, "cap"),
        shieldio_arrays: blockStyle(palette.arrays),
      },
      fontStyle: { family: "-apple-system, BlinkMacSystemFont, 'Segoe UI', Inter, Arial, sans-serif", weight: "500", size: 13 },
      componentStyles: {
        workspaceBackgroundColour: isDark ? "#181b20" : "#fafbfc",
        toolboxBackgroundColour: isDark ? "#202329" : "#ffffff",
        toolboxForegroundColour: isDark ? "#f5f5f7" : "#1d1d1f",
        flyoutBackgroundColour: isDark ? "#272b33" : "#f3f5f8",
        flyoutForegroundColour: isDark ? "#f5f5f7" : "#1d1d1f",
        flyoutOpacity: 1,
        scrollbarColour: isDark ? "#48484a" : "#d2d2d7",
        insertionMarkerColour: "#0d9488",
        insertionMarkerOpacity: 0.3,
        cursorColour: "#0d9488",
      },
    });
  }

  const isDarkNow = document.documentElement.dataset.theme === "dark";
  let blockLanguage = document.documentElement.lang === "en" ? "en" : "cs";

  // Reserve the flyout in Blockly's own metrics. This changes the viewport origin,
  // never block coordinates, so hit testing, scrollbars, zoom and saved work agree.
  class ShieldioMetrics extends Blockly.MetricsManager {
    flyoutWidth() {
      const flyout = this.workspace_.getFlyout();
      return flyout?.autoClose && flyout.isVisible() ? flyout.getWidth() : 0;
    }
    getAbsoluteMetrics() {
      const metrics = super.getAbsoluteMetrics();
      metrics.left += this.flyoutWidth();
      return metrics;
    }
    getViewMetrics(inWorkspaceCoordinates = false) {
      const metrics = super.getViewMetrics(inWorkspaceCoordinates);
      metrics.width = Math.max(1, metrics.width - this.flyoutWidth() /
        (inWorkspaceCoordinates ? this.workspace_.scale : 1));
      return metrics;
    }
  }

  class ShieldioFlyout extends Blockly.VerticalFlyout {
    getFlyoutScale() {
      const metrics = this.targetWorkspace.getMetricsManager();
      const width = metrics.getSvgMetrics().width;
      // Leave a usable strip of canvas even on phones and at high workspace zoom.
      const available = width - metrics.getToolboxMetrics().width - Math.max(100, width * .3);
      const contentWidth = this.getContents().reduce((max, item) =>
        Math.max(max, item.getElement().getBoundingRectangle().getWidth()), 0);
      const naturalWidth = contentWidth + this.MARGIN * 1.5 + this.tabWidth_;
      // Keep the palette readable independently of the program zoom. Fit the widest
      // item into the available space, rather than inheriting workspace magnification.
      return Math.min(0.9, Math.max(.1,
        (available - Blockly.Scrollbar.scrollbarThickness) / Math.max(1, naturalWidth)));
    }
  }

  Blockly.Scrollbar.scrollbarThickness = window.matchMedia?.("(pointer: coarse)")?.matches ? 16 : 11;
  // Localize Blockly comment defaults, including untranslated upstream strings.
  const localizeComments = () => {
    const cs = document.documentElement.lang !== "en";
    Blockly.Msg.WORKSPACE_COMMENT_DEFAULT_TEXT = cs ? "Napiš komentář…" : "Write a comment…";
    Blockly.Msg.COMMENT_PLACEHOLDER = Blockly.Msg.WORKSPACE_COMMENT_DEFAULT_TEXT;
  };
  localizeComments();
  document.addEventListener("shieldio-lang-change", localizeComments);
  const workspace = Blockly.inject(container, {
    toolbox: window.SHIELDIO_TOOLBOX,
    media: "/assets/vendor/blockly-13.2.1/media/",
    renderer: "zelos",
    plugins: {metricsManager: ShieldioMetrics, flyoutsVerticalToolbox: ShieldioFlyout},
    theme: buildShieldioTheme(isDarkNow),
    trashcan: true,
    zoom: { controls: true, wheel: true, startScale: 0.95, minScale: 0.005, maxScale: 2, scaleSpeed: 1.1 },
    move: {scrollbars:true,drag:true,wheel:true},
    grid: { spacing: 22, length: 2, colour: isDarkNow ? "#30343b" : "#e5e5ea", snap: true },
  });

  // Blockly's auto-close flyout is not a delete target. Extend the native
  // toolbox delete area over its visible palette; keep native deletion,
  // sound, connection handling and grouped undo rather than disposing manually.
  const deleteToolbox = workspace.getToolbox?.();
  if (deleteToolbox?.getClientRect) {
    const nativeRect = deleteToolbox.getClientRect.bind(deleteToolbox);
    deleteToolbox.getClientRect = () => {
      const rect = nativeRect();
      const flyout = deleteToolbox.getFlyout?.();
      if (rect && flyout?.isVisible?.() && Number.isFinite(flyout.getWidth())) {
        rect.right += flyout.getWidth();
      }
      return rect;
    };
  }
  const undoBtn = document.getElementById("undoBlocksBtn");
  const redoBtn = document.getElementById("redoBlocksBtn");
  function paintHistory() {
    const en = document.documentElement.lang === "en";
    if (undoBtn) {
      undoBtn.disabled = !(workspace.getUndoStack?.().length);
      undoBtn.setAttribute("aria-label",en ? "Undo" : "Zpět");
      undoBtn.title = en ? "Undo (Ctrl/Cmd+Z)" : "Krok zpět (Ctrl/Cmd+Z)";
    }
    if (redoBtn) {
      redoBtn.disabled = !(workspace.getRedoStack?.().length);
      redoBtn.setAttribute("aria-label",en ? "Redo" : "Znovu");
      redoBtn.title = en ? "Redo (Ctrl/Cmd+Shift+Z)" : "Obnovit krok (Ctrl/Cmd+Shift+Z)";
    }
  }
  undoBtn?.addEventListener("click",()=>{workspace.undo(false);paintHistory();});
  redoBtn?.addEventListener("click",()=>{workspace.undo(true);paintHistory();});
  workspace.addChangeListener(paintHistory);
  document.addEventListener("shieldio-lang-change",paintHistory);
  paintHistory();

  // Avoid starting Blockly's keyboard duplicate/move mode with an ordinary D.
  // Tab, arrows and explicit Ctrl/Cmd+D still provide keyboard access.
  const shortcuts = Blockly.ShortcutRegistry.registry;
  shortcuts.removeKeyMapping("68", "duplicate");
  shortcuts.addKeyMapping("Control+68", "duplicate", true);
  shortcuts.addKeyMapping("Meta+68", "duplicate", true);

  // Context actions own their snapshot: a menu/focus change must not erase
  // it. Native keyboard clipboard integration is optional, not a prerequisite.
  const menuRegistry=Blockly.ContextMenuRegistry?.registry;
  const scopeType=Blockly.ContextMenuRegistry?.ScopeType;
  const nativeCopyData=Blockly.BlockSvg.prototype.toCopyData;
  Blockly.BlockSvg.prototype.toCopyData=function(includeNext) {
    return nativeCopyData.call(this,this.workspace===workspace ? true : includeNext);
  };
  let contextCopy=null;
  const contextStatus=document.getElementById("copyBlocksStatus");
  function contextFeedback(cs,en){
    if(contextStatus)contextStatus.textContent=document.documentElement.lang==="en"?en:cs;
  }
  if(menuRegistry && scopeType) {
    const copyable=scope=>scope.block?.workspace===workspace && !scope.block.isInFlyout && !scope.block.isShadow();
    function copyBlock(block, includeNext) {
      const state=Blockly.serialization.blocks.save(block,{
        addCoordinates:true,addInputBlocks:true,addNextBlocks:includeNext,saveIds:false
      });
      if(!state)return;
      if(!includeNext)delete state.next;
      contextCopy=structuredClone(state);
      contextFeedback("Blok zkopírován.","Block copied.");
      const native=Blockly.clipboard;
      const data=block.toCopyData?.(includeNext);
      if(data&&native?.setLastCopiedData){
        native.setLastCopiedData({...data,blockState:structuredClone(state)});
        native.setLastCopiedWorkspace?.(workspace);
        native.setLastCopiedLocation?.(block.getRelativeToSurfaceXY());
      }
    }
    menuRegistry.register({
      id:"shieldioCopyBlock",scopeType:scopeType.BLOCK,weight:0.9,
      displayText:()=>document.documentElement.lang==="en"?"Copy block":"Kopírovat blok",
      preconditionFn:scope=>copyable(scope)?"enabled":"hidden",
      callback:scope=>copyBlock(scope.block,true)
    });
    menuRegistry.register({
      id:"shieldioCopyStack",scopeType:scopeType.BLOCK,weight:1.1,
      displayText:()=>document.documentElement.lang==="en"?"Copy blocks":"Kopírovat bloky",
      preconditionFn:scope=>copyable(scope)&&scope.block.getNextBlock()?"enabled":"hidden",
      callback:scope=>{copyBlock(scope.block,true);contextFeedback("Sestava zkopírována.","Stack copied.");}
    });
    for(const [id,type] of [["shieldioPasteWorkspace",scopeType.WORKSPACE],["shieldioPasteBlock",scopeType.BLOCK]]){
      menuRegistry.register({
        id,scopeType:type,weight:1.2,
        displayText:()=>document.documentElement.lang==="en"?"Paste blocks":"Vložit bloky",
        preconditionFn:scope=>(scope.block?.workspace||scope.workspace)!==workspace?"hidden":contextCopy?"enabled":"disabled",
        callback:(scope,openEvent,selectEvent,location)=>{
          if(!contextCopy)return;
          const state=structuredClone(contextCopy);
          const point=location&&Blockly.utils.svgMath?.screenToWsCoordinates
            ?Blockly.utils.svgMath.screenToWsCoordinates(workspace,location):undefined;
          state.x=point?.x??((Number(state.x)||0)+32);
          state.y=point?.y??((Number(state.y)||0)+32);
          const counts={};
          function count(node){if(!node)return;counts[node.type]=(counts[node.type]||0)+1;
            for(const input of Object.values(node.inputs||{}))count(input.block||input.shadow);
            count(node.next?.block);
          }
          count(state);
          if(workspace.isCapacityAvailable && !workspace.isCapacityAvailable(counts))return;
          const group=Blockly.Events.getGroup();
          Blockly.Events.setGroup(group||true);
          try {
            const inserted=Blockly.serialization.blocks.append(state,workspace,{recordUndo:true});
            if(!inserted)throw Error("No block pasted");
            contextFeedback("Bloky vloženy.","Blocks pasted.");
          } catch(error) {
            contextFeedback("Vložení se nezdařilo.","Paste failed.");
            console.error("Shieldio context paste",error);
          } finally {Blockly.Events.setGroup(group||false);}
        }
      });
    }
  }

  // Native Blockly handles wheel panning and Ctrl/Cmd+wheel zoom on its SVG.
  // Catch wheel events on surrounding editor surfaces too, so the browser
  // cannot scroll the page away from the editor's toolbar.
  container.addEventListener("wheel", event => {
    if (event.defaultPrevented) return;
    if (event.target.closest?.("textarea, input, select, [contenteditable=true]")) return;
    const toolbox = event.target.closest?.(".blocklyToolboxDiv, .blocklyToolbox");
    if (toolbox) {
      // Preserve the category list's own scroll and prevent scroll chaining.
      const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? toolbox.clientHeight : 1;
      toolbox.scrollTop += event.deltaY * unit;
      event.preventDefault();
      return;
    }
    if (event.target.closest?.(".blocklyFlyout")) {
      event.preventDefault();
      return;
    }
    if (typeof workspace.scroll !== "function") return;
    const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? container.clientHeight : 1;
    const dx = event.deltaX * unit, dy = event.deltaY * unit;
    if (event.ctrlKey || event.metaKey) {
      const point = workspace.getParentSvg().createSVGPoint();
      point.x = event.clientX; point.y = event.clientY;
      const local = point.matrixTransform(workspace.getParentSvg().getScreenCTM().inverse());
      workspace.zoom(local.x, local.y, -dy / 50);
    } else {
      workspace.scroll(workspace.scrollX - (event.shiftKey && !dx ? dy : dx),
        workspace.scrollY - (event.shiftKey && !dx ? 0 : dy));
    }
    event.preventDefault();
  }, {passive:false});

  // Keep the selected category open while assembling a program. Suppress only
  // the toolbox's automatic dismissal; native click-to-insert, drag creation,
  // popup dismissal and the reserved workspace metrics still use autoClose.
  // Clicking the selected category again (or selecting another) remains native.
  for (const component of [workspace.getToolbox?.(), workspace.getFlyout?.()]) {
    if (!component?.autoHide) continue;
    const nativeAutoHide = component.autoHide.bind(component);
    component.autoHide = () => nativeAutoHide(true);
  }

  // A real modal replaces Blockly's native prompt.
  const variableDialog = document.getElementById("variableDialog");
  const variableForm = document.getElementById("variableForm");
  const variableInput = document.getElementById("variableInput");
  let variableCallback = null;
  if (Blockly.dialog?.setPrompt && variableDialog?.showModal) {
    Blockly.dialog.setPrompt((message, defaultValue, callback) => {
      if (variableDialog.open) { callback(null); return; }
      document.getElementById("variableTitle").textContent = message;
      variableInput.value = defaultValue || "";
      variableCallback = callback;
      variableDialog.showModal();
      variableInput.focus(); variableInput.select();
    });
    const finishVariable = value => {
      const cb = variableCallback; variableCallback = null;
      variableDialog.close(); cb?.(value);
    };
    variableForm.addEventListener("submit", event => {event.preventDefault();finishVariable(variableInput.value);});
    document.getElementById("variableCancel").addEventListener("click",()=>finishVariable(null));
    variableDialog.addEventListener("cancel",event=>{event.preventDefault();finishVariable(null);});
    variableDialog.addEventListener("close",()=>{const cb=variableCallback;variableCallback=null;cb?.(null);});
  }

  // Pull a getter from the variable dropdown or handle without moving the original setter.
  // A short click on the dropdown still opens the native variable menu.
  let variableDrag = null;
  const workspacePoint = event => {
    const matrix = workspace.getCanvas().getScreenCTM();
    if (!matrix) return null;
    const p = workspace.getParentSvg().createSVGPoint();p.x=event.clientX;p.y=event.clientY;
    return p.matrixTransform(matrix.inverse());
  };
  container.addEventListener("pointerdown",event=>{
    if(event.button!==0 || !workspace.getCanvas || variableDrag) return;
    const root=event.target.closest?.("[data-id]");
    const owner=root && workspace.getBlockById(root.getAttribute("data-id"));
    if(!owner || owner.isInFlyout || !["variables_set","math_change"].includes(owner.type)) return;
    const field=owner.getField("VAR");
    const handle=owner.getField("SHIELDIO_VARIABLE_HANDLE")?.getSvgRoot?.();
    const fromDropdown=field?.getSvgRoot?.()?.contains(event.target);
    if(!fromDropdown && !handle?.contains(event.target)) return;
    if(!field?.getValue()) return;
    event.preventDefault();event.stopImmediatePropagation();
    variableDrag={id:event.pointerId,owner,field,fromDropdown,startX:event.clientX,startY:event.clientY,block:null};
    Blockly.Tooltip.hide();
  },true);
  document.addEventListener("pointermove",event=>{
    const d=variableDrag;if(!d || d.id!==event.pointerId)return;
    const p=workspacePoint(event);if(!p)return;
    event.preventDefault();event.stopImmediatePropagation();
    if(!d.block && Math.hypot(event.clientX-d.startX,event.clientY-d.startY)>=5){
      d.group=Blockly.Events.getGroup();Blockly.Events.setGroup(true);
      d.block=Blockly.serialization.blocks.append({type:"variables_get",fields:{VAR:{id:d.owner.getFieldValue("VAR")}}},workspace);
      d.block.select?.();
    }
    if(d.block){const at=d.block.getRelativeToSurfaceXY();d.block.moveBy(p.x-12-at.x,p.y-12-at.y);}
  },true);
  const endVariableDrag=(event,cancel=false)=>{
    const d=variableDrag;if(!d || d.id!==event.pointerId)return;
    variableDrag=null;
    event.preventDefault();event.stopImmediatePropagation();
    if(!d.block){
      if(!cancel && d.fromDropdown && Math.hypot(event.clientX-d.startX,event.clientY-d.startY)<5 && !d.owner.isDisposed?.()) {
        workspace.hideChaff(true);
        d.field.showEditor(event);
      }
      return;
    }
    try {
      if(cancel){d.block.dispose(false);return;}
      const connection=d.block.outputConnection;
      const near=connection?.closest?.(Blockly.config?.snapRadius || 28,new Blockly.utils.Coordinate(0,0))?.connection;
      if(near && near.getSourceBlock()!==d.block && (!near.targetBlock() || near.targetBlock().isShadow()) && workspace.connectionChecker.doTypeChecks(connection,near)) connection.connect(near);
    } finally {Blockly.Events.setGroup(d.group || false);}
  };
  document.addEventListener("pointerup",event=>endVariableDrag(event),true);
  document.addEventListener("pointercancel",event=>endVariableDrag(event,true),true);

  // Use Blockly's native comment size API instead of stretching its textarea with CSS.
  // Existing projects may contain very wide, nearly collapsed comment bubbles.
  const commentIconProto = Blockly.icons?.CommentIcon?.prototype;
  if (commentIconProto?.setBubbleVisible) {
    const nativeVisibility = commentIconProto.setBubbleVisible;
    commentIconProto.setBubbleVisible = async function(visible) {
      if (visible) {
        const size = this.getBubbleSize?.();
        if (!size || size.width > 340 || size.width < 190 || size.height < 95 || size.height > 260) {
          this.setBubbleSize(new Blockly.utils.Size(240, 132));
        }
      }
      const result = await nativeVisibility.call(this, visible);
      if (visible) {
        const dark = document.documentElement.dataset.theme === "dark";
        this.getBubble?.()?.setColour?.(dark ? "#282d35" : "#f7f8fa");
        Blockly.Tooltip.hide();
      }
      return result;
    };
  }
  // Blockly's SVG comment bubble can otherwise inherit a parent block's tooltip.
  // Keep the editable comment localized without modifying saved comment text.
  const updateCommentInputs = () => {
    container.querySelectorAll?.(".blocklyBubbleCanvas textarea, .blocklyComment textarea")?.forEach(field => {
      const placeholder = document.documentElement.lang === "en" ? "Write a comment…" : "Napiš komentář…";
      if (field.placeholder !== placeholder) field.placeholder = placeholder;
      if (field.getAttribute("aria-label") !== placeholder) field.setAttribute("aria-label", placeholder);
    });
  };
  if (typeof MutationObserver !== "undefined" && container.querySelectorAll) new MutationObserver(updateCommentInputs).observe(container, {childList:true, subtree:true});
  document.addEventListener("shieldio-lang-change", updateCommentInputs);
  container.addEventListener("pointerdown", event => {
    if (event.target.closest?.(".blocklyIconGroup, .blocklyBubbleCanvas")) Blockly.Tooltip.hide();
  }, true);

  // A dropdown in the palette is an editor, not a request to create a block.
  // Blockly normally disables field interaction in an auto-closing category flyout.
  const clickableInFlyout = Blockly.Field.prototype.isClickableInFlyout;
  for (const FieldType of [Blockly.FieldDropdown, Blockly.FieldTextInput, Blockly.FieldNumber]) {
    if (!FieldType?.prototype) continue;
    const nativeClickable = FieldType.prototype.isClickableInFlyout || clickableInFlyout;
    FieldType.prototype.isClickableInFlyout = function(autoClosingFlyout) {
      if (this.getSourceBlock()?.workspace === workspace.getFlyout?.()?.getWorkspace()) return true;
      return nativeClickable.call(this, autoClosingFlyout);
    };
  }

  // A click adds a block to a free, visible position. Dragging still follows the
  // native pointer path. The source palette can have a different scale.
  let palettePointer = null, paletteClick = null;
  container.addEventListener("pointerdown", event => {
    paletteClick = null;
    palettePointer = event.button === 0 && event.target.closest?.(".blocklyFlyout")
      ? {id:event.pointerId,x:event.clientX,y:event.clientY} : null;
  }, true);
  document.addEventListener("pointerup", event => {
    const start = palettePointer; palettePointer = null;
    if (!start || start.id !== event.pointerId ||
        Math.hypot(event.clientX-start.x,event.clientY-start.y) > 5) return;
    const token = {};
    paletteClick = token;
    setTimeout(() => { if (paletteClick === token) paletteClick = null; }, 250);
  }, true);
  document.addEventListener("pointercancel", () => { palettePointer=null; paletteClick=null; }, true);

  function placeClickedBlock(event, blocks) {
    if (!paletteClick) return;
    const block = blocks.find(b=>!b.getParent() && !b.isShadow());
    if (!block) return;
    paletteClick = null;
    const view = workspace.getMetricsManager().getViewMetrics(true);
    const padding=24/workspace.scale, size=block.getHeightWidth();
    const left=view.left+padding, top=view.top+padding;
    const right=view.left+view.width-padding, bottom=view.top+view.height-padding;
    const others=workspace.getTopBlocks(false).filter(b=>b!==block).map(b=>b.getBoundingRectangle());
    let best=null;
    for(let y=top;y<=Math.max(top,bottom-size.height);y+=Math.max(28,size.height+padding)) {
      for(let x=left;x<=Math.max(left,right-size.width);x+=Math.max(40,size.width+padding)) {
        if (others.every(r=>x+size.width+padding<=r.left || x>=r.right+padding ||
          y+size.height+padding<=r.top || y>=r.bottom+padding)) { best={x,y};break; }
      }
      if(best)break;
    }
    // A crowded view may have no empty rectangle; keep the new block visible anyway.
    if(!best) best={x:Math.max(left,right-size.width),y:Math.max(top,bottom-size.height)};
    const at=block.getRelativeToSurfaceXY();
    const oldGroup=Blockly.Events.getGroup();
    Blockly.Events.setGroup(event.group || true);
    try { block.moveBy(best.x-at.x,best.y-at.y); }
    finally { Blockly.Events.setGroup(oldGroup || false); }
  }

  // Blockly 13.2.1 already handles healing, drag event grouping and cancellation.
  // Add Shift to that decision for statement blocks in this workspace only.
  // In particular, do not heal value inputs: their nested expression must travel.
  const dragPrototype = Blockly.dragging.BlockDragStrategy.prototype;
  const shouldHealStack = dragPrototype.shouldHealStack;
  dragPrototype.shouldHealStack = function(event) {
    if (this.block.workspace === workspace && typeof PointerEvent !== "undefined" &&
        event instanceof PointerEvent && event.shiftKey && this.block.previousConnection) return true;
    return shouldHealStack.call(this, event);
  };

  // Pinned Blockly 13.2.1: native snapping measures connection-to-connection.
  // Also consider the pointer over an input, independent of the grab offset.
  const nativeDrag = dragPrototype.drag;
  dragPrototype.drag = function(location, event) {
    this.shieldioPointer = event;
    return nativeDrag.call(this, location, event);
  };
  const nativeClosest = dragPrototype.getClosestCandidate;
  dragPrototype.getClosestCandidate = function(block, delta) {
    const native = nativeClosest.call(this, block, delta);
    const event = this.shieldioPointer;
    if (block.workspace !== workspace || !block.outputConnection || !event ||
        !Number.isFinite(event.clientX)) return native;
    const point = workspacePoint(event);
    if (!point) return native;
    const local = block.outputConnection;
    // Reuse Blockly's checker and connection database, including cycle checks.
    const atPointer = new Blockly.utils.Coordinate(point.x-local.x, point.y-local.y);
    const near = local.closest(this.getSearchRadius(), atPointer);
    if (near.connection) return {local,neighbour:near.connection,distance:near.radius};
    for (const owner of workspace.getAllBlocks(false)) {
      if (owner.getRootBlock() === block) continue;
      for (const input of owner.inputList) {
        const connection=input.connection, target=connection?.targetBlock();
        if (connection?.type !== Blockly.INPUT_VALUE || !target?.isShadow()) continue;
        const bounds=target.getSvgRoot()?.getBoundingClientRect();
        if (bounds && event.clientX>=bounds.left && event.clientX<=bounds.right &&
            event.clientY>=bounds.top && event.clientY<=bounds.bottom &&
            workspace.connectionChecker.canConnect(local,connection,true,Infinity))
          return {local,neighbour:connection,distance:0};
      }
    }
    return native;
  };
  // A forever block has no next connector: the displaced stack belongs in its
  // body. Native previews, connect events and undo all use this same resolver.
  const nativeOrphan = Blockly.Connection.getConnectionForOrphanedConnection;
  Blockly.Connection.getConnectionForOrphanedConnection = function(block, orphan) {
    const normal = nativeOrphan.call(this, block, orphan);
    if (normal || block.workspace !== workspace || block.type !== "shieldio_loop" ||
        orphan.type !== Blockly.PREVIOUS_STATEMENT) return normal;
    let body=block.getInput("LOOP").connection;
    while (body.targetBlock()?.nextConnection) body=body.targetBlock().nextConnection;
    if (body.isConnected()) return null;
    return workspace.connectionChecker.canConnect(orphan,body,false) ? body : null;
  };

  const nativeDragCheck = workspace.connectionChecker.doDragChecks.bind(workspace.connectionChecker);
  workspace.connectionChecker.doDragChecks = (local, neighbour, distance) => {
    const block=local.getSourceBlock(), owner=neighbour.getSourceBlock();
    if (block.type==="shieldio_loop" && local===block.previousConnection && neighbour.type===Blockly.NEXT_STATEMENT) {
      for (let b=owner; b.getParent(); b=b.getParent())
        if (b.getParent().getNextBlock()!==b) return false;
      for (let b=neighbour.targetBlock(); b; b=b.getNextBlock())
        if (b.type==="shieldio_loop") return false;
    }
    if (nativeDragCheck(local,neighbour,distance)) return true;
    if (block.type!=="shieldio_loop" || local!==block.previousConnection ||
        neighbour.type!==Blockly.NEXT_STATEMENT || !neighbour.targetBlock()?.isMovable() ||
        owner.getRootBlock()===block || local.distanceFrom(neighbour)>distance) return false;
    // Forever is allowed only on an entry chain, never inside another body.
    for (let b=owner; b.getParent(); b=b.getParent())
      if (b.getParent().getNextBlock()!==b) return false;
    return workspace.connectionChecker.canConnect(local,neighbour,false) &&
      !!Blockly.Connection.getConnectionForOrphanedConnection(block,neighbour.targetBlock().previousConnection);
  };

  window.addEventListener("shieldio:theme-change", (e) => {
    workspace.setTheme(buildShieldioTheme(e.detail.theme === "dark"));
  });

  // Seed candidates only. Stored/imported workspaces retain their connections.
  const setupBlock = workspace.newBlock("shieldio_setup");
  setupBlock.initSvg();
  setupBlock.render();
  setupBlock.moveBy(30, 30);

  const loopBlock = workspace.newBlock("shieldio_loop");
  loopBlock.initSvg();
  loopBlock.render();
  setupBlock.nextConnection.connect(loopBlock.previousConnection);

  // ---------- project presets ----------
  // a guide can link here with ?preset=<id> to drop the visitor straight into a
  // working starter program for that specific project, instead of a blank canvas
  const presetNumber = value => ({type:"math_number",fields:{NUM:value}});
  const presetCompare = (operator,limit) => ({type:"logic_compare",fields:{OP:operator},inputs:{A:{block:{type:"shieldio_distance"}},B:{shadow:presetNumber(limit)}}});
  const presetMath = (operator, left, right) => ({
    type: "math_arithmetic", fields: {OP: operator}, inputs: {A: {block: left}, B: {block: right}},
  });
  const presetWait = seconds => ({
    type: "shieldio_wait_seconds", inputs: {SECONDS: {shadow: presetNumber(seconds)}},
  });
  function upgradeDisplayBlocks(state) {
    if (!state || typeof state !== "object") return state;
    // Pre-rc.9 projects used a C-shaped startup block. Preserve its entire
    // statement chain and IDs by moving the serialized connection below the hat.
    if (state.type === "shieldio_setup" && state.inputs?.SETUP) {
      const legacy=state.inputs.SETUP;
      if(legacy.block){
        if(state.next?.block)throw Error("Conflicting startup connections");
        state.next={block:legacy.block};
      }
      delete state.inputs.SETUP;
      if(!Object.keys(state.inputs).length)delete state.inputs;
    }
    if (state.type === "shieldio_oled_text" || state.type === "shieldio_oled_text_at") {
      const text = typeof state.fields?.TEXT === "string" ? state.fields.TEXT : "Ahoj!";
      state.type = state.type === "shieldio_oled_text" ? "shieldio_oled_print" : "shieldio_oled_value_at";
      state.inputs = {...state.inputs,TEXT:{shadow:{type:"text",fields:{TEXT:text}}}};
      if (state.fields) { delete state.fields.TEXT; if (!Object.keys(state.fields).length) delete state.fields; }
    }
    for (const child of Object.values(state)) if (child && typeof child === "object") upgradeDisplayBlocks(child);
    return state;
  }
  function presetBlock(ws, state) {
    const block = Blockly.serialization.blocks.append(upgradeDisplayBlocks(state), ws);
    return block;
  }
  const PRESETS = {
    zviratko(ws, loop) {
      const face = (animal,mood) => ({type:"shieldio_oled_face",fields:{ANIMAL:animal,MOOD:mood,BLINK:"false"}});
      const decision = presetBlock(ws,{type:"shieldio_if_else",inputs:{
        IF0:{block:{type:"shieldio_button",fields:{BTN:"BUTTON2"}}},
        DO0:{block:face("Dog","Surprised")},
        ELSE:{block:{type:"shieldio_if_else",inputs:{
          IF0:{block:{type:"shieldio_button",fields:{BTN:"BUTTON1"}}},
          DO0:{block:face("Cat","Happy")},ELSE:{block:face("Cat","Sleepy")}
        }}}
      },next:{block:{type:"shieldio_wait_seconds",inputs:{SECONDS:{shadow:presetNumber(0.1)}}}}});
      loop.getInput("LOOP").connection.connect(decision.previousConnection);
    },
    pole(ws) {
      const label = document.documentElement.lang === "en" ? "values" : "hodnoty";
      const array = ws.getVariableMap().createVariable(label, "shieldio_array");
      const fields = {VAR:{id:array.getId()}};
      const items = [2, 4, 9].map((number, index) => ({type:"shieldio_array_set",fields,inputs:{
        INDEX:{shadow:presetNumber(index + 1)},VALUE:{shadow:presetNumber(number)},
      }}));
      const mean = {type:"shieldio_array_summary",fields:{...fields,OP:"MEAN"}};
      let next = {type:"shieldio_oled_print",inputs:{TEXT:{block:mean}}};
      for (const item of items.reverse()) next = {...item,next:{block:next}};
      const init = presetBlock(ws, {type:"shieldio_array_define",fields:{...fields,LENGTH:3},next:{block:next}});
      setupBlock.nextConnection.connect(init.previousConnection);
    },
    kostka(ws, loop) {
      const en = document.documentElement.lang === "en";
      const name = en ? "Roll a die" : "Hod kostkou";
      presetBlock(ws, {type:"procedures_defreturn",fields:{NAME:name},inputs:{
        RETURN:{block:{type:"math_random_int",inputs:{FROM:{shadow:presetNumber(1)},TO:{shadow:presetNumber(6)}}}},
      }});
      const prompt = presetBlock(ws, {type:"shieldio_oled_text",fields:{TEXT:en ? "B1: Roll the die" : "B1: Hod kostkou"}});
      setupBlock.nextConnection.connect(prompt.previousConnection);
      const isPressed = {type:"shieldio_button",fields:{BTN:"BUTTON1"}};
      const showRoll = {type:"shieldio_oled_print",inputs:{TEXT:{block:{type:"procedures_callreturn",extraState:{name}}}}};
      const waitForRelease = {type:"controls_whileUntil",fields:{MODE:"WHILE"},inputs:{
        BOOL:{block:isPressed},DO:{block:{type:"shieldio_wait_seconds",inputs:{SECONDS:{shadow:presetNumber(0.02)}}}},
      }};
      const roll = presetBlock(ws, {type:"shieldio_if",inputs:{
        IF0:{block:isPressed},DO0:{block:{...showRoll,next:{block:waitForRelease}}},
      }});
      loop.getInput("LOOP").connection.connect(roll.previousConnection);
    },
    morzeovka(ws, loop) {
      const chain = (...states) => states.reduceRight((next, state) =>
        next ? {...state,next:{block:next}} : state, null);
      const wait = seconds => ({type:"shieldio_wait_seconds",inputs:{SECONDS:{shadow:presetNumber(seconds)}}});
      const show = text => ({type:"shieldio_oled_text",fields:{TEXT:text}});
      const led = state => ({type:"shieldio_led",fields:{COLOR:"LED_GREEN",STATE:state}});
      const isPressed = {type:"shieldio_button",fields:{BTN:"BUTTON1"}};
      const letter = seconds => ({type:"controls_repeat_ext",inputs:{
        TIMES:{shadow:presetNumber(3)},DO:{block:chain(
          led("HIGH"),
          {type:"shieldio_buzzer_seconds",inputs:{FREQ:{shadow:presetNumber(660)},SECONDS:{shadow:presetNumber(seconds)}}},
          wait(seconds), led("LOW"), wait(0.12),
        )},
      }});
      // In the first classroom lesson SOS must work on RED even without OLED.
      const withDisplay = new URLSearchParams(location.search).get("lesson") !== "first";
      if (withDisplay) {
        const prompt = presetBlock(ws, show("B1: SOS"));
        setupBlock.nextConnection.connect(prompt.previousConnection);
      }
      const release = {type:"controls_whileUntil",fields:{MODE:"WHILE"},inputs:{BOOL:{block:isPressed},DO:{block:wait(0.02)}}};
      const transmission = presetBlock(ws, {type:"shieldio_if",inputs:{
        IF0:{block:isPressed},
        DO0:{block:chain(...(withDisplay ? [show("SOS")] : []), letter(0.12), wait(0.24), letter(0.36), wait(0.24), letter(0.12), release, ...(withDisplay ? [show("B1: SOS")] : []))},
      }});
      loop.getInput("LOOP").connection.connect(transmission.previousConnection);
    },
    kviz(ws, loop) {
      const text = value => ({type:"shieldio_oled_text",fields:{TEXT:value}});
      const button = id => ({type:"shieldio_button",fields:{BTN:id}});
      const question = presetBlock(ws, text("A nebo B?"));
      setupBlock.nextConnection.connect(question.previousConnection);
      const choices = presetBlock(ws, {type:"shieldio_if_elseif_else",inputs:{
        IF0:{block:button("BUTTON1")}, DO0:{block:text("Volba A")},
        IF1:{block:button("BUTTON2")}, DO1:{block:text("Volba B")}
      }});
      loop.getInput("LOOP").connection.connect(choices.previousConnection);
    },
    blikani(ws, loop) {
      let previous = null;
      for (const [type,state] of [["shieldio_led","HIGH"],["shieldio_wait_seconds"],["shieldio_led","LOW"],["shieldio_wait_seconds"]]) {
        const block = ws.newBlock(type);block.initSvg();
        if (type === "shieldio_led") {block.setFieldValue("LED_GREEN","COLOR");block.setFieldValue(state,"STATE");}
        else block.getInput("SECONDS").connection.setShadowState(presetNumber(0.5));
        block.render();
        (previous ? previous.nextConnection : loop.getInput("LOOP").connection).connect(block.previousConnection);
        previous=block;
      }
    },
    tlacitko_led(ws, loop) {
      const led = state => ({type:"shieldio_led",fields:{COLOR:"LED_GREEN",STATE:state}});
      const decision = presetBlock(ws, {type:"shieldio_if_else",inputs:{
        IF0:{block:{type:"shieldio_button",fields:{BTN:"BUTTON1"}}},
        DO0:{block:led("HIGH")}, ELSE:{block:led("LOW")}
      }});
      loop.getInput("LOOP").connection.connect(decision.previousConnection);
    },
    diagnostika_ultrazvuku(ws, loop) {
      const led = (color,state,next) => ({type:"shieldio_led",fields:{COLOR:color,STATE:state},...(next?{next:{block:next}}:{})});
      const both = (red,green) => led("LED_RED",red,led("LED_GREEN",green));
      const decision = presetBlock(ws, {type:"shieldio_if_else",inputs:{
        IF0:{block:{type:"shieldio_distance_valid"}},
        DO0:{block:{type:"shieldio_if_else",inputs:{
          IF0:{block:presetCompare("LT",15)}, DO0:{block:both("HIGH","LOW")}, ELSE:{block:both("LOW","HIGH")}
        }}}, ELSE:{block:both("LOW","LOW")}
      },next:{block:presetWait(0.1)}});
      loop.getInput("LOOP").connection.connect(decision.previousConnection);
    },
    zavora(ws, loop) {
      const init = presetBlock(ws, {type:"shieldio_servo", inputs:{ANGLE:{shadow:presetNumber(0)}}});
      setupBlock.nextConnection.connect(init.previousConnection);
      const decision = presetBlock(ws, {type:"shieldio_if", inputs:{
        IF0:{block:{type:"shieldio_distance_valid"}},
        DO0:{block:{type:"shieldio_if_else", inputs:{
          IF0:{block:presetCompare("LT",15)},
          DO0:{block:{type:"shieldio_servo",inputs:{ANGLE:{shadow:presetNumber(90)}}}},
          ELSE:{block:{type:"shieldio_servo",inputs:{ANGLE:{shadow:presetNumber(0)}}}}
        }}}
      }, next:{block:{type:"shieldio_wait_seconds",inputs:{SECONDS:{shadow:presetNumber(0.06)}}}}});
      loop.getInput("LOOP").connection.connect(decision.previousConnection);
    },
    casovac(ws, loop) {
      const en = document.documentElement.lang === "en";
      const start = ws.getVariableMap().createVariable(en ? "Start time" : "Čas začátku");
      const fields = {VAR: {id: start.getId()}};
      const readStart = {type: "variables_get", fields};
      const saveStart = value => ({type: "variables_set", fields, inputs: {VALUE: {block: value}}});
      const time = {type: "arduino_millis"};
      const isIdle = {type: "logic_compare", fields: {OP: "LT"}, inputs: {
        A: {block: readStart}, B: {shadow: presetNumber(0)},
      }};
      const isNear = {type: "logic_operation", fields: {OP: "AND"}, inputs: {
        A: {block: {type: "shieldio_distance_valid"}}, B: {block: presetCompare("LT", 15)},
      }};
      const elapsed = presetMath("DIVIDE", presetMath("MINUS", time, readStart), presetNumber(1000));
      const init = presetBlock(ws, {...saveStart(presetNumber(-1)), next: {block: {
        type: "shieldio_oled_text", fields: {TEXT: en ? "Move hand closer" : "Pribliz ruku"},
      }}});
      setupBlock.nextConnection.connect(init.previousConnection);
      const decision = presetBlock(ws, {
        type: "shieldio_if_else", inputs: {
          IF0: {block: isNear},
          DO0: {block: {type: "shieldio_if", inputs: {IF0: {block: isIdle}, DO0: {block: saveStart(time)}},
            next: {block: {type: "shieldio_oled_print", inputs: {TEXT: {block: elapsed}}}}}},
          ELSE: {block: saveStart(presetNumber(-1))},
        },
        next: {block: presetWait(0.1)},
      });
      loop.getInput("LOOP").connection.connect(decision.previousConnection);
    },
    theremin(ws, loop) {
      const inRange = {type: "logic_operation", fields: {OP: "AND"}, inputs: {
        A: {block: presetCompare("GTE", 5)}, B: {block: presetCompare("LTE", 40)},
      }};
      const frequency = presetMath("MINUS", presetNumber(1000),
        presetMath("MULTIPLY", presetNumber(15), {type: "shieldio_distance"}));
      const decision = presetBlock(ws, {
        type: "shieldio_if", inputs: {
          IF0: {block: inRange},
          DO0: {block: {type: "shieldio_buzzer_seconds", inputs: {
            FREQ: {block: frequency}, SECONDS: {shadow: presetNumber(0.06)},
          }}},
        },
        next: {block: presetWait(0.06)},
      });
      loop.getInput("LOOP").connection.connect(decision.previousConnection);
    },
    parkovani(ws, loop) {
      const led = (color,state,next) => ({type:"shieldio_led",fields:{COLOR:color,STATE:state},...(next?{next:{block:next}}:{})});
      const both = (red,green) => led("LED_RED",red,led("LED_GREEN",green));
      const decision = presetBlock(ws, {type:"shieldio_if_else",inputs:{
        IF0:{block:{type:"shieldio_distance_valid"}},
        DO0:{block:{type:"shieldio_oled_print",inputs:{TEXT:{block:{type:"shieldio_distance"}}},next:{block:{type:"shieldio_if_elseif_else",inputs:{
          IF0:{block:presetCompare("LT",15)}, DO0:{block:both("HIGH","LOW")},
          IF1:{block:presetCompare("LT",30)}, DO1:{block:both("LOW","HIGH")},
          ELSE:{block:both("LOW","LOW")}
        }}}}},
        ELSE:{block:{type:"shieldio_oled_text",fields:{TEXT:"Bez echa/No echo"},next:{block:both("LOW","LOW")}}}
      },next:{block:{type:"shieldio_wait_seconds",inputs:{SECONDS:{shadow:presetNumber(0.1)}}}}});
      loop.getInput("LOOP").connection.connect(decision.previousConnection);
    },
  };

  const entryParams = new URLSearchParams(location.search);
  const requestedPreset = entryParams.get("preset");
  const workId = window.SHIELDIO_CREATIVE_ENTRY?.id;
  // A first visit starts with something observable. Existing manual work keeps its own storage.
  let hasManualWork = false;
  if (!requestedPreset && !entryParams.has("example")) {
    try { hasManualWork = Boolean(JSON.parse(localStorage.getItem("shieldio-workspace-v1") || "null")?.workspace); } catch {}
  }
  const contextualStarter = entryParams.get("starter");
  let presetId = workId ? (["kviz", "zviratko", "morzeovka", "parkovani"].includes(contextualStarter) ? contextualStarter : null) : Object.hasOwn(PRESETS, requestedPreset) ? requestedPreset
    : !requestedPreset && !entryParams.has("example") && !entryParams.has("module") && !entryParams.has("profile") && !hasManualWork ? "blikani" : null;
  let workspaceStorageKey = "shieldio-workspace-v1" + (workId ? ":work:" + workId : presetId ? (entryParams.get("lesson") === "first" ? ":lesson:first:" : ":preset:") + presetId : "");
  if (presetId) {
    PRESETS[presetId](workspace, loopBlock);
    if (!loopBlock.getParent()) {
      let tail=setupBlock;
      while(tail.getNextBlock()) tail=tail.getNextBlock();
      tail.nextConnection.connect(loopBlock.previousConnection);
    }
    workspace.cleanUp();
  } else {
    setupBlock.nextConnection.connect(loopBlock.previousConnection);
  }

  const profileSelect = document.getElementById("blockProfileSelect");
  const moduleSelect = document.getElementById("moduleSelect");
  const advancedToggle = document.getElementById("advancedBlocksToggle");
  const proPreset = presetId === "pole" || presetId === "kostka" || presetId === "casovac";
  let experienceMode = proPreset ? "pro" : "simple";
  advancedToggle.checked = proPreset;
  let proSettings = {profile:"red", advanced:true};
  let requestPro = proPreset;

  const L = (cs, en) => document.documentElement.lang === "en" ? en : cs;
  const procedureDialog = document.getElementById("procedureDialog");
  const procedureForm = document.getElementById("procedureForm");
  const procedureName = document.getElementById("procedureName");
  const procedureResult = document.getElementById("procedureResult");
  const label = (text) => ({kind:"label", text});
  // Native variable flyout does not add a shadow to the setter.
  workspace.registerToolboxCategoryCallback?.("VARIABLE", target => {
    const vars = target.getVariableMap().getAllVariables().filter(v => v.getType() === "").sort((a,b) => a.name.localeCompare(b.name));
    const items = [{kind:"button", text:L("Vytvořit proměnnou","Create variable"), callbackKey:"SHIELDIO_CREATE_VARIABLE"}];
    if (!vars.length) return items;
    const field = v => ({VAR:{id:v.getId(),name:v.name,type:""}});
    items.push({kind:"block",type:"variables_set",fields:field(vars[0]),inputs:{VALUE:{shadow:{type:"math_number",fields:{NUM:0}}}}},
      {kind:"block",type:"math_change",fields:field(vars[0]),inputs:{DELTA:{shadow:{type:"math_number",fields:{NUM:1}}}}},
      ...vars.map(v=>({kind:"block",type:"variables_get",fields:field(v)})));
    return items;
  });
  workspace.registerButtonCallback?.("SHIELDIO_CREATE_VARIABLE", button => Blockly.Variables.createVariableButtonHandler(button.getTargetWorkspace()));
  workspace.registerToolboxCategoryCallback?.("SHIELDIO_PROCEDURES", target => {
    const nativeBlocks = Blockly.Procedures.flyoutCategory(target);
    const calls = nativeBlocks.filter(item =>
      item.type === "procedures_callnoreturn" || item.type === "procedures_callreturn");
    const items = [{
      kind:"button",
      text:L("Vytvořit vlastní blok", "Create a custom block"),
      callbackKey:"SHIELDIO_CREATE_PROCEDURE",
    }];
    if (calls.length) items.push(label(L("Použij v programu", "Use in your program")), ...calls);
    if (calls.length && advancedToggle.checked) {
      const earlyReturn = nativeBlocks.find(item => item.type === "procedures_ifreturn");
      if (earlyReturn) items.push(label(L("Uvnitř definice", "Inside a definition")), earlyReturn);
    }
    return items;
  });
  workspace.registerButtonCallback?.("SHIELDIO_CREATE_PROCEDURE", () => {
    procedureForm.reset();
    procedureName.setCustomValidity("");
    procedureDialog.showModal();
    procedureName.focus();
  });
  procedureName?.addEventListener("input", () => procedureName.setCustomValidity(""));
  document.getElementById("procedureCancel")?.addEventListener("click", () => procedureDialog.close());
  procedureForm?.addEventListener("submit", event => {
    event.preventDefault();
    const name = procedureName.value.trim().replace(/\s+/gu, " ");
    if (!name || Blockly.Procedures.getDefinition(name, workspace)) {
      procedureName.setCustomValidity(name
        ? L("Blok s tímto názvem už existuje.", "A block with that name already exists.")
        : L("Zadej název bloku.", "Enter a block name."));
      procedureName.reportValidity();
      return;
    }
    const type = procedureResult.value === "value" ? "procedures_defreturn" : "procedures_defnoreturn";
    const view = workspace.getMetricsManager().getViewMetrics(true);
    Blockly.Events.setGroup(true);
    try {
      const definition = workspace.newBlock(type);
      definition.setFieldValue(name, "NAME");
      definition.initSvg();
      definition.render();
      const existingBottom = workspace.getTopBlocks(false).reduce((bottom, block) =>
        block === definition ? bottom : Math.max(bottom, block.getBoundingRectangle().bottom), view.top);
      const top = existingBottom + 24;
      definition.moveBy(Math.round(view.left + 24), Math.round(top));
      if (top + definition.getHeightWidth().height > view.top + view.height) workspace.centerOnBlock(definition.id);
      definition.select();
    } finally {
      Blockly.Events.setGroup(false);
    }
    procedureDialog.close();
    // Blockly dispatches grouped creation and focus events asynchronously.
    // Reopen the category after those events have updated the workspace.
    requestAnimationFrame(() => {
      const toolbox = workspace.getToolbox();
      const category = toolbox?.getToolboxItemById("shieldio-custom-blocks");
      if (category && toolbox.getSelectedItem() !== category) toolbox.setSelectedItem(category);
      else toolbox?.refreshSelection();
    });
  });

  function updateToolbox() {
    if (experienceMode === "simple") {
      profileSelect.value = "red";
      advancedToggle.checked = false;
    } else proSettings = {profile:profileSelect.value === "universal" ? "universal" : "red", advanced:advancedToggle.checked};
    const profile = profileSelect.value || "red";
    // Categories already separate the modules; the old selector is compatibility metadata only.
    moduleSelect.value = "red";
    workspace.updateToolbox(window.SHIELDIO_CREATE_TOOLBOX({profile,module:"all",advanced:advancedToggle.checked,pro:experienceMode === "pro"}));
    document.getElementById("moduleField").hidden = true;
    Blockly.svgResize(workspace);
  }
  function restoreProjectSettings(checked) {
    proSettings = {profile:checked.profile,advanced:checked.advanced};
    const generator = window.SHIELDIO_ARDUINO_GENERATOR;
    if (checked.profile === "universal" || checked.advanced || workspace.getAllBlocks(false).some(block =>
      generator.isArrayBlock(block) || generator.isProcedureDefinition(block))) {
      experienceMode="pro";requestPro=true;
    }
    profileSelect.value = checked.profile;
    advancedToggle.checked = experienceMode === "pro";
    updateToolbox();
  }
  for (const control of [profileSelect,moduleSelect,advancedToggle]) control.addEventListener("change", updateToolbox);

  function fitWholeProgram() {
    // Close the flyout before measuring the usable workspace. A large imported
    // stack may require a scale far below the normal editing zoom.
    workspace.getToolbox?.()?.clearSelection?.();
    Blockly.svgResize(workspace);
    workspace.zoomToFit();
    if (typeof requestAnimationFrame === "function") requestAnimationFrame(() => {
      if (!container.clientWidth || !container.clientHeight) return;
      Blockly.svgResize(workspace);
      workspace.zoomToFit();
    });
  }
  document.getElementById("fitBlocksBtn").addEventListener("click", fitWholeProgram);
  document.getElementById("cleanupBlocksBtn")?.addEventListener("click", () => {
    // Keep every executable entry and definition; discard only detached work.
    // Deletions and layout share one undo group.
    if(workspace.isDragging?.())return;
    workspace.getToolbox?.()?.clearSelection?.();
    Blockly.svgResize(workspace);
    const allRoots=workspace.getTopBlocks(true);
    const generator=window.SHIELDIO_ARDUINO_GENERATOR;
    const roots=allRoots.filter(b=>["shieldio_setup","shieldio_loop"].includes(b.type) || generator.isProcedureDefinition(b));
    const discarded=allRoots.filter(b=>!roots.includes(b));
    if(!allRoots.length)return;
    const graph=()=>JSON.stringify(workspace.getAllBlocks(false).map(b=>[
      b.id,b.getParent()?.id||null,b.getNextBlock()?.id||null,
      b.inputList.map(input=>[input.name,input.connection?.targetBlock()?.id||null])
    ]).sort((a,b)=>a[0].localeCompare(b[0])));
    let originalGraph;
    const originalOrder=roots.map(b=>b.id).join("|");
    const snapshot=Blockly.serialization.workspaces.save(workspace);
    const view=workspace.getMetricsManager().getViewMetrics(true);
    const gap=44,startX=view.left+gap,startY=view.top+gap;
    const initial=roots.map(root=>({root,position:root.getRelativeToSurfaceXY(),bounds:root.getBoundingRectangle()}));
    const width=Math.max(view.width-2*gap,...initial.map(({bounds})=>bounds.right-bounds.left));
    let x=startX,y=startY,rowHeight=0;
    const oldGroup=Blockly.Events.getGroup();
    Blockly.Events.setGroup(oldGroup||true);
    try {
      for(const root of discarded) root.dispose(false);
      originalGraph=graph();
      for(const {root,bounds} of initial){
        const w=bounds.right-bounds.left,h=bounds.bottom-bounds.top;
        if(![w,h,x,y].every(Number.isFinite))throw Error("Invalid layout geometry");
        if(x>startX && x+w>startX+width){x=startX;y+=rowHeight+gap;rowHeight=0;}
        if(root.getParent())throw Error("Root changed during layout");
        const current=root.getBoundingRectangle();
        root.moveBy(x-current.left,y-current.top,["cleanup"]);
        x+=w+gap;rowHeight=Math.max(rowHeight,h);
      }
      // Coordinates influence getTopBlocks(true) and thus execution order.
      // If a wide row changes it, use a single ordered column instead.
      if(workspace.getTopBlocks(true).map(b=>b.id).join("|")!==originalOrder){
        y=startY;
        for(const {root} of initial){
          const b=root.getBoundingRectangle();
          root.moveBy(startX-b.left,y-b.top,["cleanup"]);
          y+=b.bottom-b.top+gap;
        }
      }
      if(graph()!==originalGraph||workspace.getTopBlocks(true).map(b=>b.id).join("|")!==originalOrder)throw Error("Cleanup must preserve the program");
    } catch(error) {
      // Restore only positions when possible; recover the full snapshot if
      // an unexpected Blockly mutation actually changed connections.
      if(graph()===originalGraph){
        for(const {root,position} of initial){const p=root.getRelativeToSurfaceXY();root.moveBy(position.x-p.x,position.y-p.y,["cleanup"]);}
      }else{
        Blockly.Events.disable();
        try {Blockly.serialization.workspaces.load(snapshot,workspace,{recordUndo:false});}
        finally {Blockly.Events.enable();}
        regenerate();autosave();
      }
      console.warn("Shieldio cleanup reverted",error);
    } finally { Blockly.Events.setGroup(oldGroup||false); }
    // Keep the user's existing zoom. "Celý program" is the explicit fit action.
    Blockly.svgResize(workspace);
  });
  new ResizeObserver(() => {
    Blockly.svgResize(workspace);
    workspace.getFlyout?.()?.reflow();
  }).observe(container);
  updateToolbox();

  // Imported files and autosaved work are untrusted until validated. Blockly
  // should never deserialize arbitrary JSON with unchecked depth or block types.
  const validator = window.SHIELDIO_BLOCK_PROJECT;
  const knownBlock = type => Boolean(
    Object.hasOwn(Blockly.Blocks, type) &&
    (type === "shieldio_setup" || type === "shieldio_loop" ||
      typeof window.SHIELDIO_ARDUINO_GENERATOR?.forBlock?.[type] === "function")
  );
  function checkedProject(state, localDraft = false) {
    if (!validator) throw new Error("Kontrola projektu není dostupná. Obnov stránku.");
    const checked = validator.validateProject(state, knownBlock, {localDraft});
    upgradeDisplayBlocks(checked.workspace);
    return checked;
  }

  // Each guide has its own saved project; opening it again keeps the visitor's edits.
  {
    const initial = Blockly.serialization.workspaces.save(workspace);
    try {
      const stored = localStorage.getItem(workspaceStorageKey);
      if (stored && stored.length <= validator?.LIMITS.bytes) {
        const saved = JSON.parse(stored);
        const checked = checkedProject(saved, true);
        workspace.clear();Blockly.serialization.workspaces.load(checked.workspace, workspace);
        restoreProjectSettings(checked);
      }
    } catch {workspace.clear();Blockly.serialization.workspaces.load(initial,workspace);}
  }
  // Guide links adjust the toolbox without replacing the visitor's existing blocks.
  const entryModule = entryParams.get("module"), entryProfile = entryParams.get("profile");
  if (["all","led","buttons","distance","servo","buzzer","oled"].includes(entryModule)) moduleSelect.value="red";
  if (entryProfile === "universal") restoreProjectSettings({profile:"universal",advanced:false});

  updateToolbox();
  const projectState = () => ({format:"shieldio-blocks-v1",workspace:Blockly.serialization.workspaces.save(workspace),profile:profileSelect.value,module:moduleSelect.value,advanced:advancedToggle.checked});
  let saveTimer, dirty = false, lastObserved = "", saveStatus = "";
  const saveStatusEl = document.getElementById("blockAutosaveStatus");
  function paintSaveStatus(next = saveStatus) {
    saveStatus = next;
    if (!saveStatusEl) return;
    const labels = {
      pending: L("Ukládám bloky…", "Saving blocks…"),
      saved: L("Bloky uloženy v tomto prohlížeči", "Blocks saved in this browser"),
      error: L("Bloky se neuložily. Ulož soubor přes Soubor → Uložit bloky.", "Blocks not saved. Export a file using File → Save blocks."),
    };
    const message = labels[next] || "";
    if(saveStatusEl.textContent!==message)saveStatusEl.textContent=message;
    saveStatusEl.classList.toggle("error", next === "error");
  }
  function warnIfUnsaved(event) {
    if (dirty && !flushAutosave()) { event.preventDefault(); event.returnValue = ""; }
  }
  function flushAutosave(force = false) {
    clearTimeout(saveTimer);
    // Shared-link import owns this temporary key until its validated snapshot is written.
    if (entryParams.has("share")) return !dirty;
    if (!dirty && !force) return true;
    try {
      const text = JSON.stringify(projectState());
      if (text.length > validator.LIMITS.bytes) throw new Error("Project exceeds restore limit");
      checkedProject(JSON.parse(text), true);
      localStorage.setItem(workspaceStorageKey, text);
      lastObserved = text;
      dirty = false;
      window.removeEventListener("beforeunload", warnIfUnsaved);
      paintSaveStatus("saved");
      return true;
    } catch (error) {
      dirty = true;
      window.addEventListener("beforeunload", warnIfUnsaved);
      paintSaveStatus("error");
      return false;
    }
  }
  function autosave() {
    if (entryParams.has("share")) return;
    try {
      const text = JSON.stringify(projectState());
      if (text === lastObserved && !dirty) return;
      lastObserved = text;
    } catch {}
    dirty = true;
    window.addEventListener("beforeunload", warnIfUnsaved);
    // Suppress transient 200 ms flicker; only indicate a genuinely slow save.
    if(saveStatus !== "saved" && saveStatus !== "error")paintSaveStatus("pending");
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => flushAutosave(), 200);
  }
  function saveBeforeLeaving() {
    // Blockly change events can be dispatched after the last click before reload.
    if (entryParams.has("share")) return;
    try {
      if (dirty || JSON.stringify(projectState()) !== lastObserved) flushAutosave(true);
    } catch { dirty = true; flushAutosave(true); }
  }
  window.addEventListener("pagehide", saveBeforeLeaving);
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden") saveBeforeLeaving(); });
  document.addEventListener("shieldio-lang-change", () => paintSaveStatus());
  for (const control of [profileSelect,moduleSelect,advancedToggle]) control.addEventListener("change", autosave);
  const codeEl = document.getElementById("generatedCode");
  const statusEl = document.getElementById("editorStatus");
  let generationError = null;
  window.SHIELDIO_EDITOR = {
    getBlockCounts: count => count(workspace, window.SHIELDIO_ARDUINO_GENERATOR.calledDefinition),
    getProjectState: projectState,
    validateDraft: state => checkedProject(state, true),
    useWorkStorage: id => {
      clearTimeout(saveTimer);
      workspaceStorageKey = "shieldio-workspace-v1:work:" + id;
      // The creation adapter has already saved this exact snapshot under the new key.
      dirty = false;
      lastObserved = JSON.stringify(projectState());
      window.removeEventListener("beforeunload", warnIfUnsaved);
      paintSaveStatus("saved");
    },
    getCode: () => codeEl.textContent,
    getError: () => generationError,
    getPresetId: () => presetId,
    resize: () => Blockly.svgResize(workspace),
    setExperienceMode: next => {
      const nextMode = next === "pro" ? "pro" : "simple";
      if (experienceMode !== nextMode) {
        if (experienceMode === "pro") proSettings={profile:profileSelect.value === "universal" ? "universal" : "red",advanced:advancedToggle.checked};
        experienceMode=nextMode;
        if (nextMode === "pro") {profileSelect.value=proSettings.profile;advancedToggle.checked=true;}
      }
      updateToolbox();autosave();
    },
    setBoard: board => {
      window.SHIELDIO_BOARD = board === "uno" ? "uno" : "nano";
      for (const block of workspace.getBlocksByType("arduino_pin",false)) {
        const field=block.getField("PIN");
        field.getOptions(false); // Refresh dynamic choices without changing the saved pin.
        block.setWarningText?.(window.SHIELDIO_BOARD === "uno" && ["A6","A7"].includes(field.getValue()) ? L("A6/A7 jsou pouze na Nano. Pro Uno použij A0–A5.", "A6/A7 are Nano-only. Use A0–A5 on Uno.") : null);
      }
      regenerate();
      Blockly.svgResize(workspace);
    },
    hasContent: () => workspace.getAllBlocks(false).some(block => !["shieldio_setup","shieldio_loop"].includes(block.type)),
    persist: () => {
      if (!flushAutosave(true)) throw new Error("Project not saved");
    },
    clear: (newProject = false) => {
      clearTimeout(saveTimer);
      Blockly.Events.setGroup(true);
      try {
        workspace.clear();
        const root=workspace.newBlock("shieldio_setup");root.initSvg();root.render();root.moveBy(30,30);
        const loop=workspace.newBlock("shieldio_loop");loop.initSvg();loop.render();
        root.nextConnection.connect(loop.previousConnection);
        if (newProject) PRESETS.blikani(workspace,loop);
        if (newProject) {
          presetId=null;workspaceStorageKey="shieldio-workspace-v1";proSettings={profile:"red",advanced:true};
          profileSelect.value="red";moduleSelect.value="red";advancedToggle.checked=experienceMode === "pro";updateToolbox();
        }
      } finally { Blockly.Events.setGroup(false); }
      regenerate();
      dirty = true;
      flushAutosave(true);
      Blockly.svgResize(workspace);
    },
  };

  if (requestPro) {window.dispatchEvent(new Event("shieldio:request-pro"));requestPro=false;}

  function detectFeatures(blocks) {
    const types = new Set(blocks.map(block => block.type));
    const leds = new Set(blocks.filter(block => block.type === "shieldio_led").map(block => block.getFieldValue("COLOR")));
    const buttons = new Set(blocks.filter(block => block.type === "shieldio_button").map(block => block.getFieldValue("BTN")));
    return {
      leds,
      buttons,
      random: types.has("math_random_int"),
      servo: ["shieldio_servo","shieldio_servo_slow","shieldio_barrier_open","shieldio_barrier_close","shieldio_barrier_angle"].some(type => types.has(type)),
      barrier: ["shieldio_barrier_open","shieldio_barrier_close","shieldio_barrier_angle"].some(type => types.has(type)),
      servoSlow: types.has("shieldio_servo_slow"),
      buzzer: types.has("shieldio_buzzer") || types.has("shieldio_buzzer_seconds") || types.has("shieldio_buzzer_melody") || types.has("shieldio_buzzer_note"),
      timer: types.has("shieldio_timer") || types.has("shieldio_timer_reset"),
      textLetter: types.has("shieldio_text_letter"),
      timeFormat: types.has("shieldio_time_format"),
      serialAuto: !types.has("arduino_serial_begin") && ["arduino_serial_print","arduino_serial_pair","arduino_serial_available","arduino_serial_read"].some(type=>types.has(type)),
      distance: types.has("shieldio_distance") || types.has("shieldio_distance_valid"),
      display: [...types].some(type => type.startsWith("shieldio_oled_")),
      graphics: [...types].some(type => ["shieldio_oled_pixel","shieldio_oled_line","shieldio_oled_square","shieldio_oled_rect","shieldio_oled_circle"].includes(type)),
    };
  }

  function assembleSketch(setupBody, loopBody, features, functions, arrays, usedVariables) {
    const includes = [];
    const defines = [];
    const globals = [];
    const helpers = [];
    const setup = [];

    if (features.timer) { globals.push("unsigned long shieldioTimerStart = 0;"); setup.push("shieldioTimerStart = millis();"); }
    if (features.serialAuto) setup.push("Serial.begin(9600);");
    if (features.timeFormat) {
      includes.push("#include <stdlib.h>");
      helpers.push(`String shieldioFormatTime(float seconds) {
  // Reject invalid or out-of-range values before converting to uint32.
  if (!(seconds >= 0.0f && seconds < 4294967296.0f)) return String("--:--:--");
  const unsigned long total = (unsigned long)seconds;
  const unsigned long hours = total / 3600UL;
  const unsigned int minutes = (total / 60UL) % 60UL;
  const unsigned int secs = total % 60UL;
  char out[15];
  char *p = out;
  if (hours < 10UL) *p++ = '0';
  ultoa(hours, p, 10);
  while (*p) ++p;
  *p++ = ':';
  *p++ = '0' + minutes / 10;
  *p++ = '0' + minutes % 10;
  *p++ = ':';
  *p++ = '0' + secs / 10;
  *p++ = '0' + secs % 10;
  *p = '\\0';
  return String(out);
}`);
    }
    if (features.textLetter) helpers.push(`String shieldioLetter(const String &text, float index) {
  if (!isfinite(index) || index < 1 || index > text.length()) return String();
  unsigned int i = (unsigned int)index - 1;
  return text.substring(i, i + 1);
}`);
    if (features.random) {
      setup.push("randomSeed((unsigned long)analogRead(A0) ^ micros());");
      helpers.push(`long shieldioRandomInt(long a, long b) {
  if (a > b) { long t = a; a = b; b = t; }
  if (a == b) return a;
  if (b == 2147483647L) return random(a, b);
  return random(a, b + 1);
}`);
    }
    if (features.servo) {
      includes.push("#include <Servo.h>");
      defines.push("#define SERVO_PIN 9");
      globals.push("Servo shieldioServo;");
      // Only programs using the barrier blocks start with a known closed command.
      // Set the pulse before attaching to avoid briefly commanding the library default.
      if (features.barrier) setup.push("shieldioServo.write(0);");
      setup.push("shieldioServo.attach(SERVO_PIN);");
    }
    if (features.servoSlow) {
      helpers.push(`void shieldioMoveServo(int target, float seconds) {
  target = constrain(target, 0, 180);
  int start = shieldioServo.read();
  unsigned long duration = (unsigned long)(constrain(seconds, 0.0f, 3600.0f) * 1000.0f);
  if (!duration) { shieldioServo.write(target); return; }
  unsigned long began = millis();
  while ((unsigned long)(millis() - began) < duration) {
    unsigned long elapsed = millis() - began;
    shieldioServo.write(start + (int)((target - start) * ((float)elapsed / duration)));
    delay(15);
  }
  shieldioServo.write(target);
}`);
    }
    if (features.display) {
      includes.push("#include <ShieldioDisplay.h>");
      globals.push((features.graphics ? "ShieldioCanvas" : "ShieldioDisplay") + " shieldioDisplay;");
      setup.push("shieldioDisplay.begin();");
    }
    // The existing display library uses an 8x8 ASCII font. Wrap in generated
    // firmware so exported sketches still work with the public library.
    if ([setupBody, loopBody, ...functions.map(fn => fn.body)].some(body => (body.includes("shieldioPrintWrapped(") || body.includes("shieldioPrintValueAt(")))) {
      helpers.push(String.raw`char shieldioTextGlyph(const char *&p) {
  uint8_t c = (uint8_t)*p++;
  if (c == '\r') { if (*p == '\n') ++p; return '\n'; }
  if (c == '\n') return '\n';
  if (c == '\t') return ' ';
  if (c >= 32 && c <= 126) return (char)c;
  uint16_t code = 0;
  if (c >= 0xC2 && c <= 0xDF && ((uint8_t)*p & 0xC0) == 0x80) {
    code = ((uint16_t)(c & 31) << 6) | ((uint8_t)*p++ & 63);
  } else {
    while (((uint8_t)*p & 0xC0) == 0x80) ++p;
    return '?';
  }
  switch (code) {
    case 0xB0: return (char)127; // degree glyph in ShieldioDisplay 0.3.0-web.3
    case 0xC1: return 'A'; case 0xE1: return 'a';
    case 0x10C: return 'C'; case 0x10D: return 'c';
    case 0x10E: return 'D'; case 0x10F: return 'd';
    case 0xC9: case 0x11A: return 'E'; case 0xE9: case 0x11B: return 'e';
    case 0xCD: return 'I'; case 0xED: return 'i';
    case 0x147: return 'N'; case 0x148: return 'n';
    case 0xD3: return 'O'; case 0xF3: return 'o';
    case 0x158: return 'R'; case 0x159: return 'r';
    case 0x160: return 'S'; case 0x161: return 's';
    case 0x164: return 'T'; case 0x165: return 't';
    case 0xDA: case 0x16E: return 'U'; case 0xFA: case 0x16F: return 'u';
    case 0xDD: return 'Y'; case 0xFD: return 'y';
    case 0x17D: return 'Z'; case 0x17E: return 'z';
    default: return '?';
  }
}
void shieldioPrintWrapped(uint8_t col, uint8_t row, const char *value, uint8_t *widths = nullptr) {
  if (!value || col >= 16 || row >= 8) return;
  const uint8_t width = 16 - col;
  while (*value && row < 8) {
    char line[17];
    uint8_t len = 0, breakLen = 0;
    const char *breakAfter = nullptr;
    bool newline = false;
    while (*value && len < width) {
      char c = shieldioTextGlyph(value);
      if (c == '\n') { newline = true; break; }
      if (c == ' ' && len > 0) { breakAfter = value; breakLen = len; }
      line[len++] = c;
    }
    if (!newline && len == width && *value) {
      const char *next = value;
      char look = shieldioTextGlyph(next);
      if (look == '\n') value = next;
      else if (look == ' ') {
        value = next;
        while (*value == ' ' || *value == '\t') ++value;
      } else if (breakAfter && row < 7) {
        value = breakAfter;
        len = breakLen;
        while (*value == ' ' || *value == '\t') ++value;
      }
    }
    if (row == 7 && *value) {
      if (len < width) line[len++] = '>';
      else line[width - 1] = '>';
    }
    line[len] = '\0';
    if (widths) widths[row] = len;
    shieldioDisplay.text(col, row++, line);
  }
}
void shieldioPrintValueAt(uint8_t col, uint8_t row, const char *value, uint8_t *region) {
  // Each positioned value owns only the cells it wrote on its previous update.
  const char spaces[] = "                ";
  for (uint8_t y = 0; y < 8; ++y) {
    if (region[y]) shieldioDisplay.text(region[8], y, spaces + 16 - region[y]);
    region[y] = 0;
  }
  region[8] = col;
  shieldioPrintWrapped(col, row, value, region);
}`);
    }
    const numberText = [setupBody, loopBody, ...functions.map(fn => fn.body)].some(body => body.includes("shieldioNumberText("));
    if (numberText || [setupBody, loopBody, ...functions.map(fn => fn.body)].some(body => body.includes("shieldioFormatNumber("))) {
        includes.push("#include <math.h>");
        includes.push("#include <stdlib.h>");
        includes.push("#include <string.h>");
        helpers.push(`void shieldioFormatNumber(float value, char *out) {
  if (!isfinite(value)) { strcpy(out, "Bez udaje"); return; }
  dtostrf(value, 0, 2, out);
  char *point = strchr(out, '.');
  if (point) {
    char *end = out + strlen(out);
    while (end > point + 1 && end[-1] == '0') *--end = '\\0';
    if (end == point + 1) *point = '\\0';
  }
  if (strcmp(out, "-0") == 0) { out[0] = '0'; out[1] = '\\0'; }
}`);
    }
    if (numberText) helpers.push(`String shieldioNumberText(float value) {
  char out[48];
  shieldioFormatNumber(value, out);
  return String(out);
}`);
    if (features.distance) {
      defines.push("#define TRIG 7", "#define ECHO 8");
      setup.push("pinMode(TRIG, OUTPUT);", "pinMode(ECHO, INPUT);");
      includes.push("#include <math.h>");
      globals.push("float shieldioDistanceCm = NAN;");
      helpers.push(`float shieldioReadDistance() {
  // One shared sample; no echo is invalid, never zero centimetres.
  // HC-SR04 needs a pause between trigger pulses, including in fast loops.
  static bool sampled = false;
  static unsigned long lastSampleAt = 0;
  static float lastDistance = NAN;
  unsigned long now = millis();
  if (sampled && (unsigned long)(now - lastSampleAt) < 60UL) return lastDistance;
  sampled = true;
  lastSampleAt = now;
  digitalWrite(TRIG, LOW);
  delayMicroseconds(2);
  digitalWrite(TRIG, HIGH);
  delayMicroseconds(10);
  digitalWrite(TRIG, LOW);
  unsigned long duration = pulseIn(ECHO, HIGH, 30000UL);
  lastDistance = duration == 0 ? NAN : duration * 0.0343f / 2.0f;
  return lastDistance;
}`);
      setup.push("shieldioDistanceCm = shieldioReadDistance();");
    }
    if (features.buzzer) {
      defines.push("#define BUZZER 10");
      setup.push("pinMode(BUZZER, OUTPUT);");
      includes.push("#include <math.h>");
      helpers.push(`void shieldioTone(uint8_t pin, float frequency, float duration) {
  // Validate floats before conversion to AVR's 16-bit frequency / 32-bit time.
  if (!isfinite(frequency) || frequency < 1 || frequency > 65535 ||
      !isfinite(duration) || duration <= 0 || duration >= 4294967296.0f) {
    noTone(pin);
    return;
  }
  tone(pin, (unsigned int)frequency, (unsigned long)duration);
}`);
    }
    [["LED_RED", 5], ["LED_GREEN", 6]].forEach(([name, pin]) => {
      if (features.leds.has(name)) {
        defines.push(`#define ${name} ${pin}`);
        setup.push(`pinMode(${name}, OUTPUT);`);
      }
    });
    [["BUTTON1", 11], ["BUTTON2", 12]].forEach(([name, pin]) => {
      if (features.buttons.has(name)) {
        defines.push(`#define ${name} ${pin}`);
        setup.push(`pinMode(${name}, INPUT); // RED V4: externí pull-down, stisk = HIGH`);
      }
    });

    const generator = window.SHIELDIO_ARDUINO_GENERATOR;
    workspace.getVariableMap().getAllVariables().forEach((variable, index) => {
      if (usedVariables.has(variable.getId())) {
        const name = variable.name.replace(/[\r\n\\]/g, " ");
        globals.push(`float v_${index} = 0; // ${name}`);
      }
    });
    if (arrays.length) {
      globals.push(...arrays);
      helpers.push(generator.arrayHelpers);
    }
    const signatures = functions.map(({signature}) => signature + ";").join("\n");
    const definitions = functions.map(({signature, body}) => `${signature} {\n${body}}`).join("\n\n");
    const preamble = [includes.join("\n"), defines.join("\n"), globals.join("\n"), helpers.join("\n\n"), signatures, definitions]
      .filter(Boolean).join("\n\n");
    const autoSetup = setup.length ? setup.map(line => "  " + line).join("\n") + "\n" : "";
    const en = document.documentElement.lang === "en";
    const header = en
      ? "// SHIELDIO | Electronics, programming and creative projects\n// Generated by the Shieldio block editor for Arduino-compatible boards.\n// Edit the blocks, explore the code and build your own project.\n// Website: https://shieldio.cz/\n// Editor: https://shieldio.cz/instructions/blokovy-editor.html\n// Guides: https://shieldio.cz/instructions/programovani/"
      : "// Vygenerováno v kompilátoru Shieldio\n// Editor: https://shieldio.cz/instructions/blokovy-editor.html\n// SHIELDIO | Elektronika, programování a vlastní projekty\n// Pro desky kompatibilní s Arduino. Upravuj bloky, zkoumej kód a tvoř.\n// Web: https://shieldio.cz/\n// Návody: https://shieldio.cz/instructions/programovani/";
    return `${header}

${preamble ? preamble + "\n\n" : ""}void setup() {
${autoSetup}${indent(setupBody)}}

void loop() {
${features.distance ? "  shieldioDistanceCm = shieldioReadDistance();\n" : ""}${indent(loopBody)}}
`;
  }

  function indent(code) {
    if (!code.trim()) return "";
    return code
      .split("\n")
      .filter((l) => l.length)
      .map((l) => "  " + l)
      .join("\n") + "\n";
  }

  // Compile a branch into bounded steps. Every case yields to the next task.
  // Local static storage is independent for each task; no heap or scheduler recursion.
  function scheduledTask(root, index, gen) {
    const states = [], locals = [];
    let waits = false;
    const reserve = () => { states.push(""); return states.length - 1; };
    const state = code => { const id = reserve(); states[id] = code; return id; };
    const jump = id => `shPC = ${id}; return;`;
    const value = (block, name, fallback) => gen.valueToCode(block, name, gen.ORDER_NONE) || fallback;
    const nextBlock = b => b.nextConnection?.targetBlock();
    const enabled = b => b.isEnabled() && !b.getInheritedDisabled?.();
    const error = b => new Error(L("Tento blok nelze bezpečně použít v souběžné větvi: ", "This block cannot safely run in a concurrent branch: ") + b.type);
    const delayInit = expr => `float shMs = (float)(${expr}); shWaitDuration = !(shMs > 0) ? 0UL : shMs >= 2147483520.0f ? 2147483520UL : (unsigned long)shMs; shWaitStart = millis();`;
    function wait(expr, end, before="", after="") {
      waits = true;
      const resume = state(`if ((unsigned long)(millis() - shWaitStart) < shWaitDuration) return; ${after} ${jump(end)}`);
      return state(`${delayInit(expr)} ${before} ${jump(resume)}`);
    }
    function sequence(first, end, nested=false) {
      const list = [];
      for (let b = first; b; b = nextBlock(b)) if (enabled(b)) list.push(b);
      let pc = end;
      for (let i=list.length-1;i>=0;i--) pc=step(list[i],pc,nested);
      return pc;
    }
    function forever(b, nested) {
      if (nested || nextBlock(b)) throw new Error(L("Opakuj pořád musí být poslední příkaz startovací větve a nesmí být uvnitř dalšího cyklu či podmínky.", "Repeat forever must be the last statement of a startup branch, not inside another loop or condition."));
      const restart = reserve();
      const entry = sequence(b.getInputTargetBlock("LOOP"), restart, true);
      states[restart] = jump(entry);
      return restart;
    }
    function step(b, end, nested) {
      const type = b.type;
      if (type === "shieldio_loop") return forever(b,nested);
      if (type === "shieldio_wait") return wait(value(b,"MS","0"),end);
      if (type === "shieldio_wait_seconds") return wait(`(${value(b,"SECONDS","0")}) * 1000.0f`,end);
      if (["controls_if","shieldio_if","shieldio_if_else","shieldio_if_elseif_else"].includes(type)) {
        let other = sequence(b.getInputTargetBlock("ELSE"),end,true);
        const conditions=[];
        for (let i=0;b.getInput("IF"+i);i++) conditions.push(i);
        for (const i of conditions.reverse()) {
          const yes=sequence(b.getInputTargetBlock("DO"+i),end,true);
          other=state(`shPC = (${value(b,"IF"+i,"false")}) ? ${yes} : ${other}; return;`);
        }
        return other;
      }
      if (type === "controls_repeat_ext") {
        const counter="shCount"+locals.length, limit=counter+"Limit";
        locals.push(`static float ${counter}, ${limit};`);
        const check=reserve(), increment=state(`${counter} += 1.0f; ${jump(check)}`);
        const body=sequence(b.getInputTargetBlock("DO"),increment,true);
        states[check]=`shPC = (isfinite(${limit}) && ${counter} < ${limit} && ${counter}+1.0f != ${counter}) ? ${body} : ${end}; return;`;
        return state(`${counter}=0; ${limit}=(float)(${value(b,"TIMES","0")}); ${jump(check)}`);
      }
      if (type === "controls_whileUntil") {
        const check=reserve(), body=sequence(b.getInputTargetBlock("DO"),check,true);
        let cond=value(b,"BOOL","false");
        if(b.getFieldValue("MODE")==="UNTIL") cond=`!(${cond})`;
        states[check]=`shPC = (${cond}) ? ${body} : ${end}; return;`;
        return check;
      }
      if (type === "shieldio_for" || type === "shieldio_for_step") {
        const variable=gen.variableName(b), name="shFor"+locals.length;
        const to=name+"End", delta=name+"Delta";
        locals.push(`static float ${to}, ${delta};`);
        const check=reserve(), increment=state(`if (${variable}+${delta}==${variable}) { ${jump(end)} } ${variable}+=${delta}; ${jump(check)}`);
        const body=sequence(b.getInputTargetBlock("DO"),increment,true);
        states[check]=`shPC = (isfinite(${variable}) && isfinite(${to}) && isfinite(${delta}) && ${delta}!=0 && (${delta}>0 ? ${variable}<=${to} : ${variable}>=${to})) ? ${body} : ${end}; return;`;
        return state(`float shFrom=(float)(${value(b,"FROM","0")}); ${to}=(float)(${value(b,"TO","4")}); ${delta}=fabsf((float)(${type==="shieldio_for_step"?value(b,"BY","1"):"1"})); if(shFrom>${to}) ${delta}=-${delta}; ${variable}=shFrom; ${jump(check)}`);
      }
      if (type === "shieldio_buzzer_note" || type === "arduino_pin_note") {
        const pin="shNotePin"+locals.length; locals.push(`static uint8_t ${pin};`);
        const midi=Number(b.getFieldValue("NOTE"));
        const hz=Math.round(440*Math.pow(2,((Number.isFinite(midi)?midi:60)-69)/12));
        return wait(`constrain((float)(${value(b,"BEATS","0.25")}),0.0f,120.0f)*500.0f`,end,`${pin}=(uint8_t)(${type==="shieldio_buzzer_note"?"BUZZER":value(b,"PIN","9")}); if(shWaitDuration) tone(${pin},${hz},shWaitDuration);`,`noTone(${pin});`);
      }
      if (type === "shieldio_buzzer_melody") {
        const source=gen.blockToCode(b,true);
        const notes=[...source.matchAll(/tone\(BUZZER, (\d+), (\d+)\);\s*delay\((\d+)\);/g)];
        if(!notes.length) throw error(b);
        let pc=state(`noTone(BUZZER); ${jump(end)}`);
        for(const note of notes.reverse()) pc=wait(note[3],pc,`tone(BUZZER,${note[1]},${note[2]});`);
        return pc;
      }
      if (type === "shieldio_servo_slow") {
        waits=true;
        const name="shServo"+locals.length, start=name+"Start", target=name+"Target";
        locals.push(`static int ${start}, ${target};`);
        const resume=state(`unsigned long elapsed=millis()-shWaitStart; if(elapsed>=shWaitDuration) { shieldioServo.write(${target}); ${jump(end)} } shieldioServo.write(${start}+(int)((${target}-${start})*((float)elapsed/shWaitDuration))); return;`);
        return state(`${start}=shieldioServo.read(); ${target}=constrain((int)(${value(b,"ANGLE","90")}),0,180); ${delayInit(`constrain((float)(${value(b,"SECONDS","1")}),0.0f,3600.0f)*1000.0f`)} ${jump(resume)}`);
      }
      // Other statement blocks are finite primitives. Reject unknown control
      // structures rather than silently running a blocking nested program.
      if (b.inputList.some(input=>input.connection?.type===Blockly.NEXT_STATEMENT) || type==="procedures_ifreturn") throw error(b);
      const code=gen.blockToCode(b,true);
      if(typeof code!=="string") throw error(b);
      return state(`${code}\n${jump(end)}`);
    }
    const terminal=state("return;");
    const entry=root.type==="shieldio_loop" ? forever(root,false) : sequence(root.getNextBlock(),terminal);
    const body=[`static uint16_t shPC = ${entry};`,...(waits?["static unsigned long shWaitStart, shWaitDuration;"]:[]),...locals,"switch (shPC) {",...states.map((code,i)=>`case ${i}: { ${code} }`), "default: return;","}"].join("\n");
    return {signature:`void shieldioTask_${index}()`,body:body+"\n"};
  }

  function regenerate() {
    const gen = window.SHIELDIO_ARDUINO_GENERATOR;
    let setupBody = "";
    let loopBody = "";
    try {
      const roots = workspace.getTopBlocks(true).filter(b => ["shieldio_setup","shieldio_loop"].includes(b.type));
      const setups = roots.filter(b => b.type === "shieldio_setup");
      const loops = roots.filter(b => b.type === "shieldio_loop");
      for (const root of roots) root.setDeletable(roots.length > 1);
      const active = roots.filter(b=>b.isEnabled());
      const executable = gen.executableBlocks(active);
      const arrays = gen.arrayDeclarations(executable);
      const functions = executable.filter(gen.isProcedureDefinition).map(definition => ({
        signature: gen.functionSignature(definition),
        body: gen.functionBody(definition),
      }));
      let connectedLoop=null;
      if (setups.length===1 && roots.length===1) {
        let tail=setups[0].getNextBlock();
        while(tail && tail.type!=="shieldio_loop") tail=tail.getNextBlock();
        if(tail && executable.filter(b=>b.type==="shieldio_loop").length===1) connectedLoop=tail;
      }
      const scheduled = !connectedLoop && (setups.length!==1 || loops.length!==1 || executable.some(b=>b.type==="shieldio_loop" && b.getParent()));
      const features = detectFeatures(executable);
      if (scheduled) {
        // Functions currently execute synchronously. Do not silently admit
        // waiting, recursion or unbounded loops in their bodies.
        const unsupported = new Set(["shieldio_loop","shieldio_wait","shieldio_wait_seconds","shieldio_servo_slow","shieldio_buzzer_melody","shieldio_buzzer_note","arduino_pin_note","controls_repeat_ext","controls_whileUntil","shieldio_for","shieldio_for_step","procedures_callnoreturn","procedures_callreturn"]);
        for (const definition of executable.filter(gen.isProcedureDefinition)) {
          if (definition.getDescendants(false).some(b=>unsupported.has(b.type))) throw new Error(L("V souběžném programu vlastní funkce zatím nesmí obsahovat čekání, cyklus ani volání jiné funkce.","In concurrent programs, custom functions cannot yet contain waits, loops or other function calls."));
        }
        const tasks = active.map((root,i)=>scheduledTask(root,i,gen));
        functions.push(...tasks);
        loopBody = tasks.map((_,i)=>"shieldioTask_"+i+"();").join("\n");
        features.servoSlow = false;
      } else {
        const setupStart = setups[0].getNextBlock();
        const loopStart = (connectedLoop || loops[0]).getInputTargetBlock("LOOP");
        setupBody = setupStart ? gen.blockToCode(setupStart) : "";
        loopBody = loopStart ? gen.blockToCode(loopStart) : "";
        if (Array.isArray(setupBody)) setupBody = setupBody[0];
        if (Array.isArray(loopBody)) loopBody = loopBody[0];
      }
      let sketch = assembleSketch(setupBody, loopBody, features, functions, arrays,
        gen.usedGlobalVariables(executable));
      if ((document.getElementById("boardSelect").value || "red") === "red") sketch=withRedOledOff(sketch);
      codeEl.textContent = sketch;
      generationError = null;
      window.dispatchEvent(new Event("shieldio:code-change"));
      if (statusEl) {
        const looseBlocks = workspace.getTopBlocks(false).filter(b=>!roots.includes(b) && !gen.isProcedureDefinition(b) && !b.isShadow());
        for(const top of workspace.getTopBlocks(false)) {
          const disconnected=looseBlocks.includes(top);
          for(const b of top.getDescendants(false)) b.getSvgRoot?.()?.classList.toggle("shieldio-disconnected-block",disconnected);
        }
        const loose = looseBlocks.length>0;
        statusEl.textContent = loose ? L("Nepřipojené bloky se nevykonají. Připoj je k hlavnímu programu, pokud je chceš použít.", "Disconnected blocks will not run. Connect them to the main program if you want to use them.") : "";
        statusEl.title = statusEl.textContent;
        statusEl.classList.remove("error");
      }
    } catch (err) {
      generationError = err;
      codeEl.textContent = "";
      window.dispatchEvent(new Event("shieldio:code-change"));
      if (statusEl) {
        statusEl.textContent = L("Chyba při generování kódu, zkus bloky poskládat jinak.", "Code generation failed. Try rearranging the blocks.") + " (" + err.message + ")";
        statusEl.classList.add("error");
      }
    }
  }

  function fillDefaults(blocks) {
    for (const block of blocks) for (const [name,state] of Object.entries(window.SHIELDIO_INPUT_DEFAULTS[block.type] || {})) {
      const connection = block.getInput(name)?.connection;
      if (connection && !connection.targetBlock()) connection.setShadowState(structuredClone(state));
    }
  }
  workspace.addChangeListener((e) => {
    if (e.type === Blockly.Events.BLOCK_CREATE) {
      const created=(e.ids || []).map(id => workspace.getBlockById(id)).filter(Boolean);
      fillDefaults(created);placeClickedBlock(e,created);
    }
    if (e.isUiEvent) return;
    regenerate();autosave();
  });
  // Blockly labels are created by init(), not translated by updating the toolbox.
  // Rehydrate the same project in the same workspace to retain IDs, inputs, variables,
  // user text, comments and positions. No page reload or source-editor reset is needed.
  document.addEventListener("shieldio-lang-change", () => {
    const next = document.documentElement.lang === "en" ? "en" : "cs";
    if (next === blockLanguage) { updateToolbox(); return; }
    const snapshot = Blockly.serialization.workspaces.save(workspace);
    const previous = blockLanguage;
    if (dirty) flushAutosave();
    workspace.getToolbox()?.clearSelection();
    Blockly.Events.disable();
    try {
      window.SHIELDIO_SET_BLOCK_LANGUAGE();
      Blockly.serialization.workspaces.load(snapshot, workspace, {recordUndo:false});
      blockLanguage = next;
    } catch (error) {
      // Recover the original project and definitions if a third-party block fails.
      document.documentElement.lang = previous;
      window.SHIELDIO_SET_BLOCK_LANGUAGE();
      Blockly.serialization.workspaces.load(snapshot, workspace, {recordUndo:false});
      console.error("Shieldio block localization failed", error);
    } finally { Blockly.Events.enable(); }
    updateToolbox();
    window.SHIELDIO_EDITOR.setBoard(window.SHIELDIO_BOARD);
    regenerate();
    autosave();
  });
  fillDefaults(workspace.getAllBlocks(false));
  regenerate();
  // Ignore queued initialization events: never overwrite a recovered/shared draft with a starter.
  lastObserved = JSON.stringify(projectState());

  document.getElementById("copyBlocksBtn")?.addEventListener("click", async () => {
    const button=document.getElementById("copyBlocksBtn"), status=document.getElementById("copyBlocksStatus");
    try {
      await navigator.clipboard.writeText(JSON.stringify(projectState(),null,2));
      if(status) status.textContent=L("Bloky zkopírovány.","Blocks copied.");
      button.title=L("Bloky zkopírovány jako JSON.","Blocks copied as JSON.");
    } catch {
      if(status) status.textContent=L("Kopírování se nezdařilo. Použij Soubor → Uložit bloky.","Copy failed. Use File → Save blocks.");
    }
  });

  document.getElementById("copyCodeBtn")?.addEventListener("click", () => {
    navigator.clipboard.writeText(codeEl.textContent).then(() => {
      const btn = document.getElementById("copyCodeBtn");
      const original = btn.textContent;
      btn.textContent = "Zkopírováno";
      setTimeout(() => { btn.textContent = original; }, 1500);
    });
  });

  document.getElementById("downloadCodeBtn")?.addEventListener("click", () => {
    const blob = new Blob([codeEl.textContent], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "shieldio_red_program.ino";
    a.click();
    URL.revokeObjectURL(url);
  });

  function downloadFile(contents, type, filename) {
    const blob = new Blob([contents], { type });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 0);
  }

  document.getElementById("saveBlocksBtn")?.addEventListener("click", () => {
    downloadFile(JSON.stringify(projectState(), null, 2), "application/json", "shieldio_red_bloky.shieldio.json");
  });

  const loadInput = document.getElementById("loadBlocksInput");
  document.getElementById("loadBlocksBtn")?.addEventListener("click", () => loadInput?.click());
  loadInput?.addEventListener("change", async () => {
    const file = loadInput.files?.[0];
    if (!file) return;
    const previousSettings = projectState();
    const backup = previousSettings.workspace;
    let replaced = false;
    try {
      if (typeof file.size === "number" && file.size > validator.LIMITS.bytes) {
        throw new Error("Soubor je příliš velký (max. 400 kB).");
      }
      const text = await file.text();
      if (text.length > validator.LIMITS.bytes) throw new Error("Soubor je příliš velký (max. 400 kB).");
      const checked = checkedProject(JSON.parse(text));
      // Commit only validated data. On any error, recover the previous blocks.
      replaced = true;
      workspace.clear();
      Blockly.serialization.workspaces.load(checked.workspace, workspace);
      fillDefaults(workspace.getAllBlocks(false));
      restoreProjectSettings(checked);
      if (requestPro) {window.dispatchEvent(new Event("shieldio:request-pro"));requestPro=false;}
      workspace.cleanUp();
      regenerate();autosave();
      window.dispatchEvent(new Event("shieldio:project-import"));
      if (statusEl) {
        statusEl.textContent = document.documentElement.lang === "en"
          ? "Blocks loaded. Review the generated C++ code and wiring before uploading to the board."
          : "Bloky načteny. Před nahráním do desky zkontroluj vygenerovaný C++ kód a zapojení.";
        statusEl.classList.remove("error");
      }
    } catch (error) {
      // Do not touch the workspace if validation already rejected the file.
      if (replaced) {
        Blockly.Events.disable();
        try {
          workspace.clear();
          Blockly.serialization.workspaces.load(backup, workspace);
          restoreProjectSettings(previousSettings);
        } finally { Blockly.Events.enable(); }
        regenerate();autosave();
      }
      const message = L("Soubor se nepodařilo načíst: ", "Could not load project: ") + error.message;
      if (statusEl) { statusEl.textContent = message; statusEl.classList.add("error"); }
      window.alert(message);
    } finally {
      loadInput.value = "";
    }
  });

  // code panel is hidden by default so the blocks canvas gets the full width —
  // "Zobrazit kód" splits the view, "Skrýt kód" gives the canvas back its space
  const grid = document.getElementById("blocklyGrid");
  const toggleBtn = document.getElementById("toggleCodeBtn");
  const splitter = document.getElementById("blocklySplitter");
  let savedSplit = 58;
  try { savedSplit = Number(localStorage.getItem("shieldio-blockly-split")) || 58; } catch {}
  let splitPercent = Math.min(75, Math.max(30, savedSplit));

  function applySplit(percent) {
    splitPercent = Math.min(75, Math.max(30, percent));
    grid.style.setProperty("--blockly-left", splitPercent + "%");
    splitter?.setAttribute("aria-valuenow", String(Math.round(splitPercent)));
    try { localStorage.setItem("shieldio-blockly-split", String(splitPercent)); } catch {}
    Blockly.svgResize(workspace);
  }
  applySplit(splitPercent);

  splitter?.addEventListener("pointerdown", event => {
    event.preventDefault();
    splitter.setPointerCapture(event.pointerId);
  });
  splitter?.addEventListener("pointermove", event => {
    if (!splitter.hasPointerCapture(event.pointerId)) return;
    const rect = grid.getBoundingClientRect();
    applySplit(((event.clientX - rect.left) / rect.width) * 100);
  });
  splitter?.addEventListener("keydown", event => {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    event.preventDefault();
    applySplit(splitPercent + (event.key === "ArrowRight" ? 2 : -2));
  });
  toggleBtn?.addEventListener("click", () => {
    const showing = grid.classList.toggle("code-visible");
    toggleBtn.textContent = showing ? "Skrýt kód" : "Zobrazit kód";
    toggleBtn.classList.toggle("active", showing);
    toggleBtn.setAttribute("aria-expanded", String(showing));
    Blockly.svgResize(workspace);
  });
  window.SHIELDIO_BLOCKS_READY = true;
  window.dispatchEvent(new Event("shieldio:editor-ready"));
});



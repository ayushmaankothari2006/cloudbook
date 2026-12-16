/**
 * CloudBook OneNote Ribbon Tabs Dispatcher
 * Bridges CloudBookInsertTab, CloudBookDrawTab, and CloudBookViewTab into CloudBookRibbon.
 */
(function (global) {
  'use strict';

  function renderTab(tabName) {
    const ribbon = document.getElementById('onenoteRibbon');
    if (!ribbon) return;

    const tab = String(tabName || '').toLowerCase();
    const layout = global.CloudBookRibbon?.getRibbonLayout?.() || 'simplified';

    if (tab === 'insert' && global.CloudBookInsertTab?.buildHtml) {
      ribbon.innerHTML = global.CloudBookInsertTab.buildHtml(layout);
    } else if (tab === 'draw' && global.CloudBookDrawTab?.buildHtml) {
      ribbon.innerHTML = global.CloudBookDrawTab.buildHtml(layout);
      global.CloudBookDrawTab.syncCanvasToNote?.();
    } else if (tab === 'view' && global.CloudBookViewTab?.buildHtml) {
      ribbon.innerHTML = global.CloudBookViewTab.buildHtml(layout);
    }
  }

  function onNoteLoaded(noteKey) {
    global.CloudBookRibbon?.onNoteLoaded?.(noteKey);
    global.CloudBookDrawTab?.onNoteLoaded?.(noteKey);
    global.CloudBookViewTab?.onNoteLoaded?.(noteKey);
  }

  function recordVersion(noteKey) {
    global.CloudBookViewTab?.recordVersion?.(noteKey);
  }

  function handleNoteDeleted(noteKey, noteObj) {
    global.CloudBookViewTab?.handleNoteDeleted?.(noteKey, noteObj);
  }

  global.CloudBookRibbonTabs = {
    renderTab,
    onNoteLoaded,
    recordVersion,
    handleNoteDeleted
  };
})(window);

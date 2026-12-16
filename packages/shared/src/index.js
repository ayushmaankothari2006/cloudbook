/**
 * @cloudbook/shared
 * Single source of truth for Supabase config, font catalogs, storage quotas, and block presets
 * shared across Web, Android, Windows, and future CloudBook targets.
 */
(function (root, factory) {
  const shared = factory();
  if (typeof module === 'object' && module.exports) {
    module.exports = shared;
  }
  if (root) {
    root.CloudBookShared = shared;
  }
})(typeof globalThis !== 'undefined' ? globalThis : window, function () {
  'use strict';

  const SUPABASE = Object.freeze({
    url: 'https://skngeodqgsiwykauvcsi.supabase.co',
    publishableKey: 'sb_publishable_3keVsjvae0XKNasnfGRNIQ_L0ACpwho',
    storageBucket: 'cloudbook-assets'
  });

  const STORAGE_QUOTA_BYTES = 500 * 1024 * 1024;

  const DEFAULT_RECENT_FONTS = Object.freeze([
    'Segoe UI Emoji',
    'Calibri',
    'Calibri Light'
  ]);

  const ONE_NOTE_FONT_FAMILIES = Object.freeze([
    'Arial',
    'Arial Black',
    'Book Antiqua',
    'Bookman Old Style',
    'Calibri',
    'Calibri Light',
    'Cambria',
    'Candara',
    'Century',
    'Century Gothic',
    'Century Schoolbook',
    'Comic Sans MS',
    'Consolas',
    'Constantia',
    'Corbel',
    'Courier New',
    'Franklin Gothic Book',
    'Franklin Gothic Medium',
    'Garamond',
    'Georgia',
    'Gill Sans MT',
    'Lucida Sans',
    'Lucida Sans Unicode',
    'Malgun Gothic',
    'Microsoft JhengHei',
    'Microsoft YaHei',
    'MS Gothic',
    'MS PGothic',
    'PMingLiU-ExtB',
    'Rockwell',
    'Segoe UI',
    'Segoe UI Emoji',
    'Segoe UI Light',
    'SimSun',
    'SimSun-ExtB',
    'Sylfaen',
    'Tahoma',
    'Times',
    'Times New Roman',
    'Trebuchet MS',
    'Tw Cen MT',
    'Verdana'
  ]);

  const FONT_SIZES = Object.freeze([8, 9, 10, 11, 12, 14, 16, 18, 20, 24, 26, 28, 36, 48, 72]);

  const DEFAULT_RECENT_SLASH_IDS = Object.freeze([
    'text',
    'h1',
    'todo',
    'bullet',
    'code',
    'callout'
  ]);

  const ROUTES = Object.freeze({
    home: '/',
    workspace: '/index.html',
    auth: '/auth.html',
    login: '/login.html',
    signup: '/signup.html'
  });

  return {
    SUPABASE,
    STORAGE_QUOTA_BYTES,
    DEFAULT_RECENT_FONTS,
    ONE_NOTE_FONT_FAMILIES,
    FONT_SIZES,
    DEFAULT_RECENT_SLASH_IDS,
    ROUTES
  };
});

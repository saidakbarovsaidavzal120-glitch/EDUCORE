/* ============================================================
   EDUCORE — Persistent store (localStorage) (global: Store)
   ============================================================ */
(function (global) {
  "use strict";

  var DB_KEY = "educore.db.v1";
  var SESSION_KEY = "educore.session.v1";
  var SCHEMA_VERSION = 3;

  var db = null;
  var listeners = [];

  function readRaw() {
    try {
      var raw = localStorage.getItem(DB_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch (e) {
      return null;
    }
  }

  function seedFresh() {
    var fresh = global.Seed.create();
    fresh.meta = { version: SCHEMA_VERSION, createdAt: new Date().toISOString() };
    localStorage.setItem(DB_KEY, JSON.stringify(fresh));
    return fresh;
  }

  function init(force) {
    if (db && !force) return db;
    var loaded = readRaw();
    if (!loaded || !loaded.meta || loaded.meta.version !== SCHEMA_VERSION) {
      loaded = seedFresh();
    }
    db = loaded;
    return db;
  }

  function get() {
    return init();
  }

  function save() {
    if (!db) return;
    try {
      localStorage.setItem(DB_KEY, JSON.stringify(db));
    } catch (e) {
      console.error("EDUCORE: saqlashda xatolik", e);
    }
  }

  function emit(topic) {
    listeners.forEach(function (fn) {
      try { fn(topic); } catch (e) { console.error(e); }
    });
  }

  function commit(topic) {
    save();
    emit(topic || "change");
  }

  function find(collection, id) {
    var list = get()[collection] || [];
    return list.find(function (i) { return i.id === id; }) || null;
  }

  function insert(collection, item) {
    var list = get()[collection];
    if (!list) return null;
    var id = item.id || global.U.uid(collection.slice(0, 2));
    var record = Object.assign({}, item, { id: id, createdAt: item.createdAt || new Date().toISOString() });
    list.unshift(record);
    return record;
  }

  function update(collection, id, patch) {
    var record = find(collection, id);
    if (!record) return null;
    Object.assign(record, patch, { updatedAt: new Date().toISOString() });
    return record;
  }

  function remove(collection, id) {
    var list = get()[collection] || [];
    var idx = list.findIndex(function (i) { return i.id === id; });
    if (idx === -1) return false;
    list.splice(idx, 1);
    return true;
  }

  function removeWhere(collection, predicate) {
    var list = get()[collection] || [];
    get()[collection] = list.filter(function (i) { return !predicate(i); });
  }

  function reset() {
    db = null;
    try { localStorage.removeItem(DB_KEY); } catch (e) {}
    init();
    emit("reset");
    return db;
  }

  function subscribe(fn) {
    listeners.push(fn);
    return function () {
      listeners = listeners.filter(function (l) { return l !== fn; });
    };
  }

  /* Synchronise between tabs */
  window.addEventListener("storage", function (e) {
    if (e.key === DB_KEY) {
      db = null;
      init();
      emit("external");
    }
  });

  global.Store = {
    init: init,
    get: get,
    save: save,
    commit: commit,
    find: find,
    insert: insert,
    update: update,
    remove: remove,
    removeWhere: removeWhere,
    reset: reset,
    subscribe: subscribe,
    SESSION_KEY: SESSION_KEY
  };
})(window);

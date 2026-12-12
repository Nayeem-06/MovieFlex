/* =========================================================================
   MovieFlex - Backend abstraction
   -------------------------------------------------------------------------
   Two interchangeable backends implement the same small data-access contract:

     init()                 -> Promise   load/prepare data
     all(name)              -> array
     find(name, predicate)  -> array
     one(name, predicate)   -> object|null
     byId(name, id)         -> object|null
     insert(name, obj)      -> object (assigns id if missing)
     update(name, id, patch)-> object|null
     remove(name, id)       -> boolean
     whereRelated(name, key, value) -> array
     persist()              -> void

   MockBackend  : localStorage-backed, default, works offline with seed data.
   SupabaseBackend : thin stub. Real queries are added when credentials exist;
                     until then it transparently falls back to mock behaviour
                     so the UI never breaks.

   Auth/session helpers live here too so both modes behave the same.
   ========================================================================= */
window.MF = window.MF || {};

MF.backend = (function () {
  "use strict";
  var U = MF.util;
  var state = null;
  var mode = "mock";

  /* ------------------------------ Mock store ----------------------------- */
  function loadMock() {
    var raw = null;
    try {
      raw = localStorage.getItem(MF.config.storageKey);
    } catch (e) {
      raw = null;
    }
    if (raw) {
      try {
        state = JSON.parse(raw);
      } catch (e) {
        state = null;
      }
    }
    if (!state || !state.movies) {
      var seedModule = window.MF && window.MF.seed_excel ? window.MF.seed_excel : window.MF.seed;
      state = seedModule.build();
      persistMock();
    }
  }
  function persistMock() {
    try {
      localStorage.setItem(MF.config.storageKey, JSON.stringify(state));
    } catch (e) {
      /* quota / private mode — ignore, app still works in-memory */
    }
  }

  /* ------------------------------ Contract ------------------------------- */
  var api = {
    mode: function () {
      return mode;
    },
    isMock: function () {
      return mode === "mock";
    },
    init: function () {
      if (MF.config.useSupabase && MF.config.supabaseUrl && MF.config.supabaseAnonKey) {
        return initSupabase().catch(function () {
          mode = "mock";
          loadMock();
        });
      }
      mode = "mock";
      loadMock();
      return Promise.resolve();
    },
    resetDemo: function () {
      var seedModule = window.MF && window.MF.seed_excel ? window.MF.seed_excel : window.MF.seed;
      state = seedModule.fresh();
      persistMock();
      return state;
    },

    all: function (name) {
      return (state[name] || []).slice();
    },
    find: function (name, pred) {
      return (state[name] || []).filter(pred);
    },
    one: function (name, pred) {
      var arr = state[name] || [];
      for (var i = 0; i < arr.length; i++) if (pred(arr[i])) return arr[i];
      return null;
    },
    byId: function (name, id) {
      var arr = state[name] || [];
      for (var i = 0; i < arr.length; i++) if (arr[i].id === id) return arr[i];
      return null;
    },
    insert: function (name, obj) {
      var copy = Object.assign({}, obj);
      if (!copy.id) copy.id = U.uid(name.slice(0, 2));
      state[name] = state[name] || [];
      state[name].push(copy);
      persistMock();
      return copy;
    },
    update: function (name, id, patch) {
      var arr = state[name] || [];
      for (var i = 0; i < arr.length; i++) {
        if (arr[i].id === id) {
          arr[i] = Object.assign({}, arr[i], patch);
          persistMock();
          return arr[i];
        }
      }
      return null;
    },
    remove: function (name, id) {
      var arr = state[name] || [];
      var before = arr.length;
      state[name] = arr.filter(function (r) {
        return r.id !== id;
      });
      persistMock();
      return state[name].length < before;
    },
    removeWhere: function (name, pred) {
      var arr = state[name] || [];
      state[name] = arr.filter(function (r) {
        return !pred(r);
      });
      persistMock();
    },
    whereRelated: function (name, key, value) {
      return (state[name] || []).filter(function (r) {
        return r[key] === value;
      });
    },
    persist: function () {
      if (mode === "mock") persistMock();
    },
    raw: function () {
      return state;
    },
  };

  /* --------------------------- Supabase stub ----------------------------- */
  function initSupabase() {
    // Real implementation will create MF.supabaseClient and run live queries.
    // For now we resolve so the app remains fully usable; set useSupabase=true
    // only after wiring the queries in services.
    mode = "supabase-stub";
    loadMock(); // operate on local data until live queries are implemented
    return Promise.resolve();
  }

  /* ------------------------- Session management -------------------------- */
  var session = {
    currentUserId: function () {
      try {
        var raw = localStorage.getItem(MF.config.sessionKey);
        return raw ? JSON.parse(raw).userId : null;
      } catch (e) {
        return null;
      }
    },
    set: function (userId) {
      try {
        localStorage.setItem(
          MF.config.sessionKey,
          JSON.stringify({ userId: userId })
        );
      } catch (e) {}
    },
    clear: function () {
      try {
        localStorage.removeItem(MF.config.sessionKey);
      } catch (e) {}
    },
  };

  return {
    api: api,
    session: session,
    _setState: function (s) {
      state = s;
    },
  };
})();
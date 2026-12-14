/**
 * JobSphere - Local Storage Management Module
 * Provides safe JSON serialization, one-time initialization without overwriting
 * user data, and reusable CRUD operations for browser Local Storage collections.
 */
(function (root) {
  'use strict';

  var JobSphere = (root.JobSphere = root.JobSphere || {});

  function getStorageBackend() {
    try {
      if (typeof root !== 'undefined' && root.localStorage) {
        return root.localStorage;
      }
      if (typeof localStorage !== 'undefined') {
        return localStorage;
      }
    } catch (err) {
      return null;
    }
    return null;
  }

  /**
   * Checks whether browser localStorage is accessible.
   */
  function isStorageAvailable() {
    var store = getStorageBackend();
    if (!store) return false;
    try {
      var probeKey = '__jobsphere_probe__';
      store.setItem(probeKey, '1');
      store.removeItem(probeKey);
      return true;
    } catch (err) {
      return false;
    }
  }

  /**
   * Deep-clones plain JSON-serializable data so caller mutations never affect seeds.
   */
  function cloneData(data) {
    return JSON.parse(JSON.stringify(data));
  }

  /**
   * Checks whether a key already exists in Local Storage.
   */
  function hasStorageKey(key) {
    var store = getStorageBackend();
    if (!store) return false;
    try {
      return store.getItem(key) !== null;
    } catch (err) {
      return false;
    }
  }

  /**
   * Reads and parses JSON data from Local Storage.
   * Returns fallback if the key is missing or contains invalid JSON.
   */
  function readStorage(key, fallback) {
    var store = getStorageBackend();
    if (!store) return fallback !== undefined ? cloneData(fallback) : null;
    try {
      var raw = store.getItem(key);
      if (raw === null) {
        return fallback !== undefined ? cloneData(fallback) : null;
      }
      return JSON.parse(raw);
    } catch (err) {
      return fallback !== undefined ? cloneData(fallback) : null;
    }
  }

  /**
   * Serializes and saves data into Local Storage using JSON.stringify().
   */
  function writeStorage(key, value) {
    var store = getStorageBackend();
    if (!store) return false;
    try {
      store.setItem(key, JSON.stringify(value));
      return true;
    } catch (err) {
      return false;
    }
  }

  /**
   * Removes a key from Local Storage.
   */
  function removeStorage(key) {
    var store = getStorageBackend();
    if (!store) return false;
    try {
      store.removeItem(key);
      return true;
    } catch (err) {
      return false;
    }
  }

  /**
   * Initializes a Local Storage collection ONLY if it does not already exist.
   * Preserves user-added, updated, or deleted records across page reloads.
   */
  function initStorageIfMissing(key, defaultData) {
    if (!hasStorageKey(key)) {
      var seed = cloneData(defaultData);
      writeStorage(key, seed);
      return seed;
    }
    var existing = readStorage(key, defaultData);
    return Array.isArray(defaultData) && !Array.isArray(existing)
      ? cloneData(defaultData)
      : existing;
  }

  /**
   * Retrieves all items from an array collection stored in Local Storage.
   */
  function getAllItems(key) {
    var items = readStorage(key, []);
    return Array.isArray(items) ? items : [];
  }

  /**
   * Finds a single item by its unique ID field.
   */
  function getItemById(key, idField, idValue) {
    if (!idValue) return null;
    var items = getAllItems(key);
    for (var i = 0; i < items.length; i++) {
      if (items[i] && items[i][idField] === idValue) {
        return items[i];
      }
    }
    return null;
  }

  /**
   * Creates and stores a new item in a collection, enforcing unique IDs.
   */
  function createItem(key, item, idField) {
    if (!item || !item[idField]) {
      throw new Error('Item must include a non-empty "' + idField + '" property.');
    }
    var items = getAllItems(key);
    for (var i = 0; i < items.length; i++) {
      if (items[i] && items[i][idField] === item[idField]) {
        throw new Error('An item with ' + idField + ' "' + item[idField] + '" already exists.');
      }
    }
    var newItem = cloneData(item);
    items.push(newItem);
    writeStorage(key, items);
    return newItem;
  }

  /**
   * Updates an existing item by ID and persists the collection.
   */
  function updateItem(key, idField, idValue, updates) {
    var items = getAllItems(key);
    for (var i = 0; i < items.length; i++) {
      if (items[i] && items[i][idField] === idValue) {
        var merged = Object.assign({}, items[i], cloneData(updates));
        merged[idField] = idValue; // Protect primary identifier
        items[i] = merged;
        writeStorage(key, items);
        return merged;
      }
    }
    return null;
  }

  /**
   * Deletes an item by ID from Local Storage. Returns true if an item was removed.
   */
  function deleteItem(key, idField, idValue) {
    var items = getAllItems(key);
    var nextItems = items.filter(function (item) {
      return !item || item[idField] !== idValue;
    });
    if (nextItems.length === items.length) {
      return false;
    }
    writeStorage(key, nextItems);
    return true;
  }

  /**
   * Validates that a link uses a safe protocol (http/https/mailto or relative .html path).
   */
  function isSafeHref(url) {
    if (typeof url !== 'string') return false;
    var trimmed = url.trim();
    if (!trimmed) return false;
    if (/^(https?:|mailto:)/i.test(trimmed)) return true;
    if (/^[a-zA-Z0-9_./-]+\.html([?#].*)?$/.test(trimmed)) return true;
    if (/^#[a-zA-Z0-9_-]+$/.test(trimmed)) return true;
    return false;
  }

  var api = {
    isStorageAvailable: isStorageAvailable,
    hasStorageKey: hasStorageKey,
    readStorage: readStorage,
    writeStorage: writeStorage,
    removeStorage: removeStorage,
    initStorageIfMissing: initStorageIfMissing,
    getAllItems: getAllItems,
    getItemById: getItemById,
    createItem: createItem,
    updateItem: updateItem,
    deleteItem: deleteItem,
    isSafeHref: isSafeHref
  };

  JobSphere.storage = api;

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
})(typeof window !== 'undefined' ? window : globalThis);

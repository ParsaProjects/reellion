(function () {
  "use strict";

  window.Krillion = window.Krillion || {};

  const ROOM_PREFIX = "reelion-";
  const CODE_CHARS = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";

  let peer = null;
  let conn = null;
  let joinTimer = null;
  let activeCallbacks = {};
  let activeRole = null;
  let activeCode = null;
  let activeName = "Player 1";
  let activeReelTitle = "Daily Screening";

  function generateCode() {
    let out = "";
    for (let i = 0; i < 4; i++) {
      out += CODE_CHARS.charAt(Math.floor(Math.random() * CODE_CHARS.length));
    }
    return out;
  }

  function normalizeRoomCode(raw) {
    if (!raw) return "";
    let str = String(raw).trim();
    if (str.indexOf("room=") !== -1) {
      const m = str.match(/[?&]room=([A-Za-z0-9]+)/);
      if (m) str = m[1];
    }
    return str.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 8);
  }

  function buildInviteUrl(code) {
    const base = window.location.origin !== "null"
      ? window.location.origin + window.location.pathname
      : window.location.href.split("?")[0];
    return base + "?room=" + encodeURIComponent(code);
  }

  function isAvailable() {
    return typeof window.Peer === "function";
  }

  function isConnected() {
    return Boolean(conn && conn.open);
  }

  function getRole() {
    return activeRole;
  }

  function getRoomCode() {
    return activeCode;
  }

  function clearJoinTimer() {
    if (joinTimer) {
      clearTimeout(joinTimer);
      joinTimer = null;
    }
  }

  function disconnect() {
    clearJoinTimer();
    activeCallbacks = {};
    activeRole = null;
    activeCode = null;
    if (conn) {
      try { conn.close(); } catch (e) {}
      conn = null;
    }
    if (peer) {
      try { peer.destroy(); } catch (e) {}
      peer = null;
    }
  }

  function wireConnection(c, role) {
    conn = c;
    c.on("open", function () {
      clearJoinTimer();
      c.send({
        type: "hello",
        name: activeName,
        reelTitle: activeReelTitle
      });
    });

    c.on("data", function (data) {
      if (!data || typeof data !== "object") return;
      if (data.type === "hello") {
        if (role === "host" && activeCallbacks.onPeerJoined) {
          activeCallbacks.onPeerJoined(String(data.name || "Guest").slice(0, 18));
        } else if (role === "guest" && activeCallbacks.onConnected) {
          activeCallbacks.onConnected(
            String(data.name || "Host").slice(0, 18),
            String(data.reelTitle || "Movie Showdown")
          );
        }
        return;
      }
      if (activeCallbacks.onMessage) {
        activeCallbacks.onMessage(data);
      }
    });

    c.on("close", function () {
      const cb = activeCallbacks.onDisconnect;
      conn = null;
      if (cb) cb();
    });

    c.on("error", function (err) {
      if (activeCallbacks.onError) {
        activeCallbacks.onError(err && err.message ? err.message : "Connection error.");
      }
    });
  }

  function hostRoom(myName, reelTitle, callbacks) {
    disconnect();
    if (!isAvailable()) {
      if (callbacks && callbacks.onError) {
        callbacks.onError("Online PeerJS library is unavailable.");
      }
      return;
    }

    activeCallbacks = callbacks || {};
    activeRole = "host";
    activeName = (myName || "Player 1").trim().slice(0, 18) || "Player 1";
    activeReelTitle = reelTitle || "Movie Showdown";

    let attempts = 0;
    function tryCreate() {
      const code = generateCode();
      activeCode = code;
      const p = new window.Peer(ROOM_PREFIX + code);
      peer = p;

      p.on("open", function () {
        if (activeCallbacks.onRoomReady) {
          activeCallbacks.onRoomReady(code, buildInviteUrl(code));
        }
      });

      p.on("connection", function (incomingConn) {
        if (conn && conn.open) {
          incomingConn.close();
          return;
        }
        wireConnection(incomingConn, "host");
      });

      p.on("error", function (err) {
        if (err && err.type === "unavailable-id" && attempts < 4) {
          attempts += 1;
          try { p.destroy(); } catch (e) {}
          tryCreate();
          return;
        }
        try { p.destroy(); } catch (e) {}
        peer = null;
        if (activeCallbacks.onError) {
          activeCallbacks.onError(err && err.message ? err.message : "Could not host online room.");
        }
      });
    }

    tryCreate();
  }

  function joinRoom(rawCode, myName, callbacks) {
    disconnect();
    if (!isAvailable()) {
      if (callbacks && callbacks.onError) {
        callbacks.onError("Online PeerJS library is unavailable.");
      }
      return;
    }

    const code = normalizeRoomCode(rawCode);
    if (!code || code.length < 4) {
      if (callbacks && callbacks.onError) {
        callbacks.onError("Enter a valid 4-character room code or invite link.");
      }
      return;
    }

    activeCallbacks = callbacks || {};
    activeRole = "guest";
    activeCode = code;
    activeName = (myName || "Player 2").trim().slice(0, 18) || "Player 2";

    const p = new window.Peer();
    peer = p;

    clearJoinTimer();
    joinTimer = setTimeout(function () {
      joinTimer = null;
      if (!conn || !conn.open) {
        const onErr = activeCallbacks.onError;
        disconnect();
        if (onErr) {
          onErr("Timed out connecting to room " + code + ".");
        }
      }
    }, 12000);

    p.on("open", function () {
      if (peer !== p) return;
      const c = p.connect(ROOM_PREFIX + code, { reliable: true });
      wireConnection(c, "guest");
    });

    p.on("error", function (err) {
      clearJoinTimer();
      const msg = (err && err.type === "peer-unavailable")
        ? "Room " + code + " was not found or has closed."
        : (err && err.message ? err.message : "Could not join room.");
      if (activeCallbacks.onError) {
        activeCallbacks.onError(msg);
      }
    });
  }

  function send(msg) {
    if (conn && conn.open) {
      conn.send(msg);
      return true;
    }
    return false;
  }

  window.Krillion.Online = {
    isAvailable: isAvailable,
    isConnected: isConnected,
    getRole: getRole,
    getRoomCode: getRoomCode,
    normalizeRoomCode: normalizeRoomCode,
    buildInviteUrl: buildInviteUrl,
    hostRoom: hostRoom,
    joinRoom: joinRoom,
    send: send,
    disconnect: disconnect
  };
})();

import React, { useState, useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import {
  SquarePen,
  Settings,
  X,
  Search,
  MoreHorizontal,
  Pencil,
  Trash2,
  Check,
  ArrowRight,
  Lock,
} from "lucide-react";

function groupConversationsByDate(conversations) {
  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const dayMs = 24 * 60 * 60 * 1000;

  const groups = [
    { label: "Today", items: [] },
    { label: "Yesterday", items: [] },
    { label: "3 days ago", items: [] },
    { label: "7 days ago", items: [] },
    { label: "Last 30 days", items: [] },
  ];

  for (const conv of conversations) {
    const ts = new Date(conv.updatedAt || conv.createdAt || Date.now()).getTime();
    const diffDays = (startOfToday - ts) / dayMs;

    if (diffDays <= 0) groups[0].items.push(conv);
    else if (diffDays <= 1) groups[1].items.push(conv);
    else if (diffDays <= 3) groups[2].items.push(conv);
    else if (diffDays <= 7) groups[3].items.push(conv);
    else groups[4].items.push(conv);
  }

  return groups.filter((g) => g.items.length > 0);
}

export function Sidebar({
  conversations,
  activeId,
  collapsed,
  onToggleCollapse,
  onNewChat,
  onSelect,
  onRename,
  onDelete,
}) {
  const [search, setSearch] = useState("");
  const [editingId, setEditingId] = useState(null);
  const [editTitle, setEditTitle] = useState("");
  const [menuId, setMenuId] = useState(null);
  const menuRef = useRef(null);

  useEffect(() => {
    const onDocClick = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setMenuId(null);
      }
    };
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, []);

  const filtered = conversations.filter((c) =>
    (c.title || "").toLowerCase().includes(search.trim().toLowerCase())
  );
  const grouped = groupConversationsByDate(filtered);

  const startEdit = (conv, e) => {
    e.stopPropagation();
    setMenuId(null);
    setEditingId(conv.id);
    setEditTitle(conv.title || "");
  };

  const commitEdit = async (id, e) => {
    e?.stopPropagation?.();
    const trimmed = editTitle.trim();
    if (trimmed) {
      await onRename(id, trimmed);
    }
    setEditingId(null);
    setEditTitle("");
  };

  const cancelEdit = (e) => {
    e?.stopPropagation?.();
    setEditingId(null);
    setEditTitle("");
  };

  return (
    <>
      <div
        className={`sidebar-backdrop ${!collapsed ? "visible" : ""}`}
        onClick={onToggleCollapse}
        aria-hidden="true"
      />
      <aside className={`sidebar ${collapsed ? "collapsed" : ""}`}>
        <div className="sidebar-top">
          <div className="sidebar-top-left">
            <button
              type="button"
              className="sidebar-icon-btn"
              onClick={onNewChat}
              title="New chat"
              aria-label="New chat"
            >
              <SquarePen size={18} />
            </button>
            <Link
              to="/settings"
              className="sidebar-icon-btn"
              title="Settings & Usage"
              aria-label="Settings"
            >
              <Settings size={18} />
            </Link>
          </div>
          <button
            type="button"
            className="sidebar-icon-btn"
            onClick={onToggleCollapse}
            title="Close sidebar"
            aria-label="Close sidebar"
          >
            <X size={18} />
          </button>
        </div>

        <div className="sidebar-search">
          <input
            type="text"
            placeholder="Search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            aria-label="Search conversations"
          />
          <Search size={16} />
        </div>

        <div className="conversation-list">
          {grouped.length === 0 ? (
            <div className="conv-empty">
              {search ? "No matching chats." : "No conversations yet. Start asking Jury!"}
            </div>
          ) : (
            grouped.map((group) => (
              <div key={group.label}>
                <div className="conv-group-label">{group.label}</div>
                <div className="conv-group-items">
                  {group.items.map((conv) => {
                    const isActive = conv.id === activeId;
                    const isEditing = editingId === conv.id;
                    const isMenuOpen = menuId === conv.id;

                    return (
                      <div
                        key={conv.id}
                        className={`conv-item ${isActive ? "active" : ""}`}
                        onClick={() => !isEditing && onSelect(conv.id)}
                        role="button"
                        tabIndex={0}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" && !isEditing) onSelect(conv.id);
                        }}
                      >
                        {isEditing ? (
                          <>
                            <input
                              className="conv-rename-input"
                              value={editTitle}
                              autoFocus
                              onClick={(e) => e.stopPropagation()}
                              onChange={(e) => setEditTitle(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === "Enter") commitEdit(conv.id, e);
                                if (e.key === "Escape") cancelEdit(e);
                              }}
                            />
                            <button
                              type="button"
                              className="icon-btn sm"
                              onClick={(e) => commitEdit(conv.id, e)}
                              title="Save"
                            >
                              <Check size={14} />
                            </button>
                            <button
                              type="button"
                              className="icon-btn sm"
                              onClick={cancelEdit}
                              title="Cancel"
                            >
                              <X size={14} />
                            </button>
                          </>
                        ) : (
                          <>
                            <span className="conv-title">{conv.title || "New chat"}</span>
                            <div
                              className="conv-more-wrap"
                              ref={isMenuOpen ? menuRef : null}
                            >
                              <button
                                type="button"
                                className="icon-btn sm"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setMenuId(isMenuOpen ? null : conv.id);
                                }}
                                title="More options"
                                aria-label="Conversation options"
                              >
                                <MoreHorizontal size={15} />
                              </button>
                              {isMenuOpen && (
                                <div className="conv-item-popover" role="menu">
                                  <button
                                    type="button"
                                    className="popover-item"
                                    onClick={(e) => startEdit(conv, e)}
                                  >
                                    <Pencil size={13} /> Rename
                                  </button>
                                  <button
                                    type="button"
                                    className="popover-item danger"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      setMenuId(null);
                                      onDelete(conv.id);
                                    }}
                                  >
                                    <Trash2 size={13} /> Delete
                                  </button>
                                </div>
                              )}
                            </div>
                          </>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            ))
          )}
        </div>

        <Link to="/settings" className="sidebar-promo">
          <div className="sidebar-promo-title">
            <Lock size={13} style={{ marginRight: 5, verticalAlign: "-1px", color: "var(--accent-bright)" }} />
            <span>Connect</span> live AI API to unlock full model power
          </div>
          <div className="sidebar-promo-sub">
            Switch from mock mode to OpenAI or MongoDB Atlas
          </div>
          <span className="sidebar-promo-arrow">
            <ArrowRight size={15} />
          </span>
        </Link>
      </aside>
    </>
  );
}

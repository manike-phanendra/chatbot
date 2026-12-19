import React, { useState } from "react";
import {
  Sparkles,
  Plus,
  Search,
  MessageSquare,
  Pencil,
  Trash2,
  Check,
  X,
  PanelLeftClose,
} from "lucide-react";
import { UserMenu } from "./UserMenu";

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

  const filtered = conversations.filter((c) =>
    (c.title || "").toLowerCase().includes(search.trim().toLowerCase())
  );

  const startEdit = (conv, e) => {
    e.stopPropagation();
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
        <div className="sidebar-header">
          <div className="brand">
            <span className="brand-icon">
              <Sparkles size={18} />
            </span>
            <span>Jury</span>
          </div>
          <button
            type="button"
            className="icon-btn"
            onClick={onToggleCollapse}
            title="Collapse sidebar"
            aria-label="Collapse sidebar"
          >
            <PanelLeftClose size={18} />
          </button>
        </div>

        <button type="button" className="new-chat-btn" onClick={onNewChat}>
          <Plus size={17} />
          New chat
        </button>

        <div className="sidebar-search">
          <Search size={14} />
          <input
            type="text"
            placeholder="Search conversations…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            aria-label="Search conversations"
          />
        </div>

        <div className="conversation-list">
          {filtered.length === 0 ? (
            <div className="conv-empty">
              {search ? "No matching chats." : "No conversations yet. Start a new chat!"}
            </div>
          ) : (
            filtered.map((conv) => {
              const isActive = conv.id === activeId;
              const isEditing = editingId === conv.id;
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
                  <MessageSquare size={15} style={{ flexShrink: 0, opacity: 0.75 }} />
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
                        title="Save title"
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
                      <div className="conv-actions">
                        <button
                          type="button"
                          className="icon-btn sm"
                          onClick={(e) => startEdit(conv, e)}
                          title="Rename chat"
                          aria-label="Rename chat"
                        >
                          <Pencil size={13} />
                        </button>
                        <button
                          type="button"
                          className="icon-btn sm danger"
                          onClick={(e) => {
                            e.stopPropagation();
                            onDelete(conv.id);
                          }}
                          title="Delete chat"
                          aria-label="Delete chat"
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </>
                  )}
                </div>
              );
            })
          )}
        </div>

        <UserMenu />
      </aside>
    </>
  );
}

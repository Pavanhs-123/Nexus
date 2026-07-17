"use client";

import { useEffect, useState, useRef, useCallback } from "react";
import { 
  Plus, 
  Search, 
  Trash2, 
  Edit, 
  Eye, 
  LoaderCircle, 
  Tag, 
  X, 
  FileText, 
  Check,
  Calendar,
  AlertCircle
} from "lucide-react";
import { parseMarkdown } from "@/lib/markdown";

interface Note {
  id: string;
  title: string;
  content: string;
  tags: string[];
  createdAt: string;
  updatedAt: string;
}

export function NotesWorkspace() {
  const [notes, setNotes] = useState<Note[]>([]);
  const [selectedNoteId, setSelectedNoteId] = useState<string | null>(null);
  
  // Note edit states (for optimistic local updates before autosave)
  const [editTitle, setEditTitle] = useState("");
  const [editContent, setEditContent] = useState("");
  const [editTags, setEditTags] = useState<string[]>([]);
  
  // Search & Filter states
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedTag, setSelectedTag] = useState<string | null>(null);
  
  // UI states
  const [loading, setLoading] = useState(true);
  const [saveStatus, setSaveStatus] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [activeEditorTab, setActiveEditorTab] = useState<"edit" | "preview">("edit");
  const [tagInput, setTagInput] = useState("");

  const saveTimerRef = useRef<NodeJS.Timeout | null>(null);
  const activeNoteRef = useRef<string | null>(null);

  // Refs for tracking active editor values safely without closures/triggering loop re-renders
  const editTitleRef = useRef(editTitle);
  const editContentRef = useRef(editContent);
  const editTagsRef = useRef(editTags);

  // Keep refs in sync with states in a useEffect
  useEffect(() => {
    editTitleRef.current = editTitle;
    editContentRef.current = editContent;
    editTagsRef.current = editTags;
  }, [editTitle, editContent, editTags]);

  // Call the PATCH API
  const saveNote = useCallback(async (id: string, data: { title: string; content: string; tags: string[] }) => {
    try {
      const res = await fetch(`/api/notes/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (res.ok) {
        setSaveStatus("saved");
        const updated = await res.json();
        setNotes((prev) =>
          prev.map((n) => (n.id === id ? updated : n))
        );
      } else {
        setSaveStatus("error");
      }
    } catch (err: unknown) {
      console.error("Autosave failed:", err instanceof Error ? err.message : "Unknown error");
      setSaveStatus("error");
    }
  }, []);

  // Triggers immediate save (stable dependencies since it reads from refs)
  const triggerSaveImmediately = useCallback(() => {
    if (selectedNoteId && saveStatus === "saving") {
      saveNote(selectedNoteId, {
        title: editTitleRef.current,
        content: editContentRef.current,
        tags: editTagsRef.current,
      });
    }
  }, [selectedNoteId, saveStatus, saveNote]);

  // Select a note to view/edit (stable dependencies)
  const selectNote = useCallback((note: Note) => {
    // Save any pending changes before switching
    if (saveTimerRef.current) {
      clearTimeout(saveTimerRef.current);
      triggerSaveImmediately();
    }
    
    setSelectedNoteId(note.id);
    setEditTitle(note.title);
    setEditContent(note.content);
    setEditTags(note.tags);
    setSaveStatus("idle");
    activeNoteRef.current = note.id;
  }, [triggerSaveImmediately]);

  // Fetch all notes (stable dependencies)
  const fetchNotes = useCallback(async (selectFirst = false) => {
    try {
      setLoading(true);
      const res = await fetch("/api/notes");
      if (res.ok) {
        const data = await res.json();
        setNotes(data);
        if (selectFirst && data.length > 0) {
          selectNote(data[0]);
        }
      }
    } catch (err: unknown) {
      console.error("Failed to load notes:", err instanceof Error ? err.message : "Unknown error");
    } finally {
      setLoading(false);
    }
  }, [selectNote]);

  // Fetch only once on mount! (stable deps since fetchNotes is stable)
  useEffect(() => {
    const timer = setTimeout(() => {
      fetchNotes(true);
    }, 0);
    return () => {
      clearTimeout(timer);
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Create a new note
  const createNote = async () => {
    try {
      setSaveStatus("saving");
      const res = await fetch("/api/notes", { method: "POST" });
      if (res.ok) {
        const newNote = await res.json();
        setNotes((prev) => [newNote, ...prev]);
        selectNote(newNote);
        setSaveStatus("saved");
      } else {
        setSaveStatus("error");
      }
    } catch (err: unknown) {
      console.error("Create note failed:", err instanceof Error ? err.message : "Unknown error");
      setSaveStatus("error");
    }
  };

  // Delete a note
  const deleteNote = async (id: string) => {
    if (!confirm("Are you sure you want to delete this note?")) return;
    
    try {
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
      
      const res = await fetch(`/api/notes/${id}`, { method: "DELETE" });
      if (res.ok) {
        setNotes((prev) => prev.filter((n) => n.id !== id));
        if (selectedNoteId === id) {
          setSelectedNoteId(null);
          setEditTitle("");
          setEditContent("");
          setEditTags([]);
          activeNoteRef.current = null;
        }
      }
    } catch (err: unknown) {
      console.error("Delete note failed:", err instanceof Error ? err.message : "Unknown error");
    }
  };

  // Autosave triggers when title, content, or tags change
  const handleFieldChange = (
    field: "title" | "content" | "tags",
    value: string | string[]
  ) => {
    if (!selectedNoteId) return;

    let nextTitle = editTitle;
    let nextContent = editContent;
    let nextTags = editTags;

    // Optimistically update local states & refs
    if (field === "title") {
      nextTitle = value as string;
      setEditTitle(nextTitle);
      editTitleRef.current = nextTitle;
    }
    if (field === "content") {
      nextContent = value as string;
      
      // Auto-generate title if it's currently empty or "Untitled Note"
      if (editTitle === "" || editTitle === "Untitled Note") {
        const firstLine = nextContent.trim().split("\n")[0];
        const cleanedTitle = firstLine.replace(/^[#\s*-_]+/, "").trim();
        if (cleanedTitle && cleanedTitle.length > 0 && cleanedTitle.length < 50) {
          nextTitle = cleanedTitle;
          setEditTitle(nextTitle);
          editTitleRef.current = nextTitle;
        }
      }
      
      setEditContent(nextContent);
      editContentRef.current = nextContent;
    }
    if (field === "tags") {
      nextTags = value as string[];
      setEditTags(nextTags);
      editTagsRef.current = nextTags;
    }

    // Optimistically update notes list so sidebar matches typing instantly
    setNotes((prev) =>
      prev.map((n) =>
        n.id === selectedNoteId
          ? {
              ...n,
              title: nextTitle,
              content: nextContent,
              tags: nextTags,
              updatedAt: new Date().toISOString(),
            }
          : n
      )
    );

    // Set save status and queue timer using the refs
    setSaveStatus("saving");
    if (saveTimerRef.current) clearTimeout(saveTimerRef.current);

    saveTimerRef.current = setTimeout(() => {
      saveNote(selectedNoteId, {
        title: editTitleRef.current,
        content: editContentRef.current,
        tags: editTagsRef.current,
      });
    }, 1000);
  };

  // Add Tag
  const handleAddTag = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" || e.key === ",") {
      e.preventDefault();
      const tag = tagInput.trim().toLowerCase();
      if (tag && !editTags.includes(tag)) {
        const nextTags = [...editTags, tag];
        handleFieldChange("tags", nextTags);
      }
      setTagInput("");
    }
  };

  // Remove Tag
  const handleRemoveTag = (tagToRemove: string) => {
    const nextTags = editTags.filter((t) => t !== tagToRemove);
    handleFieldChange("tags", nextTags);
  };

  // Gather unique tags for filtering sidebar
  const allUniqueTags = Array.from(
    new Set(notes.flatMap((n) => n.tags || []))
  ).sort();

  // Filter notes
  const filteredNotes = notes.filter((n) => {
    const matchesSearch =
      n.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      n.content.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesTag = selectedTag ? n.tags.includes(selectedTag) : true;
    return matchesSearch && matchesTag;
  });

  const selectedNote = notes.find((n) => n.id === selectedNoteId);

  return (
    <div className="notes-workspace-container" style={{ height: "calc(100vh - 180px)", minHeight: "500px" }}>
      {/* LEFT SIDE PANEL: Notes List */}
      <aside className="panel notes-list-panel" style={{ display: "flex", flexDirection: "column", gap: "16px", padding: "18px", height: "100%", overflow: "hidden" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <h2 style={{ fontSize: "16px", margin: 0, fontWeight: 700 }}>Notes</h2>
          <button 
            className="new-note" 
            onClick={createNote}
            style={{ padding: "6px 10px", fontSize: "12px", display: "flex", alignItems: "center", gap: "4px" }}
          >
            <Plus size={14} /> New
          </button>
        </div>

        {/* Search Bar */}
        <div style={{ position: "relative", width: "100%" }}>
          <Search size={14} style={{ position: "absolute", left: "10px", top: "50%", transform: "translateY(-50%)", color: "var(--muted)" }} />
          <input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search notes..."
            style={{ width: "100%", padding: "8px 10px 8px 30px", border: "1px solid var(--border)", borderRadius: "8px", background: "var(--bg)", color: "var(--ink)", fontSize: "13px" }}
          />
          {searchQuery && (
            <button 
              onClick={() => setSearchQuery("")} 
              style={{ position: "absolute", right: "10px", top: "50%", transform: "translateY(-50%)", border: 0, background: "transparent", cursor: "pointer", color: "var(--muted)" }}
            >
              <X size={12} />
            </button>
          )}
        </div>

        {/* Notes Items List */}
        <div style={{ flex: 1, overflowY: "auto", display: "flex", flexDirection: "column", gap: "6px" }} className="notes-scroll">
          {loading ? (
            <div style={{ display: "flex", justifyContent: "center", alignItems: "center", height: "100px", color: "var(--muted)" }}>
              <LoaderCircle className="spin" size={20} />
            </div>
          ) : filteredNotes.length === 0 ? (
            <div style={{ textAlign: "center", padding: "30px 10px", color: "var(--muted)", fontSize: "13px" }}>
              <FileText size={24} style={{ margin: "0 auto 10px", display: "block", opacity: 0.5 }} />
              No notes found.
            </div>
          ) : (
            filteredNotes.map((note) => {
              const isActive = note.id === selectedNoteId;
              return (
                <div
                  key={note.id}
                  onClick={() => selectNote(note)}
                  style={{
                    padding: "12px",
                    borderRadius: "8px",
                    cursor: "pointer",
                    background: isActive ? "var(--accent-soft)" : "transparent",
                    border: isActive ? "1px solid var(--accent)" : "1px solid transparent",
                    transition: "all 0.15s ease",
                    display: "flex",
                    flexDirection: "column",
                    gap: "6px"
                  }}
                  className="note-list-item"
                >
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "8px" }}>
                    <h3 style={{ fontSize: "13px", fontWeight: isActive ? 700 : 600, margin: 0, color: isActive ? "var(--accent)" : "var(--ink)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", width: "100%" }}>
                      {note.title || "Untitled Note"}
                    </h3>
                  </div>
                  <p style={{ fontSize: "11px", color: "var(--muted)", margin: 0, overflow: "hidden", textOverflow: "ellipsis", display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", lineClamp: 2, lineHeight: 1.4 }}>
                    {note.content || "Empty content..."}
                  </p>
                  {note.tags && note.tags.length > 0 && (
                    <div style={{ display: "flex", flexWrap: "wrap", gap: "4px", marginTop: "2px" }}>
                      {note.tags.map((tag) => (
                        <span key={tag} style={{ fontSize: "9px", background: "var(--bg)", border: "1px solid var(--border)", color: "var(--muted)", padding: "1px 4px", borderRadius: "4px" }}>
                          #{tag}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>

        {/* Tags filter section */}
        {allUniqueTags.length > 0 && (
          <div style={{ borderTop: "1px solid var(--border)", paddingTop: "12px", display: "flex", flexDirection: "column", gap: "8px" }}>
            <span style={{ fontSize: "10px", fontWeight: "bold", color: "var(--muted)", letterSpacing: "0.5px" }}>TAGS FILTER</span>
            <div style={{ display: "flex", flexWrap: "wrap", gap: "6px" }}>
              <button
                onClick={() => setSelectedTag(null)}
                style={{
                  fontSize: "11px",
                  background: selectedTag === null ? "var(--accent)" : "var(--bg)",
                  color: selectedTag === null ? "white" : "var(--ink)",
                  border: "1px solid var(--border)",
                  borderRadius: "6px",
                  padding: "4px 8px",
                  cursor: "pointer"
                }}
              >
                All
              </button>
              {allUniqueTags.map((tag) => (
                <button
                  key={tag}
                  onClick={() => setSelectedTag(selectedTag === tag ? null : tag)}
                  style={{
                    fontSize: "11px",
                    background: selectedTag === tag ? "var(--accent)" : "var(--bg)",
                    color: selectedTag === tag ? "white" : "var(--ink)",
                    border: "1px solid var(--border)",
                    borderRadius: "6px",
                    padding: "4px 8px",
                    cursor: "pointer"
                  }}
                >
                  #{tag}
                </button>
              ))}
            </div>
          </div>
        )}
      </aside>

      {/* RIGHT EDITOR PANEL */}
      <main className="panel note-editor-panel" style={{ display: "flex", flexDirection: "column", padding: 0, height: "100%", overflow: "hidden" }}>
        {selectedNoteId && selectedNote ? (
          <div style={{ display: "flex", flexDirection: "column", height: "100%" }}>
            
            {/* Header: Title edit & actions */}
            <div style={{ padding: "16px 20px", borderBottom: "1px solid var(--border)", display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "12px" }}>
              <div style={{ flex: 1, minWidth: "200px" }}>
                <input
                  value={editTitle}
                  onChange={(e) => handleFieldChange("title", e.target.value)}
                  onBlur={triggerSaveImmediately}
                  placeholder="Note Title"
                  style={{ width: "100%", border: 0, background: "transparent", fontSize: "18px", fontWeight: 700, outline: "none", color: "var(--ink)" }}
                />
              </div>

              <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                {/* Autosave Status Indicator */}
                <div style={{ fontSize: "11px", color: "var(--muted)", display: "flex", alignItems: "center", gap: "4px" }}>
                  {saveStatus === "saving" && (
                    <>
                      <LoaderCircle className="spin" size={12} style={{ color: "var(--accent)" }} />
                      <span>Saving...</span>
                    </>
                  )}
                  {saveStatus === "saved" && (
                    <>
                      <Check size={12} style={{ color: "#45a77c" }} />
                      <span style={{ color: "#45a77c" }}>Saved</span>
                    </>
                  )}
                  {saveStatus === "error" && (
                    <>
                      <AlertCircle size={12} style={{ color: "#b53c3c" }} />
                      <span style={{ color: "#b53c3c" }}>Save Error</span>
                    </>
                  )}
                </div>

                {/* Edit / Preview Tabs */}
                <div style={{ display: "flex", background: "var(--bg)", border: "1px solid var(--border)", borderRadius: "8px", padding: "2px" }}>
                  <button
                    onClick={() => setActiveEditorTab("edit")}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "6px",
                      border: 0,
                      padding: "6px 12px",
                      borderRadius: "6px",
                      fontSize: "12px",
                      fontWeight: 600,
                      cursor: "pointer",
                      background: activeEditorTab === "edit" ? "var(--surface)" : "transparent",
                      color: activeEditorTab === "edit" ? "var(--accent)" : "var(--muted)"
                    }}
                  >
                    <Edit size={12} /> Edit
                  </button>
                  <button
                    onClick={() => setActiveEditorTab("preview")}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "6px",
                      border: 0,
                      padding: "6px 12px",
                      borderRadius: "6px",
                      fontSize: "12px",
                      fontWeight: 600,
                      cursor: "pointer",
                      background: activeEditorTab === "preview" ? "var(--surface)" : "transparent",
                      color: activeEditorTab === "preview" ? "var(--accent)" : "var(--muted)"
                    }}
                  >
                    <Eye size={12} /> Preview
                  </button>
                </div>

                {/* Delete button */}
                <button
                  onClick={() => deleteNote(selectedNoteId)}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    height: "32px",
                    width: "32px",
                    border: "1px solid var(--border)",
                    borderRadius: "8px",
                    background: "var(--bg)",
                    color: "var(--muted)",
                    cursor: "pointer"
                  }}
                  title="Delete Note"
                  className="delete-note-btn"
                >
                  <Trash2 size={14} style={{ color: "#ff5e5e" }} />
                </button>
              </div>
            </div>

            {/* Tag pills manager input */}
            <div style={{ padding: "8px 20px", background: "var(--bg)", borderBottom: "1px solid var(--border)", display: "flex", flexWrap: "wrap", alignItems: "center", gap: "8px" }}>
              <span style={{ display: "inline-flex", alignItems: "center", gap: "4px", color: "var(--muted)", fontSize: "11px", fontWeight: 600 }}>
                <Tag size={12} /> Tags:
              </span>
              {editTags.map((tag) => (
                <span
                  key={tag}
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "4px",
                    background: "var(--surface)",
                    border: "1px solid var(--border)",
                    color: "var(--ink)",
                    fontSize: "11px",
                    padding: "2px 8px",
                    borderRadius: "6px"
                  }}
                >
                  #{tag}
                  <button
                    onClick={() => handleRemoveTag(tag)}
                    style={{ border: 0, background: "transparent", display: "inline-flex", padding: 0, cursor: "pointer", color: "var(--muted)" }}
                  >
                    <X size={10} />
                  </button>
                </span>
              ))}
              <input
                value={tagInput}
                onChange={(e) => setTagInput(e.target.value)}
                onKeyDown={handleAddTag}
                placeholder="Add tag..."
                style={{
                  border: 0,
                  outline: "none",
                  background: "transparent",
                  fontSize: "11px",
                  color: "var(--ink)",
                  padding: "4px 0",
                  minWidth: "80px"
                }}
              />
            </div>

            {/* Content Textarea OR Markdown Preview */}
            <div style={{ flex: 1, overflowY: "auto", padding: "20px" }} className="editor-content-scroll">
              {activeEditorTab === "edit" ? (
                <textarea
                  value={editContent}
                  onChange={(e) => handleFieldChange("content", e.target.value)}
                  onBlur={triggerSaveImmediately}
                  placeholder="Start typing in Markdown..."
                  style={{
                    width: "100%",
                    height: "100%",
                    border: 0,
                    outline: "none",
                    background: "transparent",
                    fontFamily: "inherit",
                    fontSize: "14px",
                    lineHeight: 1.6,
                    color: "var(--ink)",
                    resize: "none"
                  }}
                />
              ) : (
                <div 
                  dangerouslySetInnerHTML={{ __html: parseMarkdown(editContent || "*No content yet. Start typing to create notes!*") }}
                  style={{
                    color: "var(--ink)",
                    lineHeight: 1.6
                  }}
                  className="markdown-preview"
                />
              )}
            </div>

            {/* Note metadata footer */}
            <div style={{ padding: "10px 20px", borderTop: "1px solid var(--border)", display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: "10px", color: "var(--muted)" }}>
              <span style={{ display: "flex", alignItems: "center", gap: "4px" }}>
                <Calendar size={10} /> Created: {new Date(selectedNote.createdAt).toLocaleString()}
              </span>
              <span>
                Last edited: {new Date(selectedNote.updatedAt).toLocaleString()}
              </span>
            </div>
            
          </div>
        ) : (
          /* Empty state: Select note */
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", height: "100%", padding: "40px", textAlign: "center" }}>
            <FileText size={48} style={{ color: "var(--accent)", opacity: 0.3, marginBottom: "16px" }} />
            <h3 style={{ fontSize: "16px", margin: "0 0 8px", fontWeight: 700 }}>Select a note to read or edit</h3>
            <p style={{ color: "var(--muted)", fontSize: "13px", margin: "0 0 20px", maxWidth: "300px" }}>
              Choose a note from the list, or create a brand new one to start writing.
            </p>
            <button className="new-note" onClick={createNote} style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}>
              <Plus size={16} /> Create a note
            </button>
          </div>
        )}
      </main>
    </div>
  );
}
